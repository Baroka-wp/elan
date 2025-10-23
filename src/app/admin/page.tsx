"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalLearners: 0,
    totalEnrollments: 0,
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [coursesRes, usersRes, enrollmentsRes] = await Promise.all([
          fetch("/api/courses"),
          fetch("/api/users"),
          fetch("/api/enrollments"),
        ])

        const courses = await coursesRes.json()
        const users = await usersRes.json()
        const enrollments = await enrollmentsRes.json()

        setStats({
          totalCourses: courses.length || 0,
          totalLearners: users.filter((u: any) => u.role === "LEARNER").length || 0,
          totalEnrollments: enrollments.length || 0,
        })
      } catch (error) {
        console.error("Erreur lors du chargement des statistiques:", error)
      }
    }

    if (session?.user?.role === "ADMIN") {
      fetchStats()
    }
  }, [session])

  if (status === "loading") {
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
            <h1 className="text-2xl font-bold text-gray-900">Panel Admin - Elan Learning</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{session?.user?.email}</span>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-gray-500 text-sm font-medium">Total Cours</h3>
            <p className="text-3xl font-bold text-blue-600 mt-2">{stats.totalCourses}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-gray-500 text-sm font-medium">Total Apprenants</h3>
            <p className="text-3xl font-bold text-green-600 mt-2">{stats.totalLearners}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-gray-500 text-sm font-medium">Total Inscriptions</h3>
            <p className="text-3xl font-bold text-purple-600 mt-2">{stats.totalEnrollments}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/admin/courses"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <h2 className="text-xl font-semibold mb-2">Gestion des Cours</h2>
            <p className="text-gray-600">Créer, modifier et supprimer des cours et chapitres</p>
          </Link>

          <Link
            href="/admin/users"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <h2 className="text-xl font-semibold mb-2">Gestion des Utilisateurs</h2>
            <p className="text-gray-600">Voir et gérer les apprenants</p>
          </Link>

          <Link
            href="/admin/enrollments"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <h2 className="text-xl font-semibold mb-2">Inscriptions</h2>
            <p className="text-gray-600">Inscrire des apprenants aux cours</p>
          </Link>

          <Link
            href="/admin/reports"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <h2 className="text-xl font-semibold mb-2">Rapports</h2>
            <p className="text-gray-600">Voir les statistiques et la progression</p>
          </Link>
        </div>
      </div>
    </div>
  )
}
