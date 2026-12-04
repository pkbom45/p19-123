import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

/**
 * next-auth (Auth.js v4) — "เข้าสู่ระบบด้วย Google (Gmail)".
 * After sign-in the client calls POST /api/auth/google/sync to create/update the
 * User row and issue the app's own session cookie (p19_customer_session).
 */
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      authorization: { params: { scope: "openid email profile", prompt: "select_account" } },
    }),
  ],
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.provider === "google") {
        token.googleId = account.providerAccountId;
      }
      if (profile) {
        const p = profile as { name?: string; email?: string; picture?: string };
        if (p.name) token.name = p.name;
        if (p.email) token.email = p.email;
        if (p.picture) token.picture = p.picture;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
        session.user.googleId = token.googleId;
      }
      return session;
    },
  },
};
