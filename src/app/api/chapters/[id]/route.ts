import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const chapterUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  content: z.string().optional(),
  order: z.number().int().positive().optional(),
  timeLimit: z.number().int().positive().optional(),
  pointsReward: z.number().int().positive().optional(),
  validationType: z.enum(["QCM", "LINK_SUBMISSION", "MARK_COMPLETE"]).optional(),
})

// GET /api/chapters/:id
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
    }

    const chapter = await prisma.chapter.findUnique({
      where: { id: params.id },
      include: {
        qcmQuestions: true,
        course: true
      }
    })

    if (!chapter) {
      return NextResponse.json({ error: "Chapitre non trouvé" }, { status: 404 })
    }

    return NextResponse.json(chapter)
  } catch (error) {
    console.error("Erreur lors de la récupération du chapitre:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// PUT /api/chapters/:id
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    const body = await req.json()
    const validatedData = chapterUpdateSchema.parse(body)

    const chapter = await prisma.chapter.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        qcmQuestions: true
      }
    })

    return NextResponse.json(chapter)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Données invalides", details: error.errors },
        { status: 400 }
      )
    }
    console.error("Erreur lors de la mise à jour du chapitre:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// DELETE /api/chapters/:id
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    await prisma.chapter.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: "Chapitre supprimé avec succès" })
  } catch (error) {
    console.error("Erreur lors de la suppression du chapitre:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}
