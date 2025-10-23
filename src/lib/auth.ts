import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { prisma } from "./prisma"
import bcrypt from "bcrypt"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string }
        })

        if (!user || !user.password) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        )

        if (!isPasswordValid) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role
        (session.user as any).id = token.id
      }
      return session
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isAdmin = (auth as any)?.role === "ADMIN"

      const isOnAdmin = nextUrl.pathname.startsWith('/admin')
      const isOnDashboard = nextUrl.pathname.startsWith('/dashboard')
      const isOnCourse = nextUrl.pathname.startsWith('/course')

      // Redirect to login if not authenticated
      if (!isLoggedIn && (isOnAdmin || isOnDashboard || isOnCourse)) {
        return false
      }

      // Redirect non-admins from admin pages
      if (isOnAdmin && !isAdmin) {
        return Response.redirect(new URL('/dashboard', nextUrl))
      }

      // Redirect admins from dashboard to admin
      if (isOnDashboard && isAdmin) {
        return Response.redirect(new URL('/admin', nextUrl))
      }

      return true
    },
  },
  session: {
    strategy: "jwt"
  },
  pages: {
    signIn: "/login",
  },
})
