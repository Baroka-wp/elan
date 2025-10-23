"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"

interface Chapter {
  id: string
  title: string
  description: string
  order: number
  timeLimit: number
  pointsReward: number
  validationType: string
  qcmQuestions: any[]
}

interface Course {
  id: string
  title: string
  description: string
  chapters: Chapter[]
}

export default function EditCoursePage() {
  const params = useParams()
  const router = useRouter()
  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)
  const [showChapterModal, setShowChapterModal] = useState(false)
  const [newChapter, setNewChapter] = useState({
    title: "",
    description: "",
    content: "",
    order: 1,
    timeLimit: 30,
    pointsReward: 100,
    validationType: "MARK_COMPLETE",
    qcmQuestions: [] as any[]
  })

  useEffect(() => {
    fetchCourse()
  }, [])

  const fetchCourse = async () => {
    try {
      const response = await fetch(`/api/courses/${params.id}`)
      const data = await response.json()
      setCourse(data)
      if (data.chapters.length > 0) {
        setNewChapter(prev => ({ ...prev, order: data.chapters.length + 1 }))
      }
    } catch (error) {
      console.error("Erreur:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch(`/api/courses/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: course?.title,
          description: course?.description
        }),
      })

      if (response.ok) {
        alert("Cours mis à jour avec succès")
      }
    } catch (error) {
      console.error("Erreur:", error)
    }
  }

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newChapter,
          courseId: params.id
        }),
      })

      if (response.ok) {
        setShowChapterModal(false)
        setNewChapter({
          title: "",
          description: "",
          content: "",
          order: (course?.chapters.length || 0) + 2,
          timeLimit: 30,
          pointsReward: 100,
          validationType: "MARK_COMPLETE",
          qcmQuestions: []
        })
        fetchCourse()
      }
    } catch (error) {
      console.error("Erreur:", error)
    }
  }

  const handleDeleteChapter = async (chapterId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce chapitre ?")) return

    try {
      const response = await fetch(`/api/chapters/${chapterId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        fetchCourse()
      }
    } catch (error) {
      console.error("Erreur:", error)
    }
  }

  const addQCMQuestion = () => {
    setNewChapter({
      ...newChapter,
      qcmQuestions: [
        ...newChapter.qcmQuestions,
        { question: "", options: ["", "", "", ""], correctAnswer: "" }
      ]
    })
  }

  const updateQCMQuestion = (index: number, field: string, value: any) => {
    const updated = [...newChapter.qcmQuestions]
    updated[index][field] = value
    setNewChapter({ ...newChapter, qcmQuestions: updated })
  }

  if (loading) return <div className="p-8">Chargement...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/admin/courses" className="text-blue-600 hover:underline">
              ← Retour aux cours
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-2xl font-bold mb-4">Informations du cours</h2>
          <form onSubmit={handleUpdateCourse} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Titre</label>
              <input
                type="text"
                value={course?.title || ""}
                onChange={(e) => setCourse(course ? { ...course, title: e.target.value } : null)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Description</label>
              <textarea
                value={course?.description || ""}
                onChange={(e) => setCourse(course ? { ...course, description: e.target.value } : null)}
                className="w-full px-4 py-2 border rounded-lg"
                rows={3}
              />
            </div>
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Mettre à jour le cours
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Chapitres ({course?.chapters.length || 0})</h2>
            <button
              onClick={() => setShowChapterModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
            >
              Ajouter un chapitre
            </button>
          </div>

          <div className="space-y-4">
            {course?.chapters.map((chapter) => (
              <div key={chapter.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {chapter.order}. {chapter.title}
                    </h3>
                    <p className="text-gray-600 text-sm mt-1">{chapter.description}</p>
                    <div className="flex gap-4 mt-2 text-sm text-gray-500">
                      <span>⏱ {chapter.timeLimit} min</span>
                      <span>🎯 {chapter.pointsReward} EP</span>
                      <span>📝 {chapter.validationType}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteChapter(chapter.id)}
                    className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showChapterModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-2xl my-8 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold mb-4">Ajouter un chapitre</h3>
            <form onSubmit={handleCreateChapter} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Titre</label>
                  <input
                    type="text"
                    value={newChapter.title}
                    onChange={(e) => setNewChapter({ ...newChapter, title: e.target.value })}
                    required
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Ordre</label>
                  <input
                    type="number"
                    value={newChapter.order}
                    onChange={(e) => setNewChapter({ ...newChapter, order: parseInt(e.target.value) })}
                    required
                    min="1"
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={newChapter.description}
                  onChange={(e) => setNewChapter({ ...newChapter, description: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Contenu</label>
                <textarea
                  value={newChapter.content}
                  onChange={(e) => setNewChapter({ ...newChapter, content: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Délai (min)</label>
                  <input
                    type="number"
                    value={newChapter.timeLimit}
                    onChange={(e) => setNewChapter({ ...newChapter, timeLimit: parseInt(e.target.value) })}
                    required
                    min="1"
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Points EP</label>
                  <input
                    type="number"
                    value={newChapter.pointsReward}
                    onChange={(e) => setNewChapter({ ...newChapter, pointsReward: parseInt(e.target.value) })}
                    required
                    min="1"
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Type validation</label>
                  <select
                    value={newChapter.validationType}
                    onChange={(e) => setNewChapter({ ...newChapter, validationType: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                  >
                    <option value="MARK_COMPLETE">Cocher terminé</option>
                    <option value="LINK_SUBMISSION">Soumettre un lien</option>
                    <option value="QCM">QCM</option>
                  </select>
                </div>
              </div>

              {newChapter.validationType === "QCM" && (
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium">Questions QCM</label>
                    <button
                      type="button"
                      onClick={addQCMQuestion}
                      className="bg-blue-100 text-blue-700 px-3 py-1 rounded text-sm"
                    >
                      + Ajouter une question
                    </button>
                  </div>
                  {newChapter.qcmQuestions.map((q, idx) => (
                    <div key={idx} className="border rounded p-3 mb-2 bg-gray-50">
                      <input
                        type="text"
                        placeholder="Question"
                        value={q.question}
                        onChange={(e) => updateQCMQuestion(idx, "question", e.target.value)}
                        className="w-full px-3 py-2 border rounded mb-2"
                      />
                      {q.options.map((opt: string, optIdx: number) => (
                        <input
                          key={optIdx}
                          type="text"
                          placeholder={`Option ${optIdx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const newOpts = [...q.options]
                            newOpts[optIdx] = e.target.value
                            updateQCMQuestion(idx, "options", newOpts)
                          }}
                          className="w-full px-3 py-2 border rounded mb-1"
                        />
                      ))}
                      <input
                        type="text"
                        placeholder="Réponse correcte"
                        value={q.correctAnswer}
                        onChange={(e) => updateQCMQuestion(idx, "correctAnswer", e.target.value)}
                        className="w-full px-3 py-2 border rounded bg-green-50"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                >
                  Créer le chapitre
                </button>
                <button
                  type="button"
                  onClick={() => setShowChapterModal(false)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
