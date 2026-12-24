"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Bell,
  BellOff,
  CalendarDays,
  CheckCircle2,
  Clock,
  Smartphone,
  Sparkles,
} from "lucide-react";
import {
  DAY_TYPE_LABELS_PL,
  type DayType,
  type ScheduleEntryDto,
  type WeeklyScheduleDto,
} from "@/features/schedule/contracts";
import {
  ActionButton,
  EditorialBadge,
  EditorialInput,
  EditorialSelect,
  EditorialSurface,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  GENERATED_ASSETS,
} from "@/components/ui/theme-constants";

type ScheduleClientProps = {
  initialSchedule: WeeklyScheduleDto;
};

type ApiFailureShape = {
  ok: false;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

type ApiEnvelope<T> = { ok: true; data: T } | ApiFailureShape;

const DAY_TYPES: readonly DayType[] = ["TRAINING", "RECOVERY", "REST"];

const MONOLITH_BY_DAY_TYPE: Record<
  DayType,
  { src: string; altPrefixPl: string; roleTitlePl: string; barClass: string }
> = {
  TRAINING: {
    src: GENERATED_ASSETS.monolithStrength,
    altPrefixPl: "Kobaltowy monolit siły",
    roleTitlePl: "Filar siły",
    barClass: "border-b-[3px] border-b-primary",
  },
  RECOVERY: {
    src: GENERATED_ASSETS.monolithRecovery,
    altPrefixPl: "Terakotowa stela regeneracji",
    roleTitlePl: "Łuk regeneracji",
    barClass: "border-b-[3px] border-b-terracotta",
  },
  REST: {
    src: GENERATED_ASSETS.monolithRest,
    altPrefixPl: "Trawertynowy blok ciszy i odpoczynku",
    roleTitlePl: "Cisza i odpoczynek",
    barClass: "border-b-[3px] border-b-brass",
  },
};

const noopSubscribe = () => () => {};

function getClientPushSupported(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function extractErrorMessage(body: ApiFailureShape, fallback: string): string {
  const firstField = body.fieldErrors
    ? Object.values(body.fieldErrors)[0]?.[0]
    : undefined;
  return firstField ?? body.message ?? fallback;
}

export function ScheduleClient({ initialSchedule }: ScheduleClientProps) {
  const router = useRouter();

  const [schedule, setSchedule] = useState<WeeklyScheduleDto>(initialSchedule);
  const [draftEntries, setDraftEntries] = useState<ScheduleEntryDto[]>(
    initialSchedule.entries
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [reschedulingFromDay, setReschedulingFromDay] = useState<number | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isPushBusy, setIsPushBusy] = useState(false);

  const pushSupported = useSyncExternalStore(
    noopSubscribe,
    getClientPushSupported,
    () => false
  );
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!pushSupported) {
      return;
    }

    let cancelled = false;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (!cancelled && sub?.endpoint) {
          setCurrentEndpoint(sub.endpoint);
        }
      })
      .catch(() => {
        // Safe ignore when SW is not yet registered
      });

    return () => {
      cancelled = true;
    };
  }, [pushSupported]);

  const trainingDaysCount = draftEntries.filter(
    (e) => e.dayType === "TRAINING"
  ).length;
  const recoveryDaysCount = draftEntries.filter(
    (e) => e.dayType === "RECOVERY"
  ).length;
  const recoveryOrRestCount = draftEntries.length - trainingDaysCount;
  const availableSwapTargets = draftEntries.filter(
    (e) => e.dayType === "REST" || e.dayType === "RECOVERY"
  );

  function updateDraftDay(
    dayOfWeek: number,
    patch: Partial<
      Pick<ScheduleEntryDto, "dayType" | "templateId" | "preferredTime">
    >
  ) {
    setDraftEntries((prev) =>
      prev.map((entry) => {
        if (entry.dayOfWeek !== dayOfWeek) {
          return entry;
        }
        const nextDayType = patch.dayType ?? entry.dayType;
        const nextTemplateId =
          nextDayType === "REST"
            ? null
            : patch.templateId !== undefined
              ? patch.templateId
              : entry.templateId;
        const matchedTemplateName = nextTemplateId
          ? (schedule.templates.find((t) => t.id === nextTemplateId)?.namePl ??
            null)
          : null;

        return {
          ...entry,
          dayType: nextDayType,
          templateId: nextTemplateId,
          templateNamePl: matchedTemplateName,
          preferredTime: patch.preferredTime ?? entry.preferredTime,
        };
      })
    );
    setHasUnsavedChanges(true);
    setReschedulingFromDay(null);
  }

  async function saveDraftToServer(): Promise<boolean> {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const res = await fetch("/api/schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entries: draftEntries.map((e) => ({
            dayOfWeek: e.dayOfWeek,
            dayType: e.dayType,
            templateId: e.dayType === "REST" ? null : e.templateId,
            preferredTime: e.preferredTime,
          })),
        }),
      });
      const body = (await res.json()) as ApiEnvelope<WeeklyScheduleDto>;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractErrorMessage(
            body as ApiFailureShape,
            "Nie udało się zapisać planu tygodnia."
          )
        );
        return false;
      }

      setSchedule(body.data);
      setDraftEntries(body.data.entries);
      setHasUnsavedChanges(false);
      setStatusMessage("Plan tygodnia został zapisany.");
      router.refresh();
      return true;
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleReschedule(fromDay: number, toDay: number) {
    if (isSaving || isRescheduling) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);

    if (hasUnsavedChanges) {
      const saved = await saveDraftToServer();
      if (!saved) {
        return;
      }
    }

    setIsRescheduling(true);
    try {
      const res = await fetch("/api/schedule/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromDay, toDay }),
      });
      const body = (await res.json()) as ApiEnvelope<{
        schedule: WeeklyScheduleDto;
        badgeAwarded: string;
        movedFromDay: number;
        movedToDay: number;
      }>;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractErrorMessage(
            body as ApiFailureShape,
            "Nie udało się przesunąć treningu."
          )
        );
        return;
      }

      const targetDayName =
        body.data.schedule.entries.find((e) => e.dayOfWeek === toDay)
          ?.dayLabelPl ?? "";

      setSchedule(body.data.schedule);
      setDraftEntries(body.data.schedule.entries);
      setHasUnsavedChanges(false);
      setReschedulingFromDay(null);
      setStatusMessage(
        `Przeniesiono trening na dzień ${targetDayName} bez utraty rytmu.`
      );
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsRescheduling(false);
    }
  }

  async function handleEnablePush() {
    if (isPushBusy) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);

    if (!pushSupported) {
      setErrorMessage(
        "Powiadomienia push wymagają dodania ForFit do ekranu początkowego iPhone."
      );
      return;
    }

    if (!schedule.vapidPublicKey) {
      setErrorMessage(
        "Serwer nie ma jeszcze skonfigurowanego klucza publicznego VAPID."
      );
      return;
    }

    setIsPushBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setErrorMessage(
          "Zgoda na powiadomienia nie została przyznana. Możesz włączyć ją w ustawieniach urządzenia."
        );
        return;
      }

      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(schedule.vapidPublicKey),
        });
      }

      const subJson = subscription.toJSON();
      const endpoint = subJson.endpoint;
      const p256dh = subJson.keys?.p256dh;
      const auth = subJson.keys?.auth;

      if (!endpoint || !p256dh || !auth) {
        setErrorMessage(
          "Przeglądarka nie zwróciła pełnych kluczy subskrypcji Web Push."
        );
        return;
      }

      const subRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint,
          keys: { p256dh, auth },
          userAgent: navigator.userAgent.slice(0, 280),
        }),
      });
      const subBody = (await subRes.json()) as ApiEnvelope<{
        subscription: { id: string; endpoint: string };
      }>;
      if (!subRes.ok || !subBody.ok) {
        setErrorMessage(
          extractErrorMessage(
            subBody as ApiFailureShape,
            "Nie udało się zapisać subskrypcji powiadomień."
          )
        );
        return;
      }

      const settingsRes = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remindersEnabled: true }),
      });
      if (!settingsRes.ok) {
        setErrorMessage(
          "Zapisano urządzenie, ale nie udało się włączyć przełącznika przypomnień."
        );
        return;
      }

      setCurrentEndpoint(endpoint);
      setSchedule((prev) => ({
        ...prev,
        subscriptionCount: Math.max(1, prev.subscriptionCount),
        settings: { ...prev.settings, remindersEnabled: true },
      }));
      setStatusMessage("Włączono łagodne przypomnienia na dni treningowe.");
      router.refresh();
    } catch {
      setErrorMessage("Nie udało się aktywować powiadomień na tym urządzeniu.");
    } finally {
      setIsPushBusy(false);
    }
  }

  async function handleDisablePush() {
    if (isPushBusy) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setIsPushBusy(true);
    try {
      let endpointToRemove = currentEndpoint;
      if (!endpointToRemove && pushSupported) {
        try {
          const reg = await navigator.serviceWorker.ready;
          const activeSub = await reg.pushManager.getSubscription();
          if (activeSub) {
            endpointToRemove = activeSub.endpoint;
            await activeSub.unsubscribe();
          }
        } catch {
          // Ignore browser unsubscribe errors
        }
      }

      if (endpointToRemove) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: endpointToRemove }),
        });
      }

      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remindersEnabled: false }),
      });

      setCurrentEndpoint(null);
      setSchedule((prev) => ({
        ...prev,
        subscriptionCount: 0,
        settings: { ...prev.settings, remindersEnabled: false },
      }));
      setStatusMessage("Łagodne przypomnienia zostały wyłączone.");
      router.refresh();
    } catch {
      setErrorMessage("Nie udało się wyłączyć przypomnień. Spróbuj ponownie.");
    } finally {
      setIsPushBusy(false);
    }
  }

  async function handleSendTestPush() {
    if (isPushBusy) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setIsPushBusy(true);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const body = (await res.json()) as ApiEnvelope<{
        sent: number;
        removedStale: number;
        failed: number;
      }>;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractErrorMessage(
            body as ApiFailureShape,
            "Nie udało się wysłać próbnego powiadomienia."
          )
        );
        return;
      }

      if (body.data.sent > 0) {
        setStatusMessage("Wysłano próbne spokojne powiadomienie.");
      } else {
        setErrorMessage(
          "Powiadomienie próbne nie dotarło — sprawdź uprawnienia przeglądarki."
        );
      }
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsPushBusy(false);
    }
  }

  const pushActive =
    schedule.settings.remindersEnabled &&
    (schedule.subscriptionCount > 0 || currentEndpoint !== null);

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Architectural 7-Pillar Colonnade Hero */}
      <header className="relative overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-monolith-deep shadow-[var(--ui-shadow-sm)]">
        <img
          src={GENERATED_ASSETS.colonnadeRhythm}
          alt="Siedem trawertynowych filarów kolumnady odbijających się w spokojnym basenie bazaltowym"
          className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
        />
        <div className="relative z-10 flex min-h-[14.5rem] flex-col justify-end gap-2 bg-gradient-to-r from-monolith-deep/92 via-monolith-deep/70 to-monolith-deep/20 p-6 text-monolith-fg sm:p-7">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-monolith-brass">
            Kolumnada 7 filarów
          </p>
          <h1 className="font-display text-[clamp(1.875rem,3.6vw,2.75rem)] font-bold leading-[1.06] tracking-[-0.025em] text-monolith-fg">
            Plan tygodnia
          </h1>
          <p className="max-w-[58ch] text-sm leading-relaxed text-monolith-muted sm:text-[0.96rem]">
            Zaplanuj dni treningowe, regenerację i odpoczynek bez presji. Gdy
            dzień się zmieni, jednym kliknięciem przesuniesz trening w ramach
            tygodnia.
          </p>
          <p className="mt-1 font-mono text-xs uppercase tracking-[0.08em] text-monolith-fg/90 tabular-nums">
            7 dni · {trainingDaysCount} filary siły · {recoveryDaysCount}{" "}
            regeneracji · bez presji
          </p>
        </div>
      </header>

      {errorMessage ? (
        <StatusBanner tone="danger">{errorMessage}</StatusBanner>
      ) : null}

      {statusMessage ? (
        <StatusBanner tone="success">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </span>
        </StatusBanner>
      ) : null}

      {/* Calm weekly balance overview */}
      <EditorialSurface variant="slab" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays
              className="h-5 w-5 text-primary"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-ink">
              Równowaga tygodnia
            </h2>
          </div>
          <EditorialBadge tone="accent" className="tabular-nums">
            {trainingDaysCount} / {schedule.settings.targetSessionsPerWeek}{" "}
            sesje
          </EditorialBadge>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-muted tabular-nums">
          Zaplanowano {trainingDaysCount} dni treningowe oraz{" "}
          {recoveryOrRestCount} dni regeneracji i odpoczynku.
        </p>

        {/* Monolith material legend */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hairline pt-3 font-mono text-xs text-muted">
          <span className="inline-flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-[1px] bg-primary"
              aria-hidden="true"
            />
            Trening · Filar siły
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-[1px] bg-terracotta"
              aria-hidden="true"
            />
            Regeneracja · Łuk oddechu
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-[1px] border border-border-subtle bg-surface"
              aria-hidden="true"
            />
            Odpoczynek · Cisza
          </span>
        </div>

        {recoveryOrRestCount === 0 ? (
          <p className="mt-2.5 text-xs font-medium text-terracotta">
            Warto zostawić co najmniej 1 dzień na regenerację lub spokojny
            odpoczynek.
          </p>
        ) : null}
      </EditorialSurface>

      {/* Mon-Sun Sculptural Monolith Planner Grid */}
      <section
        aria-label="Harmonogram tygodnia"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {draftEntries.map((entry) => {
          const isToday = entry.dayOfWeek === schedule.todayDayOfWeek;
          const isPickerOpen = reschedulingFromDay === entry.dayOfWeek;
          const monolith = MONOLITH_BY_DAY_TYPE[entry.dayType];

          return (
            <article
              key={entry.dayOfWeek}
              data-today={isToday ? "true" : undefined}
              className={`flex flex-col overflow-hidden rounded-[var(--ui-radius-sm)] border bg-surface shadow-[var(--ui-shadow-sm)] transition-colors ${
                isToday
                  ? "border-terracotta border-t-2 border-t-terracotta"
                  : "border-hairline border-t-2 border-t-brass"
              }`}
            >
              {/* Sculptural Monolith Photograph above day controls */}
              <div
                className={`relative h-36 w-full overflow-hidden bg-surface-tinted ${monolith.barClass}`}
              >
                <img
                  src={monolith.src}
                  alt={`${monolith.altPrefixPl} — ${entry.dayLabelPl}`}
                  className="h-full w-full object-cover object-[50%_54%] transition-transform duration-300"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-monolith-deep/85 via-monolith-deep/45 to-transparent px-4 py-2.5 text-monolith-fg">
                  <span className="font-mono text-xs font-medium uppercase tracking-[0.1em]">
                    {entry.shortLabelPl} · {monolith.roleTitlePl}
                  </span>
                  {isToday ? (
                    <span className="rounded-[var(--ui-radius-sm)] bg-terracotta px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-monolith-fg">
                      Dzisiaj
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3.5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-ink">
                    {entry.dayLabelPl}
                  </h3>

                  {entry.dayType === "TRAINING" &&
                  availableSwapTargets.length > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setReschedulingFromDay((prev) =>
                          prev === entry.dayOfWeek ? null : entry.dayOfWeek
                        )
                      }
                      disabled={isSaving || isRescheduling}
                      className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-primary/35 bg-accent-soft px-3.5 py-2 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-fg disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING_CLASS}`}
                    >
                      <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                      Przesuń trening
                    </button>
                  ) : null}
                </div>

                {/* Day type selector */}
                <div
                  role="group"
                  aria-label={`Typ dnia dla ${entry.dayLabelPl}`}
                  className="grid grid-cols-3 gap-2"
                >
                  {DAY_TYPES.map((type) => {
                    const active = entry.dayType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateDraftDay(entry.dayOfWeek, { dayType: type })
                        }
                        className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-2 py-2 text-sm font-semibold transition-colors ${FOCUS_RING_CLASS} ${
                          active
                            ? type === "TRAINING"
                              ? "border-primary bg-primary text-primary-fg"
                              : type === "RECOVERY"
                                ? "border-terracotta bg-warm-soft text-terracotta"
                                : "border-brass bg-subtle text-ink"
                            : "border-border-subtle bg-canvas text-muted hover:border-primary/50 hover:text-ink"
                        }`}
                      >
                        {DAY_TYPE_LABELS_PL[type]}
                      </button>
                    );
                  })}
                </div>

                {/* Template & Preferred Time */}
                {entry.dayType !== "REST" ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`plan-tpl-${entry.dayOfWeek}`}
                        className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-muted"
                      >
                        Szablon treningu
                      </label>
                      <EditorialSelect
                        id={`plan-tpl-${entry.dayOfWeek}`}
                        aria-label={`Szablon treningu dla ${entry.dayLabelPl}`}
                        value={entry.templateId ?? ""}
                        onChange={(e) =>
                          updateDraftDay(entry.dayOfWeek, {
                            templateId: e.target.value ? e.target.value : null,
                          })
                        }
                      >
                        <option value="">Dowolny trening / bez szablonu</option>
                        {schedule.templates.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.namePl} ({tpl.estimatedMinutes} min)
                          </option>
                        ))}
                      </EditorialSelect>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`plan-time-${entry.dayOfWeek}`}
                        className="flex items-center gap-1 font-mono text-xs font-medium uppercase tracking-[0.06em] text-muted"
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Pora
                      </label>
                      <EditorialInput
                        id={`plan-time-${entry.dayOfWeek}`}
                        aria-label={`Preferowana godzina dla ${entry.dayLabelPl}`}
                        type="time"
                        value={entry.preferredTime}
                        onChange={(e) =>
                          updateDraftDay(entry.dayOfWeek, {
                            preferredTime: e.target.value,
                          })
                        }
                        className="tabular-nums"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-hairline pt-2.5 text-xs leading-relaxed text-muted">
                    Dzień pełnego odpoczynku — brak przypomnień i pełne
                    zachowanie serii.
                  </p>
                )}

                {/* Guilt-free 1-tap reschedule target selector */}
                {isPickerOpen ? (
                  <div className="rounded-[var(--ui-radius-sm)] border border-primary/30 bg-accent-soft p-3.5">
                    <p className="text-sm font-medium text-ink">
                      Wybierz nowy dzień w tym tygodniu — bez żadnej kary:
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {availableSwapTargets.map((target) => (
                        <button
                          key={target.dayOfWeek}
                          type="button"
                          onClick={() =>
                            handleReschedule(entry.dayOfWeek, target.dayOfWeek)
                          }
                          disabled={isRescheduling}
                          className={`inline-flex min-h-11 cursor-pointer items-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-primary hover:bg-primary hover:text-primary-fg disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING_CLASS}`}
                        >
                          {target.dayLabelPl} ({DAY_TYPE_LABELS_PL[target.dayType]})
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setReschedulingFromDay(null)}
                        className={`inline-flex min-h-11 cursor-pointer items-center rounded-[var(--ui-radius-sm)] border border-transparent px-3 py-2 text-sm font-medium text-muted hover:text-ink ${FOCUS_RING_CLASS}`}
                      >
                        Anuluj
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>

      <ActionButton
        variant="primary"
        onClick={saveDraftToServer}
        disabled={isSaving || isRescheduling}
        className="w-full py-3 text-base"
      >
        {isSaving
          ? "Zapisywanie planu..."
          : hasUnsavedChanges
            ? "Zapisz plan tygodnia"
            : "Zapisz zmiany planu"}
      </ActionButton>

      {/* Non-intrusive Web Push Reminders */}
      <EditorialSurface variant="slab" padding="md">
        <div className="flex items-start gap-3">
          <Bell
            className="mt-0.5 h-5 w-5 shrink-0 text-terracotta"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
              Spokojny impuls · Web Push
            </p>
            <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-ink">
              Łagodne przypomnienia (Web Push)
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Wysyłamy spokojne przypomnienie wyłącznie w zaplanowane dni
              treningowe, poza ciszą nocną (
              <span className="font-mono tabular-nums text-ink">
                {schedule.settings.quietHoursStart}–
                {schedule.settings.quietHoursEnd}
              </span>
              ) i nigdy po ukończonym już treningu lub sesji ratunkowej.
            </p>
          </div>
        </div>

        {!pushSupported ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-4 text-sm text-ink">
            <Smartphone
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p className="font-medium">
                Tryb powiadomień wymaga aplikacji na ekranie początkowym
              </p>
              <p className="text-xs leading-relaxed text-muted">
                Na iPhone powiadomienia push działają po dodaniu ForFit do
                ekranu początkowego (Udostępnij &rarr; Do ekranu początkowego) w
                iOS 16.4+.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-2.5">
            {!pushActive ? (
              <ActionButton
                variant="primary"
                onClick={handleEnablePush}
                disabled={isPushBusy}
                className="w-full py-3 text-base"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isPushBusy
                  ? "Aktywowanie..."
                  : "Włącz łagodne przypomnienia"}
              </ActionButton>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <ActionButton
                  variant="secondary"
                  onClick={handleSendTestPush}
                  disabled={isPushBusy}
                  className="flex-1"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Wyślij próbne powiadomienie
                </ActionButton>
                <ActionButton
                  variant="brass"
                  onClick={handleDisablePush}
                  disabled={isPushBusy}
                  className="flex-1"
                >
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                  Wyłącz przypomnienia
                </ActionButton>
              </div>
            )}
          </div>
        )}

        <div className="mt-3 border-t border-hairline pt-2">
          <Link
            href="/ustawienia"
            className={`inline-flex min-h-11 items-center rounded-[var(--ui-radius-sm)] text-sm font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
          >
            Zmień godziny ciszy nocnej i strefę czasową w Ustawieniach &rarr;
          </Link>
        </div>
      </EditorialSurface>
    </div>
  );
}
