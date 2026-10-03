import { Bike, CheckCircle2, ShieldCheck } from "lucide-react";

import { LoginForm } from "@/components/auth/login-form";
import { BrandLogo } from "@/components/brand-logo";

export default function LoginPage() {
  return (
    <main className="login-page">
      <section className="login-visual" aria-label="Jeem'ko Express Administration">
        <BrandLogo inverse />
        <div className="login-visual__content">
          <span className="login-visual__icon"><Bike size={54} /></span>
          <p className="eyebrow">Pilotage des opérations</p>
          <h2>Livrer Dakar,<br />avec confiance.</h2>
          <p>Un espace clair et sécurisé pour superviser les opérations Jeem’ko Express.</p>
        </div>
        <ul>
          <li><ShieldCheck size={18} /> Session web protégée</li>
          <li><CheckCircle2 size={18} /> Accès réservé au rôle ADMIN</li>
        </ul>
      </section>
      <section className="login-panel">
        <div className="login-panel__mobile-brand"><BrandLogo /></div>
        <LoginForm />
      </section>
    </main>
  );
}
