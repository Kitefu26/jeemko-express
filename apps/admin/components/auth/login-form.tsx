"use client";

import { LockKeyhole, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useAdminSession } from "@/components/auth/admin-session-provider";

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
    <form className="login-form" onSubmit={submit} noValidate>
      <div>
        <span className="eyebrow">Espace sécurisé</span>
        <h1>Connexion Admin</h1>
        <p>Accédez aux opérations Jeem’ko Express avec votre compte administrateur.</p>
      </div>
      <label className="field">
        <span>Téléphone</span>
        <span className="field__control">
          <Phone size={18} aria-hidden="true" />
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+221 77 000 00 00"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={isLoading}
          />
        </span>
      </label>
      <label className="field">
        <span>Mot de passe</span>
        <span className="field__control">
          <LockKeyhole size={18} aria-hidden="true" />
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isLoading}
          />
        </span>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" type="submit" disabled={isLoading}>
        {isLoading ? "Connexion…" : "Se connecter"}
      </button>
      <small className="form-note">Accès réservé aux administrateurs autorisés.</small>
    </form>
  );
}
