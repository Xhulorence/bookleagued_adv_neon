import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      avatar?: string | null;
      avatarImageUrl?: string | null;
      bio?: string | null;
      createdAt?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    avatar?: string | null;
    avatarImageUrl?: string | null;
    bio?: string | null;
    createdAt?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    avatar?: string | null;
    bio?: string | null;
    createdAt?: string | null;
  }
}
