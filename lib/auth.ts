import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password || email.length > 254 || password.length > 72) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.avatarImageUrl,
          avatarImageUrl: user.avatarImageUrl,
          avatar: user.avatar,
          bio: user.bio,
          createdAt: user.createdAt.toISOString(),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) token.sub = user.id;
      if (token.sub && (user || trigger === "update")) {
        const currentUser = await prisma.user.findUnique({
          where: { id: token.sub },
          select: {
            name: true,
            email: true,
            avatar: true,
            avatarImageUrl: true,
            bio: true,
            createdAt: true,
          },
        });
        if (currentUser) {
          token.name = currentUser.name;
          token.email = currentUser.email;
          token.picture = currentUser.avatarImageUrl;
          token.avatar = currentUser.avatar;
          token.bio = currentUser.bio;
          token.createdAt = currentUser.createdAt.toISOString();
        } else {
          delete token.sub;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.name = token.name ?? null;
        session.user.email = token.email ?? null;
        session.user.image = token.picture ?? null;
        session.user.avatar = token.avatar ?? null;
        session.user.avatarImageUrl = token.picture ?? null;
        session.user.bio = token.bio ?? null;
        session.user.createdAt = token.createdAt ?? null;
      }
      return session;
    },
  },
};

export async function getAuthenticatedUser() {
  const { getServerSession } = await import("next-auth/next");
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}
