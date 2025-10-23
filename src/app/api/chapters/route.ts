import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const chapterSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  description: z.string().optional(),
  content: z.string().optional(),
  order: z.number().int().positive("L'ordre doit être positif"),
  timeLimit: z.number().int().positive("Le délai doit être positif"),
  pointsReward: z.number().int().positive().default(100),
  validationType: z.enum(["QCM", "LINK_SUBMISSION", "MARK_COMPLETE"]),
  courseId: z.string(),
  qcmQuestions: z.array(z.object({
    question: z.string(),
    options: z.array(z.string()),
    correctAnswer: z.string()
  })).optional()
})

// POST /api/chapters - Créer un nouveau chapitre (Admin seulement)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    const body = await req.json()
    const { qcmQuestions, ...chapterData } = chapterSchema.parse(body)

    const chapter = await prisma.chapter.create({
      data: {
        ...chapterData,
        qcmQuestions: qcmQuestions ? {
          create: qcmQuestions.map(q => ({
            question: q.question,
            options: JSON.stringify(q.options),
            correctAnswer: q.correctAnswer
          }))
        } : undefined
      },
      include: {
        qcmQuestions: true
      }
    })

    return NextResponse.json(chapter, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Données invalides", details: error.errors },
        { status: 400 }
      )
    }
    console.error("Erreur lors de la création du chapitre:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}
