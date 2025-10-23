# Elan Learning - Plateforme E-Learning

Une plateforme de formation e-learning complète construite avec Next.js 16, Prisma, et NextAuth.

## Fonctionnalités

### Pour les Administrateurs
- Créer et gérer des cours
- Ajouter des chapitres avec différents types de validation (QCM, soumission de lien, cocher terminé)
- Inscrire des apprenants aux cours
- Voir les statistiques et la progression

### Pour les Apprenants
- S'inscrire et créer un profil
- Accéder aux cours assignés
- Suivre les chapitres avec système de timer
- Gagner des points EP (Elan Points) en complétant les chapitres
- 2 tentatives maximum par chapitre
- Système de délai par chapitre

## Système de Points et Reprises

- Chaque chapitre a un délai en minutes
- Le délai total d'un cours = somme des délais des chapitres
- Quand un apprenant commence un chapitre, un timer démarre
- Si le chapitre est terminé dans le temps imparti : points EP gagnés
- Si le délai est dépassé : échec, possibilité de reprendre (tentative 2)
- Après 2 échecs : le cours est marqué comme échoué

## Technologies Utilisées

- **Next.js 16** - Framework React
- **TypeScript** - Typage statique
- **Prisma** - ORM pour la base de données
- **SQLite** - Base de données (peut être changée pour PostgreSQL, MySQL, etc.)
- **NextAuth.js** - Authentification
- **Tailwind CSS** - Styling
- **Zod** - Validation des données

## Installation

1. Cloner le projet et installer les dépendances :

```bash
npm install --legacy-peer-deps
```

2. Configurer les variables d'environnement :

Le fichier `.env` est déjà configuré avec SQLite. Pour la production, changez `DATABASE_URL` et `NEXTAUTH_SECRET`.

3. Générer le client Prisma et créer la base de données :

```bash
npm run db:generate
npm run db:push
```

4. Initialiser la base de données avec des données de test :

```bash
npm run db:seed
```

Cela créera :
- Un compte admin : `admin@elan.com` / `admin123`
- Un compte apprenant : `learner@elan.com` / `learner123`
- Un cours exemple avec 3 chapitres

## Démarrage

Lancer le serveur de développement :

```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) dans votre navigateur.

## Comptes de Test

### Administrateur
- Email: `admin@elan.com`
- Mot de passe: `admin123`

### Apprenant
- Email: `learner@elan.com`
- Mot de passe: `learner123`

## Structure du Projet

```
elan/
├── prisma/
│   ├── schema.prisma          # Schéma de la base de données
│   └── seed.ts                # Script d'initialisation
├── src/
│   ├── app/
│   │   ├── api/               # Routes API
│   │   │   ├── auth/          # Authentification
│   │   │   ├── courses/       # Gestion des cours
│   │   │   ├── chapters/      # Gestion des chapitres
│   │   │   ├── enrollments/   # Inscriptions
│   │   │   ├── attempts/      # Tentatives de chapitres
│   │   │   └── users/         # Gestion des utilisateurs
│   │   ├── admin/             # Panel administrateur
│   │   ├── dashboard/         # Panel apprenant
│   │   ├── course/            # Vue des cours pour apprenants
│   │   ├── login/             # Page de connexion
│   │   └── register/          # Page d'inscription
│   ├── lib/
│   │   ├── auth.ts            # Configuration NextAuth
│   │   └── prisma.ts          # Client Prisma
│   └── types/
│       └── next-auth.d.ts     # Types NextAuth personnalisés
└── package.json
```

## Utilisation

### En tant qu'Administrateur

1. Se connecter avec le compte admin
2. Créer des cours depuis "Gestion des Cours"
3. Ajouter des chapitres à chaque cours avec :
   - Titre et description
   - Contenu du chapitre
   - Délai en minutes
   - Points EP à gagner
   - Type de validation (QCM / Lien / Cocher terminé)
4. Inscrire des apprenants aux cours depuis "Inscriptions"

### En tant qu'Apprenant

1. S'inscrire ou utiliser le compte de test
2. Accéder au tableau de bord pour voir les cours assignés
3. Cliquer sur "Continuer le cours" pour voir les chapitres
4. Démarrer un chapitre : le timer commence automatiquement
5. Compléter la validation selon le type :
   - **Cocher terminé** : Cliquer sur "Marquer comme terminé"
   - **Soumission de lien** : Entrer l'URL et soumettre
   - **QCM** : Répondre aux questions et soumettre
6. Gagner des points EP en réussissant dans le délai imparti

## Scripts Disponibles

```bash
npm run dev          # Démarrer le serveur de développement
npm run build        # Construire pour la production
npm run start        # Démarrer le serveur de production
npm run db:generate  # Générer le client Prisma
npm run db:push      # Pousser le schéma vers la base de données
npm run db:seed      # Initialiser la base de données avec des données de test
npm run db:studio    # Ouvrir Prisma Studio pour gérer la base de données
```

## API Routes

### Authentification
- `POST /api/auth/[nextauth]` - Authentification NextAuth

### Cours
- `GET /api/courses` - Liste des cours
- `POST /api/courses` - Créer un cours (Admin)
- `GET /api/courses/:id` - Détails d'un cours
- `PUT /api/courses/:id` - Modifier un cours (Admin)
- `DELETE /api/courses/:id` - Supprimer un cours (Admin)

### Chapitres
- `POST /api/chapters` - Créer un chapitre (Admin)
- `GET /api/chapters/:id` - Détails d'un chapitre
- `PUT /api/chapters/:id` - Modifier un chapitre (Admin)
- `DELETE /api/chapters/:id` - Supprimer un chapitre (Admin)

### Inscriptions
- `GET /api/enrollments` - Liste des inscriptions
- `POST /api/enrollments` - Inscrire un apprenant (Admin)

### Tentatives
- `GET /api/attempts` - Liste des tentatives
- `POST /api/attempts` - Démarrer une tentative
- `POST /api/attempts/submit` - Soumettre une tentative

### Utilisateurs
- `GET /api/users` - Liste des utilisateurs (Admin)
- `POST /api/users` - Créer un utilisateur
- `GET /api/users/me` - Profil de l'utilisateur connecté

## Base de Données

Le schéma Prisma inclut les modèles suivants :

- **User** - Utilisateurs (admin/apprenant)
- **Course** - Cours
- **Chapter** - Chapitres d'un cours
- **QCMQuestion** - Questions QCM pour les chapitres
- **Enrollment** - Inscriptions des apprenants aux cours
- **ChapterAttempt** - Tentatives de complétion de chapitres

## Production

Pour déployer en production :

1. Changer `DATABASE_URL` pour une base de données de production (PostgreSQL recommandé)
2. Générer un nouveau `NEXTAUTH_SECRET` :
```bash
openssl rand -base64 32
```
3. Mettre à jour `NEXTAUTH_URL` avec l'URL de production
4. Construire et déployer :
```bash
npm run build
npm run start
```

## Support

Pour toute question ou problème, veuillez créer une issue sur le dépôt GitHub.

## Licence

MIT
