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
import {
  persistLocaleCookieClient,
  SUPPORTED_LOCALES,
  useLocale,
  type Locale,
} from "@/lib/i18n";
import { getAuthMessages } from "@/lib/i18n/messages/auth";

type AuthFormCardProps = {
  mode: "login" | "register";
};

type ApiErrorShape = {
  ok: false;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

function syncDocumentLang(locale: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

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
  const { locale, setLocale } = useLocale();
  const t = getAuthMessages(locale);
  const isRegister = mode === "register";

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [isLocaleSwitching, setIsLocaleSwitching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleLocaleSwitch(nextLocale: Locale) {
    if (nextLocale === locale || isLocaleSwitching) return;

    const prevLocale = locale;
    setErrorMessage(null);
    setLocale(nextLocale);
    persistLocaleCookieClient(nextLocale);
    syncDocumentLang(nextLocale);
    setIsLocaleSwitching(true);

    try {
      const res = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });
      const body = (await res.json()) as
        | { ok: true; data: { locale: Locale } }
        | ApiErrorShape;
      if (!res.ok || !body.ok) {
        setLocale(prevLocale);
        persistLocaleCookieClient(prevLocale);
        syncDocumentLang(prevLocale);
        const failure = body as ApiErrorShape;
        setErrorMessage(
          failure.message ?? getAuthMessages(prevLocale).errors.localeSwitchFailed
        );
        return;
      }
      router.refresh();
    } catch {
      setLocale(prevLocale);
      persistLocaleCookieClient(prevLocale);
      syncDocumentLang(prevLocale);
      setErrorMessage(getAuthMessages(prevLocale).errors.networkError);
    } finally {
      setIsLocaleSwitching(false);
    }
  }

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
        setErrorMessage(failure.message ?? t.errors.operationFailed);
        setFieldErrors(failure.fieldErrors ?? {});
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage(t.errors.networkError);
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
        setErrorMessage(failure.message ?? t.errors.demoFailed);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage(t.errors.networkError);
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
          alt={t.hero.imageAlt}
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
              {t.hero.brandTag}
            </span>
          </div>
          <div>
            <p className="max-w-[24ch] font-display text-xl font-bold leading-[1.15] tracking-[-0.02em] text-monolith-fg sm:text-[1.65rem] lg:text-[1.85rem]">
              {t.hero.quote}
            </p>
            <p className="mt-2 hidden font-mono text-xs uppercase tracking-[0.1em] text-monolith-brass sm:block">
              {t.hero.caption}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-10">
        <header className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
              {t.header.eyebrow}
            </p>

            <div
              role="group"
              aria-label={t.localeToggle.ariaLabel}
              className="inline-flex shrink-0 overflow-hidden rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas"
            >
              {SUPPORTED_LOCALES.map((code, idx) => {
                const active = locale === code;
                const label =
                  code === "pl" ? t.localeToggle.pl : t.localeToggle.en;
                const title =
                  code === "pl"
                    ? t.localeToggle.plTitle
                    : t.localeToggle.enTitle;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => void handleLocaleSwitch(code)}
                    disabled={isLocaleSwitching}
                    aria-pressed={active}
                    title={title}
                    className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-2.5 font-mono text-xs font-semibold uppercase tracking-[0.08em] transition-colors ${
                      idx > 0 ? "border-l border-border-subtle" : ""
                    } ${FOCUS_RING_CLASS} ${
                      active
                        ? "bg-primary text-primary-fg"
                        : "bg-canvas text-muted hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <h1
            id="brama-heading"
            className="font-display text-[clamp(1.75rem,3.4vw,2.35rem)] font-bold leading-[1.06] tracking-[-0.025em] text-ink"
          >
            {isRegister ? t.header.registerTitle : t.header.loginTitle}
          </h1>
          <p className="max-w-[46ch] text-[0.95rem] leading-relaxed text-muted">
            {isRegister ? t.header.registerLead : t.header.loginLead}
          </p>
        </header>

        <nav
          aria-label={t.tabs.ariaLabel}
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
            {t.tabs.login}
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
            {t.tabs.register}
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
                {t.fields.displayNameLabel}
              </label>
              <EditorialInput
                id="auth-display-name"
                name="displayName"
                type="text"
                autoComplete="name"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.fields.displayNamePlaceholder}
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
              {t.fields.emailLabel}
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
              placeholder={t.fields.emailPlaceholder}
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
              {t.fields.passwordLabel}
            </label>
            <EditorialInput
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isRegister
                  ? t.fields.passwordPlaceholderRegister
                  : t.fields.passwordPlaceholderLogin
              }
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
              ? t.actions.submitting
              : isRegister
                ? t.actions.submitRegister
                : t.actions.submitLogin}
          </ActionButton>
        </form>

        <EditorialRule label={t.actions.dividerLabel} />

        <ActionButton
          type="button"
          variant="brass"
          onClick={handleDemoLogin}
          disabled={isSubmitting || isDemoLoading}
          className="w-full text-base"
        >
          <Sparkles className="h-4 w-4 text-terracotta" aria-hidden="true" />
          {isDemoLoading ? t.actions.demoLoading : t.actions.demoCta}
        </ActionButton>
      </div>
    </section>
  );
}
