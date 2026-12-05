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
  const recoveryOrRestCount = draftEntries.length - trainingDaysCount;
  const availableSwapTargets = draftEntries.filter(
    (e) => e.dayType === "REST" || e.dayType === "RECOVERY"
  );

  function updateDraftDay(
    dayOfWeek: number,
    patch: Partial<Pick<ScheduleEntryDto, "dayType" | "templateId" | "preferredTime">>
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
      setStatusMessage(
        "Włączono łagodne przypomnienia na dni treningowe."
      );
      router.refresh();
    } catch {
      setErrorMessage(
        "Nie udało się aktywować powiadomień na tym urządzeniu."
      );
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
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Plan tygodnia
        </h1>
        <p className="text-sm text-muted">
          Zaplanuj dni treningowe, regenerację i odpoczynek bez presji. Gdy
          dzień się zmieni, jednym kliknięciem przesuniesz trening w ramach
          tygodnia.
        </p>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {/* Calm weekly balance overview */}
      <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-sage" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">
              Równowaga tygodnia
            </h2>
          </div>
          <span className="rounded-full bg-subtle px-3 py-1 text-xs font-medium text-ink tabular-nums">
            {trainingDaysCount} / {schedule.settings.targetSessionsPerWeek} sesje
          </span>
        </div>
        <p className="mt-2 text-sm text-muted tabular-nums">
          Zaplanowano {trainingDaysCount} dni treningowe oraz{" "}
          {recoveryOrRestCount} dni regeneracji i odpoczynku.
        </p>
        {recoveryOrRestCount === 0 ? (
          <p className="mt-2 text-xs text-clay">
            Warto zostawić co najmniej 1 dzień na regenerację lub spokojny
            odpoczynek.
          </p>
        ) : null}
      </section>

      {/* Mon-Sun Planner List */}
      <section
        aria-label="Harmonogram tygodnia"
        className="flex flex-col gap-3"
      >
        {draftEntries.map((entry) => {
          const isToday = entry.dayOfWeek === schedule.todayDayOfWeek;
          const isPickerOpen = reschedulingFromDay === entry.dayOfWeek;

          return (
            <article
              key={entry.dayOfWeek}
              className={`rounded-3xl border bg-surface p-4 shadow-sm transition-colors ${
                isToday ? "border-sage" : "border-border-subtle"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-ink">
                    {entry.dayLabelPl}
                  </h3>
                  {isToday ? (
                    <span className="rounded-full bg-sage/15 px-2.5 py-0.5 text-xs font-medium text-sage">
                      Dzisiaj
                    </span>
                  ) : null}
                </div>

                {entry.dayType === "TRAINING" && availableSwapTargets.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setReschedulingFromDay((prev) =>
                        prev === entry.dayOfWeek ? null : entry.dayOfWeek
                      )
                    }
                    disabled={isSaving || isRescheduling}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-sage/40 bg-sage/10 px-3.5 py-2 text-sm font-medium text-sage transition-colors hover:bg-sage/20 disabled:opacity-60"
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
                className="mt-3 grid grid-cols-3 gap-2"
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
                      className={`min-h-11 rounded-2xl border px-2 py-2 text-sm font-medium transition-colors ${
                        active
                          ? type === "TRAINING"
                            ? "border-sage bg-sage text-white"
                            : type === "RECOVERY"
                              ? "border-clay bg-clay/15 text-ink"
                              : "border-sage bg-subtle text-ink"
                          : "border-border-subtle bg-canvas text-muted hover:text-ink"
                      }`}
                    >
                      {DAY_TYPE_LABELS_PL[type]}
                    </button>
                  );
                })}
              </div>

              {/* Template & Preferred Time */}
              {entry.dayType !== "REST" ? (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`plan-tpl-${entry.dayOfWeek}`}
                      className="text-xs font-medium text-muted"
                    >
                      Szablon treningu
                    </label>
                    <select
                      id={`plan-tpl-${entry.dayOfWeek}`}
                      aria-label={`Szablon treningu dla ${entry.dayLabelPl}`}
                      value={entry.templateId ?? ""}
                      onChange={(e) =>
                        updateDraftDay(entry.dayOfWeek, {
                          templateId: e.target.value ? e.target.value : null,
                        })
                      }
                      className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-base text-ink focus:border-sage focus:outline-none"
                    >
                      <option value="">Dowolny trening / bez szablonu</option>
                      {schedule.templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.namePl} ({tpl.estimatedMinutes} min)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`plan-time-${entry.dayOfWeek}`}
                      className="flex items-center gap-1 text-xs font-medium text-muted"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Pora
                    </label>
                    <input
                      id={`plan-time-${entry.dayOfWeek}`}
                      aria-label={`Preferowana godzina dla ${entry.dayLabelPl}`}
                      type="time"
                      value={entry.preferredTime}
                      onChange={(e) =>
                        updateDraftDay(entry.dayOfWeek, {
                          preferredTime: e.target.value,
                        })
                      }
                      className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-2.5 text-xs text-muted">
                  Dzień pełnego odpoczynku — brak przypomnień i pełne zachowanie
                  serii.
                </p>
              )}

              {/* Guilt-free 1-tap reschedule target selector */}
              {isPickerOpen ? (
                <div className="mt-3 rounded-2xl border border-sage/30 bg-subtle/70 p-3.5">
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
                        className="inline-flex min-h-11 items-center rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-sage hover:bg-sage/10"
                      >
                        {target.dayLabelPl} ({DAY_TYPE_LABELS_PL[target.dayType]})
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setReschedulingFromDay(null)}
                      className="inline-flex min-h-11 items-center rounded-xl border border-transparent px-3 py-2 text-sm text-muted hover:text-ink"
                    >
                      Anuluj
                    </button>
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}
      </section>

      <button
        type="button"
        onClick={saveDraftToServer}
        disabled={isSaving || isRescheduling}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-sage px-5 py-3 text-base font-medium text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving
          ? "Zapisywanie planu..."
          : hasUnsavedChanges
            ? "Zapisz plan tygodnia"
            : "Zapisz zmiany planu"}
      </button>

      {/* Non-intrusive Web Push Reminders */}
      <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
        <div className="flex items-start gap-2.5">
          <Bell className="mt-0.5 h-5 w-5 shrink-0 text-clay" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-ink">
              Łagodne przypomnienia (Web Push)
            </h2>
            <p className="text-sm text-muted">
              Wysyłamy spokojne przypomnienie wyłącznie w zaplanowane dni
              treningowe, poza ciszą nocną (
              <span className="tabular-nums">
                {schedule.settings.quietHoursStart}–
                {schedule.settings.quietHoursEnd}
              </span>
              ) i nigdy po ukończonym już treningu lub sesji ratunkowej.
            </p>
          </div>
        </div>

        {!pushSupported ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-canvas p-4 text-sm text-ink">
            <Smartphone
              className="mt-0.5 h-5 w-5 shrink-0 text-sage"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p className="font-medium">
                Tryb powiadomień wymaga aplikacji na ekranie początkowym
              </p>
              <p className="text-xs text-muted">
                Na iPhone powiadomienia push działają po dodaniu ForFit do
                ekranu początkowego (Udostępnij &rarr; Do ekranu początkowego) w
                iOS 16.4+.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-2.5">
            {!pushActive ? (
              <button
                type="button"
                onClick={handleEnablePush}
                disabled={isPushBusy}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sage px-4 py-3 text-base font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isPushBusy
                  ? "Aktywowanie..."
                  : "Włącz łagodne przypomnienia"}
              </button>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSendTestPush}
                  disabled={isPushBusy}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-sage bg-sage/10 px-4 py-2.5 text-sm font-medium text-sage transition-colors hover:bg-sage/20 disabled:opacity-60"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Wyślij próbne powiadomienie
                </button>
                <button
                  type="button"
                  onClick={handleDisablePush}
                  disabled={isPushBusy}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-canvas px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-60"
                >
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                  Wyłącz przypomnienia
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-3">
          <Link
            href="/ustawienia"
            className="inline-flex min-h-11 items-center text-sm font-medium text-sage hover:underline"
          >
            Zmień godziny ciszy nocnej i strefę czasową w Ustawieniach &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
