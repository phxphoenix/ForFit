"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import {
  ActionButton,
  EditorialInput,
  EditorialRule,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  GENERATED_ASSETS,
} from "@/components/ui/theme-constants";

type AuthFormCardProps = {
  mode: "login" | "register";
};

type ApiErrorShape = {
  ok: false;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

function PavilionArchMark() {
  return (
    <svg
      className="h-7 w-7 shrink-0"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="3"
        stroke="var(--ui-monolith-brass)"
        strokeWidth="1.5"
      />
      <path
        d="M10 34V20a10 10 0 0 1 20 0v14"
        stroke="var(--ui-monolith-fg)"
        strokeWidth="2"
      />
      <line
        x1="8"
        y1="29"
        x2="32"
        y2="12"
        stroke="var(--ui-monolith-accent)"
        strokeWidth="2"
      />
      <circle cx="20" cy="18" r="3" fill="var(--ui-monolith-accent)" />
    </svg>
  );
}

export function AuthFormCard({ mode }: AuthFormCardProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting || isDemoLoading) return;

    setErrorMessage(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { email, password, displayName }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await res.json()) as { ok: true } | ApiErrorShape;
      if (!res.ok || !body.ok) {
        const failure = body as ApiErrorShape;
        setErrorMessage(failure.message ?? "Nie udało się wykonać operacji.");
        setFieldErrors(failure.fieldErrors ?? {});
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    if (isSubmitting || isDemoLoading) return;

    setErrorMessage(null);
    setFieldErrors({});
    setIsDemoLoading(true);

    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
      });
      const body = (await res.json()) as { ok: true } | ApiErrorShape;
      if (!res.ok || !body.ok) {
        const failure = body as ApiErrorShape;
        setErrorMessage(failure.message ?? "Nie udało się uruchomić konta demo.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsDemoLoading(false);
    }
  }

  const displayNameError = fieldErrors.displayName?.[0];
  const emailError = fieldErrors.email?.[0];
  const passwordError = fieldErrors.password?.[0];

  return (
    <section
      aria-labelledby="brama-heading"
      className="grid w-full max-w-[68rem] grid-cols-1 overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline border-t-[3px] border-t-brass bg-surface shadow-[var(--ui-shadow-lg)] lg:min-h-[39rem] lg:grid-cols-[1.05fr_1fr]"
    >
      <div className="relative h-52 overflow-hidden bg-monolith-deep sm:h-64 lg:h-auto">
        <Image
          src={GENERATED_ASSETS.scarpaArtifacts}
          alt="Rzeźba schodkowa z trawertynu i mosiądzu utrzymująca kobaltową kulę w nasłonecznionym pawilonie"
          fill
          unoptimized
          priority
          sizes="(min-width: 1024px) 52vw, 100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-basalt/65 via-basalt/15 to-basalt/90 p-5 text-monolith-fg sm:p-7">
          <div className="flex items-center gap-2.5">
            <PavilionArchMark />
            <span className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-monolith-brass">
              ForFit · Pawilon Ruchu
            </span>
          </div>
          <div>
            <p className="max-w-[24ch] font-display text-xl font-bold leading-[1.15] tracking-[-0.02em] text-monolith-fg sm:text-[1.65rem] lg:text-[1.85rem]">
              Równowaga siły, oddechu i codziennego światła.
            </p>
            <p className="mt-2 hidden font-mono text-xs uppercase tracking-[0.1em] text-monolith-brass sm:block">
              Artefakt I · Równowaga ciężaru i ciszy
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-10">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
            Brama Pawilonu
          </p>
          <h1
            id="brama-heading"
            className="font-display text-[clamp(1.75rem,3.4vw,2.35rem)] font-bold leading-[1.06] tracking-[-0.025em] text-ink"
          >
            {isRegister ? "Rozpocznij swój rytm" : "Wejdź do swojego rytmu"}
          </h1>
          <p className="max-w-[46ch] text-[0.95rem] leading-relaxed text-muted">
            {isRegister
              ? "Zapisuj treningi, pilnuj odpoczynku i buduj spokojną ciągłość bez krzyczących powiadomień."
              : "Spokojny powrót do Twojego rytmu ruchu — bez presji, liczników winy i zbędnego zgiełku."}
          </p>
        </header>

        <nav
          aria-label="Tryb dostępu"
          className="grid grid-cols-2 overflow-hidden rounded-[var(--ui-radius-sm)] border border-border-subtle"
        >
          <Link
            href="/login"
            aria-current={!isRegister ? "page" : undefined}
            className={`inline-flex min-h-11 items-center justify-center px-3 text-sm font-semibold transition-colors ${FOCUS_RING_CLASS} ${
              !isRegister
                ? "bg-primary text-primary-fg"
                : "bg-canvas text-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            Logowanie
          </Link>
          <Link
            href="/register"
            aria-current={isRegister ? "page" : undefined}
            className={`inline-flex min-h-11 items-center justify-center border-l border-border-subtle px-3 text-sm font-semibold transition-colors ${FOCUS_RING_CLASS} ${
              isRegister
                ? "bg-primary text-primary-fg"
                : "bg-canvas text-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            Rejestracja
          </Link>
        </nav>

        {errorMessage ? (
          <StatusBanner tone="danger" role="alert">
            {errorMessage}
          </StatusBanner>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {isRegister ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-display-name"
                className="text-sm font-medium text-ink"
              >
                Imię lub pseudonim
              </label>
              <EditorialInput
                id="auth-display-name"
                name="displayName"
                type="text"
                autoComplete="name"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="np. Katarzyna"
                aria-invalid={Boolean(displayNameError)}
                aria-describedby={
                  displayNameError ? "auth-display-name-error" : undefined
                }
              />
              {displayNameError ? (
                <p
                  id="auth-display-name-error"
                  className="text-xs font-medium text-danger"
                >
                  {displayNameError}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="text-sm font-medium text-ink">
              Adres e-mail
            </label>
            <EditorialInput
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="twoj@email.pl"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "auth-email-error" : undefined}
            />
            {emailError ? (
              <p id="auth-email-error" className="text-xs font-medium text-danger">
                {emailError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-password"
              className="text-sm font-medium text-ink"
            >
              Hasło
            </label>
            <EditorialInput
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "Co najmniej 8 znaków" : "Twoje hasło"}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={
                passwordError ? "auth-password-error" : undefined
              }
            />
            {passwordError ? (
              <p
                id="auth-password-error"
                className="text-xs font-medium text-danger"
              >
                {passwordError}
              </p>
            ) : null}
          </div>

          <ActionButton
            type="submit"
            variant="primary"
            disabled={isSubmitting || isDemoLoading}
            className="mt-1 w-full text-base"
          >
            {isSubmitting
              ? "Chwileczkę..."
              : isRegister
                ? "Utwórz konto"
                : "Zaloguj się"}
          </ActionButton>
        </form>

        <EditorialRule label="albo bez wpisywania hasła" />

        <ActionButton
          type="button"
          variant="brass"
          onClick={handleDemoLogin}
          disabled={isSubmitting || isDemoLoading}
          className="w-full text-base"
        >
          <Sparkles className="h-4 w-4 text-terracotta" aria-hidden="true" />
          {isDemoLoading ? "Przygotowuję konto demo..." : "Wypróbuj konto Demo"}
        </ActionButton>
      </div>
    </section>
  );
}
