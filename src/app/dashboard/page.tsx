"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"

interface Enrollment {
  id: string
  status: string
  course: {
    id: string
    title: string
    description: string
    chapters: any[]
  }
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [userProfile, setUserProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [enrollmentsRes, profileRes] = await Promise.all([
          fetch("/api/enrollments"),
          fetch("/api/users/me"),
        ])

        const enrollmentsData = await enrollmentsRes.json()
        const profileData = await profileRes.json()

        setEnrollments(enrollmentsData)
        setUserProfile(profileData)
      } catch (error) {
        console.error("Erreur:", error)
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchData()
    }
  }, [session])

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Chargement...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-2xl font-bold text-gray-900">Mes Formations - Elan Learning</h1>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">{session?.user?.email}</p>
                <p className="text-xs font-semibold text-blue-600">
                  {userProfile?.elanPoints || 0} EP
                </p>
              </div>
              <button
                onClick={() => router.push("/api/auth/signout")}
                className="text-sm text-red-600 hover:text-red-700"
              >
                Déconnexion
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-lg mb-8">
          <h2 className="text-2xl font-bold mb-2">Bienvenue, {userProfile?.name}!</h2>
          <p className="text-blue-100">Vous avez {userProfile?.elanPoints || 0} Elan Points</p>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-4">Mes cours</h2>
          {enrollments.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow text-center">
              <p className="text-gray-600">
                Vous n'êtes inscrit à aucun cours pour le moment.
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Contactez votre administrateur pour vous inscrire à un cours.
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {enrollments.map((enrollment) => {
                const totalChapters = enrollment.course.chapters.length

                return (
                  <div
                    key={enrollment.id}
                    className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow"
                  >
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold mb-2">
                            {enrollment.course.title}
                          </h3>
                          <p className="text-gray-600 mb-4">
                            {enrollment.course.description}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          enrollment.status === "COMPLETED"
                            ? "bg-green-100 text-green-800"
                            : enrollment.status === "FAILED"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {enrollment.status === "COMPLETED"
                            ? "Terminé"
                            : enrollment.status === "FAILED"
                            ? "Échoué"
                            : "En cours"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-gray-600">
                          {totalChapters} chapitre{totalChapters > 1 ? "s" : ""}
                        </div>
                      </div>

                      {enrollment.status !== "FAILED" && enrollment.status !== "COMPLETED" && (
                        <Link
                          href={`/course/${enrollment.course.id}`}
                          className="block w-full bg-blue-600 text-white text-center py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Continuer le cours
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
