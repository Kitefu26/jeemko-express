"use client";

import { ArrowRight, LockKeyhole, PackageOpen, Truck } from "lucide-react";
import Link from "next/link";

import { useAdminSession } from "@/components/auth/admin-session-provider";

export default function AdminDashboardPage() {
  const { user } = useAdminSession();
  return (
    <>
      <section className="welcome-card">
        <div>
          <span className="eyebrow">Espace opérationnel</span>
          <h2>Bienvenue, {user?.firstName}.</h2>
          <p>La fondation du dashboard est prête. Les données métier seront connectées dans les prochaines phases.</p>
        </div>
        <span className="welcome-card__icon"><Truck size={42} /></span>
      </section>
      <section className="foundation-grid" aria-label="Modules de l’administration">
        <article>
          <span><PackageOpen size={22} /></span>
          <div><h3>Livraisons</h3><p>Le module opérationnel sera connecté aux APIs réelles lors de la prochaine phase.</p></div>
          <Link href="/admin/deliveries">Ouvrir <ArrowRight size={16} /></Link>
        </article>
        <article>
          <span><Truck size={22} /></span>
          <div><h3>Livreurs</h3><p>La gestion des disponibilités et affectations n’est pas encore activée.</p></div>
          <Link href="/admin/drivers">Ouvrir <ArrowRight size={16} /></Link>
        </article>
        <article>
          <span><LockKeyhole size={22} /></span>
          <div><h3>Accès sécurisé</h3><p>Le profil courant provient de PostgreSQL via <code>/auth/me</code>.</p></div>
          <strong>Actif</strong>
        </article>
      </section>
      <section className="empty-dashboard">
        <span className="eyebrow">Statistiques métier</span>
        <h2>Aucune statistique fictive</h2>
        <p>Les indicateurs seront affichés uniquement lorsqu’une API d’agrégation réelle sera disponible.</p>
      </section>
    </>
  );
}
