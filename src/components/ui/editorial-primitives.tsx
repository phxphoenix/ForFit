"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { FOCUS_RING_CLASS } from "./theme-constants";

function joinClasses(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type EditorialSurfaceVariant =
  | "slab"
  | "paper"
  | "raised"
  | "tinted"
  | "muted"
  | "accent"
  | "plain";

export type EditorialSurfaceProps = HTMLAttributes<HTMLDivElement> & {
  variant?: EditorialSurfaceVariant;
  padding?: "none" | "sm" | "md" | "lg";
};

const SURFACE_VARIANT_CLASSES: Record<EditorialSurfaceVariant, string> = {
  slab: "bg-surface border border-hairline border-t-2 border-t-brass rounded-[var(--ui-radius-sm)] shadow-[var(--ui-shadow-sm)]",
  paper:
    "bg-surface border border-hairline border-t-2 border-t-brass rounded-[var(--ui-radius-sm)] shadow-[var(--ui-shadow-sm)]",
  raised:
    "bg-surface-elevated border border-hairline border-t-2 border-t-brass rounded-[var(--ui-radius-sm)] shadow-[var(--ui-shadow-lg)]",
  tinted:
    "bg-surface-tinted border border-hairline rounded-[var(--ui-radius-sm)]",
  muted:
    "bg-surface-tinted border border-hairline rounded-[var(--ui-radius-sm)]",
  accent:
    "bg-accent-soft border border-primary/25 border-t-2 border-t-primary rounded-[var(--ui-radius-sm)]",
  plain: "bg-transparent border-0",
};

const SURFACE_PADDING_CLASSES = {
  none: "",
  sm: "p-3.5",
  md: "p-5",
  lg: "p-6 sm:p-7",
} as const;

export function EditorialSurface({
  variant = "slab",
  padding = "md",
  className,
  children,
  ...props
}: EditorialSurfaceProps) {
  return (
    <div
      className={joinClasses(
        SURFACE_VARIANT_CLASSES[variant],
        SURFACE_PADDING_CLASSES[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type EditorialHeaderProps = {
  eyebrow?: string;
  title: string;
  lead?: string;
  subtitle?: string;
  as?: "h1" | "h2" | "h3";
  action?: ReactNode;
  bordered?: boolean;
  className?: string;
};

export function EditorialHeader({
  eyebrow,
  title,
  lead,
  subtitle,
  as = "h1",
  action,
  bordered = true,
  className,
}: EditorialHeaderProps) {
  const HeadingTag = as;
  const description = lead ?? subtitle;

  const titleClasses =
    as === "h1"
      ? "font-display text-[clamp(1.875rem,3.6vw,2.75rem)] font-bold leading-[1.06] tracking-[-0.025em] text-ink"
      : as === "h2"
        ? "font-display text-[clamp(1.375rem,2.4vw,1.75rem)] font-bold leading-[1.12] tracking-[-0.02em] text-ink"
        : "font-display text-lg font-semibold leading-[1.2] tracking-[-0.015em] text-ink";

  return (
    <div
      className={joinClasses(
        "flex flex-wrap items-end justify-between gap-4",
        bordered && "border-b border-hairline pb-5",
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow ? (
          <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
            {eyebrow}
          </p>
        ) : null}
        <HeadingTag className={titleClasses}>{title}</HeadingTag>
        {description ? (
          <p className="max-w-[60ch] text-[0.96rem] leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function SectionHeading(props: Omit<EditorialHeaderProps, "as"> & { as?: "h1" | "h2" | "h3" }) {
  return <EditorialHeader as={props.as ?? "h2"} bordered={props.bordered ?? false} {...props} />;
}

export function EditorialRule({
  label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  if (!label) {
    return (
      <hr
        className={joinClasses("border-0 border-t border-hairline", className)}
      />
    );
  }
  return (
    <div className={joinClasses("flex items-center gap-3", className)}>
      <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
      <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-muted">
        {label}
      </span>
      <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
    </div>
  );
}

export type ActionButtonVariant =
  | "primary"
  | "secondary"
  | "brass"
  | "quiet"
  | "danger";

const BUTTON_VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  primary:
    "border border-primary bg-primary text-primary-fg hover:bg-primary-hover active:scale-[0.985]",
  secondary:
    "border border-border-subtle bg-surface text-ink hover:border-primary hover:bg-accent-soft",
  brass:
    "border-[1.5px] border-brass bg-transparent text-ink hover:bg-warm-soft",
  quiet:
    "border border-transparent bg-transparent text-muted hover:bg-subtle hover:text-ink",
  danger:
    "border border-danger/35 bg-danger-bg text-danger hover:border-danger",
};

export type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ActionButtonVariant;
};

export const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  function ActionButton(
    { variant = "primary", type = "button", className, children, ...props },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={joinClasses(
          "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[var(--ui-radius-sm)] px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55",
          BUTTON_VARIANT_CLASSES[variant],
          FOCUS_RING_CLASS,
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

export type EditorialLinkButtonProps = ComponentPropsWithoutRef<typeof Link> & {
  variant?: ActionButtonVariant;
};

export function EditorialLinkButton({
  variant = "primary",
  className,
  children,
  ...props
}: EditorialLinkButtonProps) {
  return (
    <Link
      className={joinClasses(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--ui-radius-sm)] px-4 text-sm font-semibold transition-colors",
        BUTTON_VARIANT_CLASSES[variant],
        FOCUS_RING_CLASS,
        className
      )}
      {...props}
    >
      {children}
    </Link>
  );
}

const BASE_CONTROL_CLASS =
  "w-full min-h-11 rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas px-3.5 py-2 text-base text-ink placeholder:text-muted/80 aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-bg disabled:cursor-not-allowed disabled:opacity-60";

export const EditorialInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function EditorialInput({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={joinClasses(BASE_CONTROL_CLASS, FOCUS_RING_CLASS, className)}
      {...props}
    />
  );
});

export const EditorialSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function EditorialSelect({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={joinClasses(
        BASE_CONTROL_CLASS,
        "cursor-pointer pr-9",
        FOCUS_RING_CLASS,
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export const EditorialTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function EditorialTextarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={joinClasses(
        BASE_CONTROL_CLASS,
        "min-h-24 resize-y leading-relaxed",
        FOCUS_RING_CLASS,
        className
      )}
      {...props}
    />
  );
});

export type EditorialBadgeTone = "neutral" | "accent" | "warm" | "ok" | "warn";

const BADGE_TONE_CLASSES: Record<EditorialBadgeTone, string> = {
  neutral: "bg-subtle text-muted border border-hairline",
  accent: "bg-accent-soft text-primary border border-primary/30",
  warm: "bg-warm-soft text-terracotta border border-terracotta/30",
  ok: "bg-status-ok-bg text-status-ok border border-status-ok-border",
  warn: "bg-status-warn-bg text-status-warn border border-status-warn/35",
};

export function EditorialBadge({
  tone = "neutral",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: EditorialBadgeTone }) {
  return (
    <span
      className={joinClasses(
        "inline-flex items-center gap-1.5 rounded-[var(--ui-radius-sm)] px-2.5 py-1 font-mono text-xs font-medium tracking-[0.04em]",
        BADGE_TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export type StatusBannerTone = "info" | "success" | "warn" | "danger";

const BANNER_TONE_CLASSES: Record<StatusBannerTone, string> = {
  info: "border border-hairline border-l-4 border-l-primary bg-accent-soft text-ink",
  success:
    "border border-status-ok-border border-l-4 border-l-status-ok bg-status-ok-bg text-status-ok",
  warn: "border border-status-warn/35 border-l-4 border-l-status-warn bg-status-warn-bg text-status-warn",
  danger:
    "border border-danger/35 border-l-4 border-l-danger bg-danger-bg text-danger",
};

export function StatusBanner({
  tone = "info",
  role,
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: StatusBannerTone }) {
  const resolvedRole = role ?? (tone === "danger" ? "alert" : "status");
  return (
    <div
      role={resolvedRole}
      className={joinClasses(
        "flex flex-wrap items-center justify-between gap-3 rounded-[var(--ui-radius-sm)] px-4 py-3 text-sm font-medium leading-relaxed",
        BANNER_TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type StatFigureProps = {
  value: string | number;
  unit?: string;
  label: string;
  className?: string;
};

export function StatFigure({ value, unit, label, className }: StatFigureProps) {
  return (
    <div className={joinClasses("flex flex-col gap-1", className)}>
      <span className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
        {label}
      </span>
      <div className="flex items-baseline gap-1.5">
        <span className="tabular-nums font-mono text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {value}
        </span>
        {unit ? (
          <span className="font-mono text-sm font-medium text-muted">
            {unit}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export type SheetDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
};

export function SheetDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  className,
}: SheetDialogProps) {
  const { locale } = useLocale();
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-monolith-deep/65 p-0 sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={joinClasses(
          "flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-[var(--ui-radius-lg)] border border-hairline border-t-2 border-t-brass bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-ink shadow-[var(--ui-shadow-lg)] sm:rounded-[var(--ui-radius-sm)] sm:pb-6",
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              id={titleId}
              className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="text-sm leading-relaxed text-muted">{subtitle}</p>
            ) : null}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={locale === "en" ? "Close panel" : "Zamknij panel"}
            className={joinClasses(
              "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas text-muted transition-colors hover:border-primary hover:text-ink",
              FOCUS_RING_CLASS
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
