"use client";

import { LockKeyhole, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useAdminSession } from "@/components/auth/admin-session-provider";
import { Button, Input } from "@/components/ui";

export function LoginForm() {
  const { login, status } = useAdminSession();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isLoading = status === "loading";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!phone.trim() || !password) {
      setError("Téléphone et mot de passe requis.");
      return;
    }
    const message = await login({ phone: phone.trim(), password });
    setPassword("");
    setError(message);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div>
        <span className="eyebrow">Espace sécurisé</span>
        <h1>Connexion Admin</h1>
        <p>Accédez aux opérations Jeem’ko Express avec votre compte administrateur.</p>
      </div>
      <Input
        label="Téléphone"
        type="tel"
        autoComplete="tel"
        placeholder="+221 77 000 00 00"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        disabled={isLoading}
        prefixIcon={<Phone size={18} aria-hidden="true" />}
        required
      />
      <Input
        label="Mot de passe"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        disabled={isLoading}
        prefixIcon={<LockKeyhole size={18} aria-hidden="true" />}
        required
      />
      {error && <p className="text-sm text-[var(--color-error)]" role="alert">{error}</p>}
      <Button type="submit" disabled={isLoading} fullWidth size="lg">
        {isLoading ? "Connexion…" : "Se connecter"}
      </Button>
      <small className="text-sm text-[var(--color-muted)] block text-center">
        Accès réservé aux administrateurs autorisés.
      </small>
    </form>
  );
}
