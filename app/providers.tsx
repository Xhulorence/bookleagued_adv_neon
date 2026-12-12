"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { DemoStoreProvider } from "@/lib/demo-store";

export default function Providers({ children }: { children: ReactNode }) {
  return <SessionProvider><DemoStoreProvider>{children}</DemoStoreProvider></SessionProvider>;
}
