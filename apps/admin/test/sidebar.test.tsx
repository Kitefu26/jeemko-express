import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Sidebar } from "@/components/admin/sidebar";
import type { AdminUser } from "@/lib/auth/types";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin" }));

const admin: AdminUser = {
  id: "30000000-0000-4000-8000-000000000001",
  firstName: "Penda",
  lastName: "Diop",
  phone: "+221770000000",
  email: null,
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-10-03T00:00:00.000Z",
};

describe("Sidebar", () => {
  it("shows the Phase 1 navigation and triggers logout", () => {
    const logout = vi.fn();
    render(<Sidebar user={admin} onLogout={logout} />);
    expect(screen.getByRole("link", { name: /dashboard/i })).toBeVisible();
    expect(screen.getByRole("link", { name: /livraisons/i })).toBeVisible();
    expect(screen.getByRole("link", { name: /livreurs/i })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /se déconnecter/i }));
    expect(logout).toHaveBeenCalledOnce();
  });
});
