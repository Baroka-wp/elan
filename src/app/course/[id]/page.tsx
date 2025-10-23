"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"

interface Chapter {
  id: string
  title: string
  description: string
  content: string
  order: number
  timeLimit: number
  pointsReward: number
  validationType: string
  qcmQuestions: any[]
}

interface Attempt {
  id: string
  attemptNumber: number
  status: string
  startedAt: string
  completedAt: string | null
  pointsEarned: number
}

export default function CoursePage() {
  const params = useParams()
  const router = useRouter()
  const [course, setCourse] = useState<any>(null)
  const [attempts, setAttempts] = useState<{ [key: string]: Attempt[] }>({})
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null)
  const [currentAttempt, setCurrentAttempt] = useState<Attempt | null>(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [timeSpent, setTimeSpent] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submissionData, setSubmissionData] = useState<any>({})

  useEffect(() => {
    fetchCourseAndAttempts()
  }, [])

  useEffect(() => {
    if (currentAttempt && currentAttempt.status === "IN_PROGRESS") {
      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - new Date(currentAttempt.startedAt).getTime()) / 1000)
        const limit = (activeChapter?.timeLimit || 0) * 60
        setTimeSpent(elapsed)
        setTimeLeft(Math.max(0, limit - elapsed))
      }, 1000)

      return () => clearInterval(interval)
    }
  }, [currentAttempt, activeChapter])

  const fetchCourseAndAttempts = async () => {
    try {
      const [courseRes, attemptsRes] = await Promise.all([
        fetch(`/api/courses/${params.id}`),
        fetch("/api/attempts"),
      ])

      const courseData = await courseRes.json()
      const attemptsData = await attemptsRes.json()

      setCourse(courseData)

      // Grouper les tentatives par chapitre
      const attemptsByChapter: { [key: string]: Attempt[] } = {}
      attemptsData.forEach((attempt: Attempt & { chapterId: string }) => {
        if (!attemptsByChapter[attempt.chapterId]) {
          attemptsByChapter[attempt.chapterId] = []
        }
        attemptsByChapter[attempt.chapterId].push(attempt)
      })
      setAttempts(attemptsByChapter)
    } catch (error) {
      console.error("Erreur:", error)
    } finally {
      setLoading(false)
    }
  }

  const startChapter = async (chapter: Chapter) => {
    try {
      const response = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId: chapter.id }),
      })

      if (!response.ok) {
        const data = await response.json()
        alert(data.error || "Erreur lors du démarrage du chapitre")
        return
      }

      const attempt = await response.json()
      setActiveChapter(chapter)
      setCurrentAttempt(attempt)
      setSubmissionData(
        chapter.validationType === "QCM"
          ? { answers: new Array(chapter.qcmQuestions.length).fill("") }
          : { link: "" }
      )
    } catch (error) {
      console.error("Erreur:", error)
    }
  }

  const submitAttempt = async () => {
    if (!currentAttempt) return

    if (!confirm("Êtes-vous sûr de vouloir soumettre ?")) return

    try {
      const response = await fetch("/api/attempts/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: currentAttempt.id,
          submissionData,
          timeSpent,
        }),
      })

      const result = await response.json()

      if (result.status === "COMPLETED") {
        alert(`Chapitre terminé avec succès! Vous avez gagné ${result.pointsEarned} EP!`)
      } else if (result.status === "FAILED") {
        if (result.canRetry) {
          alert("Temps écoulé ou échec. Vous pouvez réessayer une fois.")
        } else {
          alert("Échec définitif après 2 tentatives. Le cours a échoué.")
        }
      }

      setActiveChapter(null)
      setCurrentAttempt(null)
      setSubmissionData({})
      fetchCourseAndAttempts()
    } catch (error) {
      console.error("Erreur:", error)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const getChapterStatus = (chapterId: string) => {
    const chapterAttempts = attempts[chapterId] || []
    const completed = chapterAttempts.find(a => a.status === "COMPLETED")
    if (completed) return { status: "completed", color: "green", text: "Terminé" }

    const failed = chapterAttempts.filter(a => a.status === "FAILED").length
    if (failed >= 2) return { status: "failed", color: "red", text: "Échoué" }

    const inProgress = chapterAttempts.find(a => a.status === "IN_PROGRESS")
    if (inProgress) return { status: "in_progress", color: "blue", text: "En cours" }

    return { status: "not_started", color: "gray", text: "Non démarré" }
  }

  if (loading) {
    return <div className="p-8">Chargement...</div>
  }

  if (activeChapter && currentAttempt) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm border-b sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-xl font-bold">{activeChapter.title}</h1>
                <p className="text-sm text-gray-600">Tentative {currentAttempt.attemptNumber}/2</p>
              </div>
              <div className="text-right">
                <div className={`text-3xl font-bold ${timeLeft < 60 ? "text-red-600" : "text-blue-600"}`}>
                  {formatTime(timeLeft)}
                </div>
                <p className="text-xs text-gray-600">Temps restant</p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 mb-6">
            <div className="prose max-w-none">
              <p className="text-gray-600 mb-4">{activeChapter.description}</p>
              <div className="whitespace-pre-wrap">{activeChapter.content}</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-8">
            <h2 className="text-xl font-bold mb-4">Validation</h2>

            {activeChapter.validationType === "MARK_COMPLETE" && (
              <div>
                <p className="text-gray-600 mb-4">
                  Cliquez sur le bouton ci-dessous lorsque vous avez terminé ce chapitre.
                </p>
                <button
                  onClick={submitAttempt}
                  className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 text-lg font-semibold"
                >
                  Marquer comme terminé
                </button>
              </div>
            )}

            {activeChapter.validationType === "LINK_SUBMISSION" && (
              <div>
                <p className="text-gray-600 mb-4">
                  Soumettez le lien de votre travail ci-dessous.
                </p>
                <input
                  type="url"
                  value={submissionData.link || ""}
                  onChange={(e) => setSubmissionData({ link: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-4 py-2 border rounded-lg mb-4"
                />
                <button
                  onClick={submitAttempt}
                  disabled={!submissionData.link}
                  className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 text-lg font-semibold disabled:bg-gray-300"
                >
                  Soumettre
                </button>
              </div>
            )}

            {activeChapter.validationType === "QCM" && (
              <div>
                <p className="text-gray-600 mb-4">Répondez aux questions ci-dessous.</p>
                <div className="space-y-6">
                  {activeChapter.qcmQuestions.map((q: any, idx: number) => (
                    <div key={idx} className="border rounded-lg p-4">
                      <p className="font-semibold mb-3">
                        {idx + 1}. {q.question}
                      </p>
                      <div className="space-y-2">
                        {JSON.parse(q.options).map((option: string, optIdx: number) => (
                          <label key={optIdx} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`question-${idx}`}
                              value={option}
                              checked={submissionData.answers[idx] === option}
                              onChange={(e) => {
                                const newAnswers = [...submissionData.answers]
                                newAnswers[idx] = e.target.value
                                setSubmissionData({ answers: newAnswers })
                              }}
                              className="w-4 h-4"
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={submitAttempt}
                  disabled={submissionData.answers.some((a: string) => !a)}
                  className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 text-lg font-semibold mt-6 disabled:bg-gray-300"
                >
                  Soumettre les réponses
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/dashboard" className="text-blue-600 hover:underline">
              ← Retour au tableau de bord
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h1 className="text-3xl font-bold mb-2">{course?.title}</h1>
          <p className="text-gray-600">{course?.description}</p>
        </div>

        <h2 className="text-2xl font-bold mb-4">Chapitres</h2>
        <div className="space-y-4">
          {course?.chapters.map((chapter: Chapter) => {
            const status = getChapterStatus(chapter.id)
            const chapterAttempts = attempts[chapter.id] || []
            const canStart = status.status !== "failed" && chapterAttempts.length < 2

            return (
              <div key={chapter.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold">
                        {chapter.order}. {chapter.title}
                      </h3>
                      <span className={`px-2 py-1 rounded text-xs font-semibold bg-${status.color}-100 text-${status.color}-800`}>
                        {status.text}
                      </span>
                    </div>
                    <p className="text-gray-600 mb-4">{chapter.description}</p>
                    <div className="flex gap-4 text-sm text-gray-500">
                      <span>⏱ {chapter.timeLimit} minutes</span>
                      <span>🎯 {chapter.pointsReward} EP</span>
                      <span>📝 {chapter.validationType}</span>
                    </div>
                    {chapterAttempts.length > 0 && (
                      <div className="mt-3 text-sm text-gray-600">
                        Tentatives: {chapterAttempts.length}/2
                      </div>
                    )}
                  </div>
                  {canStart && status.status !== "completed" && (
                    <button
                      onClick={() => startChapter(chapter)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                    >
                      {chapterAttempts.length > 0 ? "Réessayer" : "Commencer"}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
