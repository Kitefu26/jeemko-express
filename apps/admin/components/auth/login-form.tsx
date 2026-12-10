"use client";

import { LockKeyhole, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useAdminSession } from "@/components/auth/admin-session-provider";
import { Button, Input, Text, Flex, Box } from "@/components/ui";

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
      setError("Telephone et mot de passe requis.");
      return;
    }
    const message = await login({ phone: phone.trim(), password });
    setPassword("");
    setError(message);
  }

  return (
    <form onSubmit={submit} noValidate>
      <Flex direction="column" gap="var(--spacing-lg)">
        <Flex direction="column" gap="var(--spacing-xs)" className="login-form-header">
          <Text variant="overline" className="login-form-eyebrow">Espace sécurisé</Text>
          <Text variant="heading-2xl">Connexion Admin</Text>
          <Text variant="body-md" className="login-form-description">
            Accédez aux opérations Jeem&apos;ko Express avec votre compte administrateur.
          </Text>
        </Flex>

        <Flex direction="column" gap="var(--spacing-md)">
          <Input
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            placeholder="+221 77 000 00 00"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={isLoading}
            icon={<Phone size={18} aria-hidden="true" />}
            iconPosition="left"
            required
          />
          <Input
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isLoading}
            icon={<LockKeyhole size={18} aria-hidden="true" />}
            iconPosition="left"
            required
          />
        </Flex>

        {error && (
          <Text variant="body-sm" className="login-form-error" role="alert">
            {error}
          </Text>
        )}

        <Button type="submit" disabled={isLoading} fullWidth size="lg">
          {isLoading ? "Connexion..." : "Se connecter"}
        </Button>

        <Text variant="caption" className="login-form-note">
          Accès réservé aux administrateurs autorisés.
        </Text>
      </Flex>
    </form>
  );
}