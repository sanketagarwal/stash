import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

declare module "next-auth" {
  interface Session {
    user: {
      id: number;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    id?: number;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { JWT } from "next-auth/jwt";

declare module "next-auth/jwt" {
  interface JWT {
    userId?: number;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ profile }) {
      if (!profile?.id) return false;

      const githubId = String(profile.id);
      await db
        .insert(users)
        .values({
          githubId,
          name: profile.name ?? null,
          email: profile.email ?? null,
          image: (profile as Record<string, unknown>).avatar_url as string ?? null,
        })
        .onConflictDoUpdate({
          target: users.githubId,
          set: {
            name: profile.name ?? null,
            email: profile.email ?? null,
            image: (profile as Record<string, unknown>).avatar_url as string ?? null,
          },
        });

      return true;
    },

    async jwt({ token, profile }) {
      if (profile?.id) {
        const githubId = String(profile.id);
        const [user] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.githubId, githubId))
          .limit(1);
        if (user) {
          token.userId = user.id;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.userId) {
        (session.user as { id: number }).id = token.userId as number;
      }
      return session;
    },
  },
});
