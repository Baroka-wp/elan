import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const courseSchema = z.object({
  title: z.string().min(1, "Le titre est requis").optional(),
  description: z.string().optional(),
})

// GET /api/courses/:id - Récupérer un cours
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
    }

    const course = await prisma.course.findUnique({
      where: { id: params.id },
      include: {
        chapters: {
          orderBy: { order: 'asc' },
          include: {
            qcmQuestions: true
          }
        },
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                elanPoints: true
              }
            }
          }
        }
      }
    })

    if (!course) {
      return NextResponse.json({ error: "Cours non trouvé" }, { status: 404 })
    }

    return NextResponse.json(course)
  } catch (error) {
    console.error("Erreur lors de la récupération du cours:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// PUT /api/courses/:id - Mettre à jour un cours (Admin seulement)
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
    const validatedData = courseSchema.parse(body)

    const course = await prisma.course.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        chapters: {
          orderBy: { order: 'asc' }
        }
      }
    })

    return NextResponse.json(course)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Données invalides", details: error.errors },
        { status: 400 }
      )
    }
    console.error("Erreur lors de la mise à jour du cours:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// DELETE /api/courses/:id - Supprimer un cours (Admin seulement)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    await prisma.course.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: "Cours supprimé avec succès" })
  } catch (error) {
    console.error("Erreur lors de la suppression du cours:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}
