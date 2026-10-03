import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminSessionProvider } from "@/components/auth/admin-session-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Jeem'ko Express — Administration",
  description: "Administration opérationnelle Jeem'ko Express",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <AdminSessionProvider>{children}</AdminSessionProvider>
      </body>
    </html>
  );
}
