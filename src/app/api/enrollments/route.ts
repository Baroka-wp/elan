import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const enrollmentSchema = z.object({
  userId: z.string(),
  courseId: z.string(),
})

// GET /api/enrollments - Liste des inscriptions
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const userId = searchParams.get("userId")
    const courseId = searchParams.get("courseId")

    const where: any = {}

    if (session.user.role === "LEARNER") {
      // Les apprenants ne voient que leurs propres inscriptions
      where.userId = session.user.id
    } else if (userId) {
      where.userId = userId
    }

    if (courseId) {
      where.courseId = courseId
    }

    const enrollments = await prisma.enrollment.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            elanPoints: true
          }
        },
        course: {
          include: {
            chapters: {
              orderBy: { order: 'asc' }
            }
          }
        }
      },
      orderBy: { enrolledAt: 'desc' }
    })

    return NextResponse.json(enrollments)
  } catch (error) {
    console.error("Erreur lors de la récupération des inscriptions:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// POST /api/enrollments - Créer une nouvelle inscription (Admin seulement)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    const body = await req.json()
    const validatedData = enrollmentSchema.parse(body)

    // Vérifier si l'inscription existe déjà
    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: validatedData.userId,
          courseId: validatedData.courseId
        }
      }
    })

    if (existingEnrollment) {
      return NextResponse.json(
        { error: "L'utilisateur est déjà inscrit à ce cours" },
        { status: 400 }
      )
    }

    const enrollment = await prisma.enrollment.create({
      data: validatedData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            elanPoints: true
          }
        },
        course: {
          include: {
            chapters: true
          }
        }
      }
    })

    return NextResponse.json(enrollment, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Données invalides", details: error.errors },
        { status: 400 }
      )
    }
    console.error("Erreur lors de la création de l'inscription:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}
