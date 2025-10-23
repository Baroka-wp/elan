import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const attemptSchema = z.object({
  chapterId: z.string(),
})

const submitAttemptSchema = z.object({
  attemptId: z.string(),
  submissionData: z.any().optional(),
  timeSpent: z.number().int().positive(),
})

// GET /api/attempts - Liste des tentatives
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const userId = searchParams.get("userId") || session.user.id
    const chapterId = searchParams.get("chapterId")

    // Les apprenants ne peuvent voir que leurs propres tentatives
    if (session.user.role === "LEARNER" && userId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    const where: any = { userId }
    if (chapterId) {
      where.chapterId = chapterId
    }

    const attempts = await prisma.chapterAttempt.findMany({
      where,
      include: {
        chapter: {
          include: {
            course: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(attempts)
  } catch (error) {
    console.error("Erreur lors de la récupération des tentatives:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// POST /api/attempts - Démarrer une nouvelle tentative
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
    }

    const body = await req.json()
    const validatedData = attemptSchema.parse(body)

    // Vérifier que l'utilisateur est inscrit au cours
    const chapter = await prisma.chapter.findUnique({
      where: { id: validatedData.chapterId },
      include: { course: true }
    })

    if (!chapter) {
      return NextResponse.json({ error: "Chapitre non trouvé" }, { status: 404 })
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: chapter.courseId
        }
      }
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: "Vous n'êtes pas inscrit à ce cours" },
        { status: 403 }
      )
    }

    // Vérifier le nombre de tentatives existantes
    const existingAttempts = await prisma.chapterAttempt.findMany({
      where: {
        userId: session.user.id,
        chapterId: validatedData.chapterId
      },
      orderBy: { attemptNumber: 'desc' }
    })

    // Maximum 2 tentatives
    if (existingAttempts.length >= 2) {
      return NextResponse.json(
        { error: "Vous avez déjà utilisé vos 2 tentatives pour ce chapitre" },
        { status: 400 }
      )
    }

    // Vérifier si la dernière tentative est terminée
    const lastAttempt = existingAttempts[0]
    if (lastAttempt && lastAttempt.status === "IN_PROGRESS") {
      return NextResponse.json(
        { error: "Vous avez déjà une tentative en cours pour ce chapitre" },
        { status: 400 }
      )
    }

    const attemptNumber = existingAttempts.length + 1

    const attempt = await prisma.chapterAttempt.create({
      data: {
        userId: session.user.id,
        chapterId: validatedData.chapterId,
        attemptNumber,
        status: "IN_PROGRESS",
        startedAt: new Date()
      },
      include: {
        chapter: {
          include: {
            course: true,
            qcmQuestions: true
          }
        }
      }
    })

    return NextResponse.json(attempt, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Données invalides", details: error.errors },
        { status: 400 }
      )
    }
    console.error("Erreur lors de la création de la tentative:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}
