"use client";

import { ShieldCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Sidebar } from "@/components/admin/sidebar";
import { useAdminSession } from "@/components/auth/admin-session-provider";

const titles: Record<string, { eyebrow: string; title: string }> = {
  "/admin": { eyebrow: "Vue d’ensemble", title: "Dashboard" },
  "/admin/deliveries": { eyebrow: "Opérations", title: "Livraisons" },
  "/admin/drivers": { eyebrow: "Équipe terrain", title: "Livreurs" },
};

export function AdminShell({ children }: { children: ReactNode }) {
  const { status, user, logout } = useAdminSession();
  const pathname = usePathname();
  if (status === "loading") {
    return <main className="session-loading" aria-live="polite">Vérification de la session…</main>;
  }
  if (status !== "authenticated" || !user) return null;
  const heading = titles[pathname] ?? titles["/admin"];

  return (
    <div className="admin-shell">
      <Sidebar user={user} onLogout={() => void logout()} />
      <main className="admin-main">
        <header className="admin-header">
          <div>
            <span>{heading.eyebrow}</span>
            <h1>{heading.title}</h1>
          </div>
          <div className="secure-chip"><ShieldCheck size={17} /> Session sécurisée</div>
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
