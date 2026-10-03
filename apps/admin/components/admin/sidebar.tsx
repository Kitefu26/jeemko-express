"use client";

import { LayoutDashboard, LogOut, PackageOpen, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/brand-logo";
import type { AdminUser } from "@/lib/auth/types";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/deliveries", label: "Livraisons", icon: PackageOpen },
  { href: "/admin/drivers", label: "Livreurs", icon: Truck },
] as const;

export function Sidebar({
  user,
  onLogout,
}: {
  user: AdminUser;
  onLogout(): void;
}) {
  const pathname = usePathname();
  const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();
  return (
    <aside className="sidebar">
      <BrandLogo inverse />
      <nav aria-label="Navigation administration">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={active ? "active" : undefined}>
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="sidebar__account">
        <span className="avatar" aria-hidden="true">{initials}</span>
        <span>
          <strong>{user.firstName} {user.lastName}</strong>
          <small>Administrateur</small>
        </span>
        <button type="button" onClick={onLogout} aria-label="Se déconnecter" title="Se déconnecter">
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
