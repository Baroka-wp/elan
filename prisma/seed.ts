import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  // Créer un utilisateur admin
  const adminPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@elan.com' },
    update: {},
    create: {
      email: 'admin@elan.com',
      name: 'Admin',
      password: adminPassword,
      role: 'ADMIN',
    },
  })

  console.log('Admin créé:', admin.email)

  // Créer un utilisateur apprenant de test
  const learnerPassword = await bcrypt.hash('learner123', 10)
  const learner = await prisma.user.upsert({
    where: { email: 'learner@elan.com' },
    update: {},
    create: {
      email: 'learner@elan.com',
      name: 'Apprenant Test',
      password: learnerPassword,
      role: 'LEARNER',
    },
  })

  console.log('Apprenant de test créé:', learner.email)

  // Créer un cours exemple
  const course = await prisma.course.create({
    data: {
      title: 'Introduction à la Programmation',
      description: 'Apprenez les bases de la programmation avec ce cours complet',
      chapters: {
        create: [
          {
            title: 'Les Variables',
            description: 'Comprendre les variables et les types de données',
            content: 'Les variables sont des conteneurs pour stocker des données...',
            order: 1,
            timeLimit: 30,
            pointsReward: 100,
            validationType: 'MARK_COMPLETE',
          },
          {
            title: 'Les Conditions',
            description: 'Maîtriser les structures conditionnelles',
            content: 'Les conditions permettent de prendre des décisions dans votre code...',
            order: 2,
            timeLimit: 45,
            pointsReward: 150,
            validationType: 'QCM',
            qcmQuestions: {
              create: [
                {
                  question: 'Quel mot-clé utilise-t-on pour une condition en JavaScript?',
                  options: JSON.stringify(['if', 'when', 'check', 'condition']),
                  correctAnswer: 'if',
                },
                {
                  question: 'Que retourne l\'expression: 5 > 3',
                  options: JSON.stringify(['true', 'false', '5', '3']),
                  correctAnswer: 'true',
                },
              ],
            },
          },
          {
            title: 'Les Boucles',
            description: 'Apprendre à répéter des actions',
            content: 'Les boucles permettent de répéter une action plusieurs fois...',
            order: 3,
            timeLimit: 60,
            pointsReward: 200,
            validationType: 'LINK_SUBMISSION',
          },
        ],
      },
    },
  })

  console.log('Cours exemple créé:', course.title)

  // Inscrire l'apprenant au cours
  await prisma.enrollment.create({
    data: {
      userId: learner.id,
      courseId: course.id,
    },
  })

  console.log('Apprenant inscrit au cours')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
