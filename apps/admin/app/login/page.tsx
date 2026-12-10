'use client';

import { Bike, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';

import { LoginForm } from '@/components/auth/login-form';
import { BrandLogo } from '@/components/brand-logo';
import { Card, Text, Flex, Box } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setIsLoaded(true));
  }, []);

  return (
    <main className="login-page">
      <section className="login-visual" aria-label="Jeem'ko Express Administration">
        <div className="login-visual__pattern" />
        <div className="login-visual__content">
          <BrandLogo inverse />
          <Flex direction="column" className="login-visual__inner">
            <Flex gap="var(--spacing-md)" alignItems="center">
              <Box className="login-visual__icon">
                <Bike size={54} />
              </Box>
              <div>
                <Text variant="overline">Pilotage des opérations</Text>
                <Text variant="display-3xl" className="login-visual__title">
                  Livrer Dakar,<br />avec confiance.
                </Text>
              </div>
            </Flex>

            <Text variant="body-lg" className="login-visual__description">
              Un espace clair, sécurisé et intuitif pour superviser toutes les opérations Jeem'ko Express — livraisons, chauffeurs, zones et tarification.
            </Text>

            <Flex gap="var(--spacing-xl)" wrap>
              <Flex gap="var(--spacing-sm)" alignItems="center">
                <Box className="login-visual__feature-icon">
                  <ShieldCheck size={20} />
                </Box>
                <Text variant="label-md" className="login-visual__feature-text">Session web protégée</Text>
              </Flex>
              <Flex gap="var(--spacing-sm)" alignItems="center">
                <Box className="login-visual__feature-icon">
                  <CheckCircle2 size={20} />
                </Box>
                <Text variant="label-md" className="login-visual__feature-text">Accès réservé au rôle ADMIN</Text>
              </Flex>
              <Flex gap="var(--spacing-sm)" alignItems="center">
                <Box className="login-visual__feature-icon">
                  <Sparkles size={20} />
                </Box>
                <Text variant="label-md" className="login-visual__feature-text">Interface moderne &amp; réactive</Text>
              </Flex>
            </Flex>
          </Flex>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel__mobile-brand"><BrandLogo /></div>

        <Card variant="elevated" padding="lg" className="login-form-card">
          <Flex direction="column" gap="var(--spacing-lg)" className="login-form-wrapper">
            <Flex direction="column" gap="var(--spacing-xs)" className="login-form-header">
              <Text variant="overline" className="login-form-eyebrow">Espace sécurisé</Text>
              <Text variant="heading-2xl">Connexion Admin</Text>
              <Text variant="body-md" className="login-form-description">
                Accédez aux opérations Jeem'ko Express avec votre compte administrateur.
              </Text>
            </Flex>

            <LoginForm />

            <Text variant="caption" className="login-form-note">
              Accès réservé aux administrateurs autorisés.
            </Text>
          </Flex>
        </Card>
      </section>
    </main>
  );
}