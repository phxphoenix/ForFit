"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, Sparkles } from "lucide-react";

type AuthFormCardProps = {
  mode: "login" | "register";
};

type ApiErrorShape = {
  ok: false;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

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

  return (
    <section className="w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-6 shadow-sm">
      <header className="mb-6 flex flex-col gap-2">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-subtle text-sage">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {isRegister ? "Rozpocznij z ForFit" : "Witaj ponownie w ForFit"}
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          {isRegister
            ? "Twoja spokojna przestrzeń treningu, regeneracji i codziennego rytmu."
            : "Spokojny powrót do Twojego rytmu ruchu bez presji i zbędnego zgiełku."}
        </p>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </div>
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
            <input
              id="auth-display-name"
              name="displayName"
              type="text"
              autoComplete="name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Np. Kasia"
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-muted/70 focus:border-sage focus:outline-none"
            />
            {fieldErrors.displayName?.[0] ? (
              <p className="text-xs text-danger">{fieldErrors.displayName[0]}</p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-email" className="text-sm font-medium text-ink">
            Adres e-mail
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="twoj@email.pl"
            className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-muted/70 focus:border-sage focus:outline-none"
          />
          {fieldErrors.email?.[0] ? (
            <p className="text-xs text-danger">{fieldErrors.email[0]}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-password" className="text-sm font-medium text-ink">
            Hasło
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isRegister ? "Co najmniej 8 znaków" : "Twoje hasło"}
            className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base text-ink placeholder:text-muted/70 focus:border-sage focus:outline-none"
          />
          {fieldErrors.password?.[0] ? (
            <p className="text-xs text-danger">{fieldErrors.password[0]}</p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isDemoLoading}
          className="mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-sage px-4 py-3 text-base font-medium text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? "Chwileczkę..."
            : isRegister
              ? "Utwórz konto"
              : "Zaloguj się"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="text-xs uppercase tracking-wider text-muted">lub</span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>

      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={isSubmitting || isDemoLoading}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-subtle px-4 py-3 text-base font-medium text-ink transition-colors hover:bg-subtle/80 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4 text-clay" aria-hidden="true" />
        {isDemoLoading ? "Przygotowuję konto demo..." : "Wypróbuj konto Demo"}
      </button>

      <footer className="mt-6 text-center">
        {isRegister ? (
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center px-3 text-sm font-medium text-sage underline-offset-4 hover:underline"
          >
            Masz już konto? Zaloguj się
          </Link>
        ) : (
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center justify-center px-3 text-sm font-medium text-sage underline-offset-4 hover:underline"
          >
            Pierwszy raz w ForFit? Załóż konto
          </Link>
        )}
      </footer>
    </section>
  );
}
