import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { hashMagicToken } from "@/lib/auth-flow";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth",
  },
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        magicToken: { label: "Magic token", type: "text" },
      },
      async authorize(credentials) {
        const magicToken = credentials?.magicToken?.trim();
        if (magicToken) {
          const tokenHash = hashMagicToken(magicToken);
          const verificationToken = await prisma.verificationToken.findUnique({
            where: { token: tokenHash },
          });

          if (!verificationToken) {
            return null;
          }

          await prisma.verificationToken.delete({
            where: { token: tokenHash },
          });

          if (verificationToken.expires < new Date()) {
            return null;
          }

          const email = verificationToken.identifier.replace(/^magic:/, "");
          const user = await prisma.user.findUnique({
            where: { email },
            include: { profile: true },
          });

          if (!user) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            role: user.role,
            handle: user.profile?.handle,
          };
        }

        const email = credentials?.email?.toLowerCase().trim();
        const password = credentials?.password;

        if (!email || !password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
          include: { profile: true },
        });

        if (!user?.passwordHash) {
          return null;
        }

        const validPassword = await bcrypt.compare(password, user.passwordHash);
        if (!validPassword) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          handle: user.profile?.handle,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role ?? "PARTICIPANT";
        token.handle = (user as { handle?: string }).handle ?? null;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = (token.role as string | undefined) ?? "PARTICIPANT";
        session.user.handle = (token.handle as string | null | undefined) ?? null;
      }

      return session;
    },
  },
};
