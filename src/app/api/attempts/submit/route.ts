import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const submitSchema = z.object({
  attemptId: z.string(),
  submissionData: z.any().optional(),
  timeSpent: z.number().int().positive(),
})

// POST /api/attempts/submit - Soumettre une tentative
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 })
    }

    const body = await req.json()
    const validatedData = submitSchema.parse(body)

    // Récupérer la tentative
    const attempt = await prisma.chapterAttempt.findUnique({
      where: { id: validatedData.attemptId },
      include: {
        chapter: {
          include: {
            qcmQuestions: true
          }
        }
      }
    })

    if (!attempt) {
      return NextResponse.json({ error: "Tentative non trouvée" }, { status: 404 })
    }

    // Vérifier que la tentative appartient à l'utilisateur
    if (attempt.userId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    // Vérifier que la tentative est en cours
    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json(
        { error: "Cette tentative n'est pas en cours" },
        { status: 400 }
      )
    }

    // Vérifier le délai
    const timeLimitSeconds = attempt.chapter.timeLimit * 60
    const isWithinTimeLimit = validatedData.timeSpent <= timeLimitSeconds

    let status: "COMPLETED" | "FAILED" = "COMPLETED"
    let pointsEarned = 0

    // Si hors délai, c'est un échec
    if (!isWithinTimeLimit) {
      status = "FAILED"
    } else {
      // Valider selon le type de validation
      if (attempt.chapter.validationType === "QCM") {
        // Vérifier les réponses QCM
        const answers = validatedData.submissionData?.answers || []
        const questions = attempt.chapter.qcmQuestions

        const correctAnswers = answers.filter((answer: any, index: number) => {
          const question = questions[index]
          return question && answer === question.correctAnswer
        }).length

        // Au moins 50% de bonnes réponses pour réussir
        const isPassingScore = correctAnswers >= questions.length / 2

        if (!isPassingScore) {
          status = "FAILED"
        } else {
          pointsEarned = attempt.chapter.pointsReward
        }
      } else {
        // Pour LINK_SUBMISSION et MARK_COMPLETE, c'est automatiquement réussi
        pointsEarned = attempt.chapter.pointsReward
      }
    }

    // Mettre à jour la tentative
    const updatedAttempt = await prisma.chapterAttempt.update({
      where: { id: validatedData.attemptId },
      data: {
        status,
        completedAt: new Date(),
        timeSpent: validatedData.timeSpent,
        submissionData: validatedData.submissionData ? JSON.stringify(validatedData.submissionData) : null,
        pointsEarned
      }
    })

    // Si réussi, ajouter les points EP à l'utilisateur
    if (status === "COMPLETED" && pointsEarned > 0) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          elanPoints: {
            increment: pointsEarned
          }
        }
      })
    }

    // Vérifier si tous les chapitres du cours sont terminés
    if (status === "COMPLETED") {
      const allChapters = await prisma.chapter.findMany({
        where: { courseId: attempt.chapter.courseId },
        select: { id: true }
      })

      const completedAttempts = await prisma.chapterAttempt.findMany({
        where: {
          userId: session.user.id,
          chapterId: { in: allChapters.map(c => c.id) },
          status: "COMPLETED"
        }
      })

      // Si tous les chapitres sont terminés, marquer l'inscription comme complétée
      if (completedAttempts.length === allChapters.length) {
        await prisma.enrollment.update({
          where: {
            userId_courseId: {
              userId: session.user.id,
              courseId: attempt.chapter.courseId
            }
          },
          data: {
            status: "COMPLETED",
            completedAt: new Date()
          }
        })
      }
    }

    // Si c'est la 2ème tentative et qu'elle a échoué, marquer l'inscription comme échouée
    if (status === "FAILED" && attempt.attemptNumber === 2) {
      await prisma.enrollment.update({
        where: {
          userId_courseId: {
            userId: session.user.id,
            courseId: attempt.chapter.courseId
          }
        },
        data: {
          status: "FAILED"
        }
      })
    }

    return NextResponse.json({
      ...updatedAttempt,
      isWithinTimeLimit,
      canRetry: status === "FAILED" && attempt.attemptNumber < 2
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Données invalides", details: error.errors },
        { status: 400 }
      )
    }
    console.error("Erreur lors de la soumission de la tentative:", error)
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    )
  }
}
