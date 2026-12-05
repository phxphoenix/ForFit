"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  EQUIPMENT_LABELS_PL,
  PRIMARY_MUSCLE_LABELS_PL,
  SET_TYPE_LABELS_PL,
  type ExerciseDto,
} from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import { QuickSwapSheet } from "@/features/exercises/components/QuickSwapSheet";
import type { GamificationStateDto } from "@/features/gamification/contracts";
import {
  WorkoutSetInputSchema,
  getRestTimerStorageKey,
  validateWorkoutSetForType,
  type PreviousExercisePerformanceDto,
  type PreviousExerciseSetDto,
  type SetType,
  type WorkoutDraft,
  type WorkoutDraftExercise,
  type WorkoutDraftSet,
  type WorkoutSessionDto,
  type WorkoutSetInput,
  type WorkoutTemplateDto,
} from "@/features/workouts/contracts";
import { RestTimerBar } from "@/features/workouts/components/RestTimerBar";
import { useWallClockTimer } from "@/features/workouts/hooks/useWallClockTimer";
import { useWorkoutDraft } from "@/features/workouts/hooks/useWorkoutDraft";

type WorkoutLoggerClientProps = {
  userId: string;
  initialTemplates: WorkoutTemplateDto[];
  initialExercises: ExerciseDto[];
  initialSessions: WorkoutSessionDto[];
  initialPreviousByExerciseId: Record<string, PreviousExercisePerformanceDto>;
  requestedTemplateId?: string | null;
};

type ApiFailureShape = {
  ok: false;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

type ApiEnvelope<T> = { ok: true; data: T } | ApiFailureShape;

type TemplateFormItem = {
  key: string;
  exerciseId: string;
  targetSets: number;
  defaultRestSec: number;
};

function makeClientId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseOptionalNumber(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) {
    return null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : Number.NaN;
}

function parseOptionalInt(raw: string): number | null {
  const normalized = raw.trim();
  if (!normalized) {
    return null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) && Number.isInteger(num) ? num : Number.NaN;
}

function createDraftSetFromPrevious(
  prevSet?: PreviousExerciseSetDto
): WorkoutDraftSet {
  return {
    id: makeClientId("set"),
    reps: prevSet?.reps != null ? String(prevSet.reps) : "",
    weightKg: prevSet?.weightKg != null ? String(prevSet.weightKg) : "",
    durationSec: prevSet?.durationSec != null ? String(prevSet.durationSec) : "",
    distanceMeters:
      prevSet?.distanceMeters != null ? String(prevSet.distanceMeters) : "",
    completed: false,
  };
}

function createDraftExerciseSlot(
  exercise: ExerciseDto,
  targetSets: number,
  defaultRestSec: number,
  previous?: PreviousExercisePerformanceDto
): WorkoutDraftExercise {
  const sets: WorkoutDraftSet[] = [];
  const count = Math.max(1, targetSets);
  for (let i = 0; i < count; i += 1) {
    const prevSet =
      previous?.sets[i] ?? previous?.sets[previous.sets.length - 1];
    sets.push(createDraftSetFromPrevious(prevSet));
  }
  return {
    slotId: makeClientId("slot"),
    exercise,
    defaultRestSec,
    sets,
  };
}

function formatStartedTimePl(isoTimestamp: string): string {
  try {
    return new Intl.DateTimeFormat("pl-PL", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoTimestamp));
  } catch {
    return "";
  }
}

function formatPreviousSetSummary(
  prev: PreviousExercisePerformanceDto,
  setType: SetType
): string {
  const first = prev.sets[0];
  if (!first) {
    return "";
  }
  if (setType === "STRENGTH") {
    return `${first.weightKg ?? 0} kg × ${first.reps ?? 0} (${prev.lastSessionDate})`;
  }
  if (setType === "BODYWEIGHT") {
    return `${first.reps ?? 0} powt. (${prev.lastSessionDate})`;
  }
  if (setType === "TIMED") {
    return `${first.durationSec ?? 0} s (${prev.lastSessionDate})`;
  }
  return `${first.durationSec ?? 0} s, ${first.distanceMeters ?? 0} m (${prev.lastSessionDate})`;
}

function formatDurationMinutesPl(durationSec: number): string {
  const mins = Math.max(1, Math.round(durationSec / 60));
  return `${mins} min`;
}

function extractApiError(body: ApiFailureShape, fallback: string): string {
  const firstField = body.fieldErrors
    ? Object.values(body.fieldErrors)[0]?.[0]
    : undefined;
  return firstField ?? body.message ?? fallback;
}

export function WorkoutLoggerClient({
  userId,
  initialTemplates,
  initialExercises,
  initialSessions,
  initialPreviousByExerciseId,
  requestedTemplateId = null,
}: WorkoutLoggerClientProps) {
  const router = useRouter();
  const { draft, isHydrated, saveDraft, updateDraft, clearDraft } =
    useWorkoutDraft(userId);
  const timer = useWallClockTimer(getRestTimerStorageKey(userId));

  const [templates, setTemplates] =
    useState<WorkoutTemplateDto[]>(initialTemplates);
  const [sessions, setSessions] =
    useState<WorkoutSessionDto[]>(initialSessions);
  const [previousMap, setPreviousMap] = useState<
    Record<string, PreviousExercisePerformanceDto>
  >(initialPreviousByExerciseId);

  const [swapTarget, setSwapTarget] = useState<{
    slotId: string;
    exerciseId: string;
  } | null>(null);

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState("");

  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null
  );
  const [tplNamePl, setTplNamePl] = useState("");
  const [tplDescriptionPl, setTplDescriptionPl] = useState("");
  const [tplEstimatedMinutes, setTplEstimatedMinutes] = useState("40");
  const [tplItems, setTplItems] = useState<TemplateFormItem[]>(() => [
    {
      key: makeClientId("tpl-item"),
      exerciseId: initialExercises[0]?.id ?? "",
      targetSets: 3,
      defaultRestSec: 90,
    },
  ]);

  const [isSavingSession, setIsSavingSession] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null
  );
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const exerciseById = useMemo(
    () => new Map(initialExercises.map((ex) => [ex.id, ex])),
    [initialExercises]
  );

  const filteredPickerExercises = useMemo(() => {
    const needle = exerciseSearch.trim().toLocaleLowerCase("pl-PL");
    if (!needle) {
      return initialExercises;
    }
    return initialExercises.filter((ex) =>
      ex.namePl.toLocaleLowerCase("pl-PL").includes(needle)
    );
  }, [initialExercises, exerciseSearch]);

  const sortedTemplates = useMemo(() => {
    if (!requestedTemplateId) {
      return templates;
    }
    return [...templates].sort((a, b) => {
      if (a.id === requestedTemplateId) return -1;
      if (b.id === requestedTemplateId) return 1;
      return 0;
    });
  }, [templates, requestedTemplateId]);

  const fetchPreviousForExercises = useCallback(
    async (exerciseIds: string[]) => {
      const missingIds = Array.from(
        new Set(exerciseIds.filter((id) => id && !previousMap[id]))
      );
      if (missingIds.length === 0) {
        return;
      }
      try {
        const res = await fetch(
          `/api/workouts/previous?exerciseIds=${encodeURIComponent(missingIds.join(","))}`,
          { method: "GET" }
        );
        const body = (await res.json()) as ApiEnvelope<{
          previousByExerciseId: Record<string, PreviousExercisePerformanceDto>;
        }>;
        if (res.ok && body.ok) {
          setPreviousMap((prev) => ({
            ...prev,
            ...body.data.previousByExerciseId,
          }));
        }
      } catch {
        // Non-blocking prefill fallback
      }
    },
    [previousMap]
  );

  function handleStartEmptyWorkout() {
    setErrorMessage(null);
    setStatusMessage(null);
    const nowIso = new Date().toISOString();
    const defaultEx = initialExercises[0];
    const nextDraft: WorkoutDraft = {
      version: 1,
      userId,
      templateId: null,
      titlePl: "Trening własny",
      notesPl: "",
      startedAt: nowIso,
      quickSwapsCount: 0,
      exercises: defaultEx
        ? [
            createDraftExerciseSlot(
              defaultEx,
              3,
              90,
              previousMap[defaultEx.id]
            ),
          ]
        : [],
      updatedAt: nowIso,
    };
    saveDraft(nextDraft);
    if (defaultEx && !previousMap[defaultEx.id]) {
      void fetchPreviousForExercises([defaultEx.id]);
    }
  }

  function handleStartTemplate(template: WorkoutTemplateDto) {
    setErrorMessage(null);
    setStatusMessage(null);
    const nowIso = new Date().toISOString();
    const slots: WorkoutDraftExercise[] = template.items.map((item) =>
      createDraftExerciseSlot(
        item.exercise,
        item.targetSets,
        item.defaultRestSec,
        previousMap[item.exerciseId]
      )
    );
    saveDraft({
      version: 1,
      userId,
      templateId: template.id,
      titlePl: template.namePl,
      notesPl: "",
      startedAt: nowIso,
      quickSwapsCount: 0,
      exercises: slots,
      updatedAt: nowIso,
    });
    void fetchPreviousForExercises(template.items.map((i) => i.exerciseId));
  }

  function handleAddExerciseToDraft(exercise: ExerciseDto) {
    updateDraft((current) => {
      if (!current) return current;
      const nextSlot = createDraftExerciseSlot(
        exercise,
        3,
        90,
        previousMap[exercise.id]
      );
      return {
        ...current,
        exercises: [...current.exercises, nextSlot],
      };
    });
    setShowExercisePicker(false);
    setExerciseSearch("");
    void fetchPreviousForExercises([exercise.id]);
  }

  function handleRemoveExerciseSlot(slotId: string) {
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.filter((s) => s.slotId !== slotId),
      };
    });
  }

  function handleSetFieldChange(
    slotId: string,
    setId: string,
    field: "reps" | "weightKg" | "durationSec" | "distanceMeters",
    value: string
  ) {
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((slot) => {
          if (slot.slotId !== slotId) return slot;
          return {
            ...slot,
            sets: slot.sets.map((s) =>
              s.id === setId ? { ...s, [field]: value } : s
            ),
          };
        }),
      };
    });
  }

  function handleToggleSetCompleted(
    slotId: string,
    setId: string,
    restSec: number
  ) {
    let becameCompleted = false;
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((slot) => {
          if (slot.slotId !== slotId) return slot;
          return {
            ...slot,
            sets: slot.sets.map((s) => {
              if (s.id !== setId) return s;
              const nextCompleted = !s.completed;
              if (nextCompleted) {
                becameCompleted = true;
              }
              return { ...s, completed: nextCompleted };
            }),
          };
        }),
      };
    });

    if (becameCompleted) {
      timer.start(restSec);
    }
  }

  function handleAddSetRow(slotId: string) {
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((slot) => {
          if (slot.slotId !== slotId) return slot;
          const lastSet = slot.sets[slot.sets.length - 1];
          const newSet: WorkoutDraftSet = {
            id: makeClientId("set"),
            reps: lastSet?.reps ?? "",
            weightKg: lastSet?.weightKg ?? "",
            durationSec: lastSet?.durationSec ?? "",
            distanceMeters: lastSet?.distanceMeters ?? "",
            completed: false,
          };
          return {
            ...slot,
            sets: [...slot.sets, newSet],
          };
        }),
      };
    });
  }

  function handleRemoveSetRow(slotId: string, setId: string) {
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((slot) => {
          if (slot.slotId !== slotId || slot.sets.length <= 1) return slot;
          return {
            ...slot,
            sets: slot.sets.filter((s) => s.id !== setId),
          };
        }),
      };
    });
  }

  function handleQuickSwapSelect(replacement: ExerciseDto) {
    if (!swapTarget) return;
    const { slotId } = swapTarget;

    // Replace ONLY the exercise metadata in-place while preserving ALL logged sets & other slots
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        quickSwapsCount: current.quickSwapsCount + 1,
        exercises: current.exercises.map((slot) =>
          slot.slotId === slotId ? { ...slot, exercise: replacement } : slot
        ),
      };
    });

    setSwapTarget(null);
    setStatusMessage(
      `Zamieniono ćwiczenie na „${replacement.namePl}” — zapisane serie zostały zachowane.`
    );
    void fetchPreviousForExercises([replacement.id]);
  }

  function handleDiscardDraft() {
    clearDraft();
    timer.reset();
    setErrorMessage(null);
    setStatusMessage("Wersja robocza treningu została odrzucona.");
  }

  async function handleFinishWorkout() {
    if (!draft || isSavingSession) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);

    if (draft.titlePl.trim().length < 2) {
      setErrorMessage("Podaj nazwę treningu (co najmniej 2 znaki).");
      return;
    }

    const preparedSets: WorkoutSetInput[] = [];

    for (const slot of draft.exercises) {
      let order = 0;
      for (const setRow of slot.sets) {
        if (!setRow.completed) {
          continue;
        }
        order += 1;
        const reps = parseOptionalInt(setRow.reps);
        const weightKg = parseOptionalNumber(setRow.weightKg);
        const durationSec = parseOptionalInt(setRow.durationSec);
        const distanceMeters = parseOptionalNumber(setRow.distanceMeters);

        if (
          Number.isNaN(reps) ||
          Number.isNaN(weightKg) ||
          Number.isNaN(durationSec) ||
          Number.isNaN(distanceMeters)
        ) {
          setErrorMessage(
            `Sprawdź wartości liczbowe w ćwiczeniu „${slot.exercise.namePl}” (seria ${order}).`
          );
          return;
        }

        const setType = slot.exercise.setType;
        const candidate: WorkoutSetInput = {
          exerciseId: slot.exercise.id,
          setOrder: order,
          setType,
          reps:
            setType === "STRENGTH" || setType === "BODYWEIGHT" ? reps : null,
          weightKg: setType === "STRENGTH" ? weightKg : null,
          durationSec:
            setType === "TIMED" || setType === "CARDIO" ? durationSec : null,
          distanceMeters: setType === "CARDIO" ? distanceMeters : null,
          completed: true,
        };

        const schemaResult = WorkoutSetInputSchema.safeParse(candidate);
        if (!schemaResult.success) {
          setErrorMessage(
            schemaResult.error.issues[0]?.message ??
              `Nieprawidłowe dane serii w ćwiczeniu „${slot.exercise.namePl}”.`
          );
          return;
        }

        const modalityErr = validateWorkoutSetForType(
          slot.exercise.setType,
          candidate
        );
        if (modalityErr) {
          setErrorMessage(`${slot.exercise.namePl}: ${modalityErr}`);
          return;
        }

        preparedSets.push(candidate);
      }
    }

    if (preparedSets.length === 0) {
      setErrorMessage("Oznacz co najmniej jedną serię jako ukończoną przed zapisem.");
      return;
    }

    setIsSavingSession(true);
    try {
      const completedAtIso = new Date().toISOString();
      const res = await fetch("/api/workouts/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: draft.templateId,
          titlePl: draft.titlePl.trim(),
          startedAt: draft.startedAt,
          completedAt: completedAtIso,
          notesPl: draft.notesPl.trim(),
          quickSwapsCount: draft.quickSwapsCount,
          sets: preparedSets,
        }),
      });

      const body = (await res.json()) as ApiEnvelope<{
        session: WorkoutSessionDto;
        gamification: GamificationStateDto;
      }>;

      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractApiError(
            body as ApiFailureShape,
            "Nie udało się zapisać sesji treningowej."
          )
        );
        return;
      }

      clearDraft();
      timer.reset();
      setSessions((prev) => [body.data.session, ...prev]);
      setStatusMessage(
        `Trening zapisany! Sesje w tym tygodniu: ${body.data.gamification.currentWeekSessions}.`
      );
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Twój szkic jest bezpieczny lokalnie.");
    } finally {
      setIsSavingSession(false);
    }
  }

  function openNewTemplateEditor() {
    setEditingTemplateId(null);
    setTplNamePl("");
    setTplDescriptionPl("");
    setTplEstimatedMinutes("40");
    setTplItems([
      {
        key: makeClientId("tpl-item"),
        exerciseId: initialExercises[0]?.id ?? "",
        targetSets: 3,
        defaultRestSec: 90,
      },
    ]);
    setShowTemplateEditor(true);
    setErrorMessage(null);
  }

  function openEditTemplateEditor(template: WorkoutTemplateDto) {
    setEditingTemplateId(template.id);
    setTplNamePl(template.namePl);
    setTplDescriptionPl(template.descriptionPl);
    setTplEstimatedMinutes(String(template.estimatedMinutes));
    setTplItems(
      template.items.map((item) => ({
        key: makeClientId("tpl-item"),
        exerciseId: item.exerciseId,
        targetSets: item.targetSets,
        defaultRestSec: item.defaultRestSec,
      }))
    );
    setShowTemplateEditor(true);
    setErrorMessage(null);
  }

  async function handleSaveTemplate(e: FormEvent) {
    e.preventDefault();
    if (isSavingTemplate) return;

    setErrorMessage(null);
    setStatusMessage(null);

    const estMin = parseOptionalInt(tplEstimatedMinutes);
    if (!estMin || Number.isNaN(estMin)) {
      setErrorMessage("Podaj szacowany czas treningu w minutach.");
      return;
    }

    const payload = {
      namePl: tplNamePl.trim(),
      descriptionPl: tplDescriptionPl.trim(),
      estimatedMinutes: estMin,
      items: tplItems.map((item, idx) => ({
        exerciseId: item.exerciseId,
        sortOrder: idx + 1,
        targetSets: item.targetSets,
        defaultRestSec: item.defaultRestSec,
      })),
    };

    setIsSavingTemplate(true);
    try {
      const endpoint = editingTemplateId
        ? `/api/workouts/templates/${editingTemplateId}`
        : "/api/workouts/templates";
      const method = editingTemplateId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await res.json()) as ApiEnvelope<{
        template: WorkoutTemplateDto;
      }>;

      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractApiError(
            body as ApiFailureShape,
            "Nie udało się zapisać planu treningowego."
          )
        );
        return;
      }

      if (editingTemplateId) {
        setTemplates((prev) =>
          prev.map((t) =>
            t.id === editingTemplateId ? body.data.template : t
          )
        );
        setStatusMessage("Zaktualizowano plan treningowy.");
      } else {
        setTemplates((prev) => [body.data.template, ...prev]);
        setStatusMessage("Utworzono nowy plan treningowy.");
      }
      setShowTemplateEditor(false);
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsSavingTemplate(false);
    }
  }

  async function handleDeleteTemplate(templateId: string) {
    if (deletingTemplateId) return;
    setDeletingTemplateId(templateId);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/workouts/templates/${templateId}`, {
        method: "DELETE",
      });
      const body = (await res.json()) as ApiEnvelope<{ deletedId: string }>;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractApiError(
            body as ApiFailureShape,
            "Nie udało się usunąć planu."
          )
        );
        return;
      }
      setTemplates((prev) => prev.filter((t) => t.id !== templateId));
      setStatusMessage("Usunięto plan treningowy.");
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem.");
    } finally {
      setDeletingTemplateId(null);
    }
  }

  async function handleDeleteSession(sessionId: string) {
    if (deletingSessionId) return;
    setDeletingSessionId(sessionId);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/workouts/sessions/${sessionId}`, {
        method: "DELETE",
      });
      const body = (await res.json()) as ApiEnvelope<{ deletedId: string }>;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          extractApiError(
            body as ApiFailureShape,
            "Nie udało się usunąć sesji."
          )
        );
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setStatusMessage("Usunięto sesję z historii.");
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem.");
    } finally {
      setDeletingSessionId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Trening
        </h1>
        <p className="text-sm text-muted">
          Spokojne logowanie serii, podgląd poprzednich wyników i szybka zamiana
          sprzętu bez utraty danych.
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
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-sage"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {isHydrated && draft ? (
        /* ACTIVE WORKOUT DRAFT LOGGER */
        <div className="flex flex-col gap-4">
          <div className="rounded-3xl border border-sage/40 bg-surface p-4 shadow-sm">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Wersja robocza zapisywana lokalnie • start{" "}
                <span className="tabular-nums">
                  {formatStartedTimePl(draft.startedAt)}
                </span>
              </span>

              <button
                type="button"
                onClick={handleDiscardDraft}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger/30 bg-danger/5 px-3.5 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
              >
                Porzuć trening
              </button>
            </div>

            <label
              htmlFor="active-workout-title"
              className="mb-1 block text-xs font-medium text-muted"
            >
              Nazwa treningu
            </label>
            <input
              id="active-workout-title"
              type="text"
              aria-label="Nazwa treningu"
              value={draft.titlePl}
              onChange={(e) =>
                updateDraft((cur) =>
                  cur ? { ...cur, titlePl: e.target.value } : cur
                )
              }
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2 text-base font-medium text-ink focus:border-sage focus:outline-none"
            />
          </div>

          <RestTimerBar timer={timer} />

          {/* Exercise Slots */}
          <div className="flex flex-col gap-4">
            {draft.exercises.map((slot) => {
              const prevPerf = previousMap[slot.exercise.id];
              const setType = slot.exercise.setType;
              const prevSummary = prevPerf
                ? formatPreviousSetSummary(prevPerf, setType)
                : "";

              return (
                <article
                  key={slot.slotId}
                  className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <ExerciseIllustration
                      svgPoseKey={slot.exercise.svgPoseKey}
                      titlePl={slot.exercise.namePl}
                      className="h-16 w-20 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-semibold text-ink">
                          {slot.exercise.namePl}
                        </h2>
                        <button
                          type="button"
                          onClick={() => handleRemoveExerciseSlot(slot.slotId)}
                          aria-label={`Usuń ćwiczenie ${slot.exercise.namePl}`}
                          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-subtle hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <span className="rounded-lg bg-sage/15 px-2 py-0.5 text-xs font-medium text-sage">
                          {EQUIPMENT_LABELS_PL[slot.exercise.equipment]}
                        </span>
                        <span className="rounded-lg bg-subtle px-2 py-0.5 text-xs text-muted">
                          {SET_TYPE_LABELS_PL[setType]}
                        </span>
                      </div>

                      {prevSummary ? (
                        <p className="mt-1.5 tabular-nums text-xs text-muted">
                          Poprzednio:{" "}
                          <span className="font-medium text-ink">
                            {prevSummary}
                          </span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {slot.exercise.cuesPl[0] ? (
                    <p className="mt-2.5 rounded-xl bg-subtle/60 px-3 py-2 text-xs text-muted">
                      Wskazówka: {slot.exercise.cuesPl[0]}
                    </p>
                  ) : null}

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSwapTarget({
                          slotId: slot.slotId,
                          exerciseId: slot.exercise.id,
                        })
                      }
                      aria-label={`Maszyna zajęta? Zamień ćwiczenie ${slot.exercise.namePl}`}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-clay/40 bg-clay/10 px-4 text-sm font-semibold text-ink transition-colors hover:bg-clay/20"
                    >
                      <ArrowLeftRight
                        className="h-4 w-4 text-clay"
                        aria-hidden="true"
                      />
                      Maszyna zajęta? Zamień
                    </button>
                  </div>

                  {/* Sets List */}
                  <div className="mt-4 flex flex-col gap-2.5">
                    {slot.sets.map((setRow, idx) => {
                      const setNum = idx + 1;
                      return (
                        <div
                          key={setRow.id}
                          className={`flex flex-wrap items-center gap-2 rounded-2xl border p-2.5 transition-colors ${
                            setRow.completed
                              ? "border-sage/50 bg-sage/10"
                              : "border-border-subtle bg-canvas"
                          }`}
                        >
                          <span className="w-8 shrink-0 text-center tabular-nums text-sm font-semibold text-muted">
                            #{setNum}
                          </span>

                          {setType === "STRENGTH" ? (
                            <>
                              <div className="min-w-[96px] flex-1">
                                <label
                                  htmlFor={`${setRow.id}-weight`}
                                  className="mb-0.5 block text-[11px] text-muted"
                                >
                                  Ciężar (kg)
                                </label>
                                <input
                                  id={`${setRow.id}-weight`}
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Ciężar w kg, seria ${setNum}, ${slot.exercise.namePl}`}
                                  placeholder="kg"
                                  value={setRow.weightKg}
                                  onChange={(e) =>
                                    handleSetFieldChange(
                                      slot.slotId,
                                      setRow.id,
                                      "weightKg",
                                      e.target.value
                                    )
                                  }
                                  className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                                />
                              </div>

                              <div className="min-w-[84px] flex-1">
                                <label
                                  htmlFor={`${setRow.id}-reps`}
                                  className="mb-0.5 block text-[11px] text-muted"
                                >
                                  Powtórzenia
                                </label>
                                <input
                                  id={`${setRow.id}-reps`}
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`Powtórzenia, seria ${setNum}, ${slot.exercise.namePl}`}
                                  placeholder="powt."
                                  value={setRow.reps}
                                  onChange={(e) =>
                                    handleSetFieldChange(
                                      slot.slotId,
                                      setRow.id,
                                      "reps",
                                      e.target.value
                                    )
                                  }
                                  className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                                />
                              </div>
                            </>
                          ) : null}

                          {setType === "BODYWEIGHT" ? (
                            <div className="min-w-[120px] flex-1">
                              <label
                                htmlFor={`${setRow.id}-bw-reps`}
                                className="mb-0.5 block text-[11px] text-muted"
                              >
                                Powtórzenia
                              </label>
                              <input
                                id={`${setRow.id}-bw-reps`}
                                type="text"
                                inputMode="numeric"
                                aria-label={`Powtórzenia, seria ${setNum}, ${slot.exercise.namePl}`}
                                placeholder="np. 12"
                                value={setRow.reps}
                                onChange={(e) =>
                                  handleSetFieldChange(
                                    slot.slotId,
                                    setRow.id,
                                    "reps",
                                    e.target.value
                                  )
                                }
                                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                              />
                            </div>
                          ) : null}

                          {setType === "TIMED" ? (
                            <div className="min-w-[120px] flex-1">
                              <label
                                htmlFor={`${setRow.id}-timed`}
                                className="mb-0.5 block text-[11px] text-muted"
                              >
                                Czas (s)
                              </label>
                              <input
                                id={`${setRow.id}-timed`}
                                type="text"
                                inputMode="numeric"
                                aria-label={`Czas w sekundach, seria ${setNum}, ${slot.exercise.namePl}`}
                                placeholder="np. 45"
                                value={setRow.durationSec}
                                onChange={(e) =>
                                  handleSetFieldChange(
                                    slot.slotId,
                                    setRow.id,
                                    "durationSec",
                                    e.target.value
                                  )
                                }
                                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                              />
                            </div>
                          ) : null}

                          {setType === "CARDIO" ? (
                            <>
                              <div className="min-w-[92px] flex-1">
                                <label
                                  htmlFor={`${setRow.id}-cardio-sec`}
                                  className="mb-0.5 block text-[11px] text-muted"
                                >
                                  Czas (s)
                                </label>
                                <input
                                  id={`${setRow.id}-cardio-sec`}
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`Czas w sekundach, seria ${setNum}, ${slot.exercise.namePl}`}
                                  placeholder="np. 600"
                                  value={setRow.durationSec}
                                  onChange={(e) =>
                                    handleSetFieldChange(
                                      slot.slotId,
                                      setRow.id,
                                      "durationSec",
                                      e.target.value
                                    )
                                  }
                                  className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                                />
                              </div>

                              <div className="min-w-[92px] flex-1">
                                <label
                                  htmlFor={`${setRow.id}-cardio-dist`}
                                  className="mb-0.5 block text-[11px] text-muted"
                                >
                                  Dystans (m)
                                </label>
                                <input
                                  id={`${setRow.id}-cardio-dist`}
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`Dystans w metrach, seria ${setNum}, ${slot.exercise.namePl}`}
                                  placeholder="np. 1500"
                                  value={setRow.distanceMeters}
                                  onChange={(e) =>
                                    handleSetFieldChange(
                                      slot.slotId,
                                      setRow.id,
                                      "distanceMeters",
                                      e.target.value
                                    )
                                  }
                                  className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                                />
                              </div>
                            </>
                          ) : null}

                          <div className="flex items-center gap-1.5 self-end">
                            <button
                              type="button"
                              aria-pressed={setRow.completed}
                              aria-label={`Oznacz serię ${setNum} jako ukończoną, ${slot.exercise.namePl}`}
                              onClick={() =>
                                handleToggleSetCompleted(
                                  slot.slotId,
                                  setRow.id,
                                  slot.defaultRestSec
                                )
                              }
                              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors ${
                                setRow.completed
                                  ? "border-sage bg-sage text-white"
                                  : "border-border-subtle bg-surface text-ink hover:border-sage"
                              }`}
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                            </button>

                            {slot.sets.length > 1 ? (
                              <button
                                type="button"
                                aria-label={`Usuń serię ${setNum}, ${slot.exercise.namePl}`}
                                onClick={() =>
                                  handleRemoveSetRow(slot.slotId, setRow.id)
                                }
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-surface text-muted hover:text-danger"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSetRow(slot.slotId)}
                    className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-subtle/70 px-3 text-sm font-medium text-ink transition-colors hover:border-sage"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Dodaj serię
                  </button>
                </article>
              );
            })}
          </div>

          {/* Add Exercise Drawer / Picker */}
          <div className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm">
            {!showExercisePicker ? (
              <button
                type="button"
                onClick={() => setShowExercisePicker(true)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-sage/60 bg-sage/5 px-4 text-sm font-semibold text-sage transition-colors hover:bg-sage/10"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Dodaj ćwiczenie do treningu
              </button>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">
                    Wybierz ćwiczenie z bazy
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowExercisePicker(false)}
                    aria-label="Zamknij wybór ćwiczenia"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-subtle text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Szukaj ćwiczenia do dodania"
                    placeholder="Wpisz nazwę ćwiczenia..."
                    value={exerciseSearch}
                    onChange={(e) => setExerciseSearch(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas py-2 pr-3 pl-10 text-base text-ink focus:border-sage focus:outline-none"
                  />
                </div>

                <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                  {filteredPickerExercises.map((ex) => (
                    <li key={ex.id}>
                      <button
                        type="button"
                        onClick={() => handleAddExerciseToDraft(ex)}
                        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2 text-left transition-colors hover:border-sage"
                      >
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {ex.namePl}
                          </p>
                          <p className="text-xs text-muted">
                            {PRIMARY_MUSCLE_LABELS_PL[ex.primaryMuscle]} •{" "}
                            {EQUIPMENT_LABELS_PL[ex.equipment]}
                          </p>
                        </div>
                        <span className="rounded-lg bg-sage/15 px-2.5 py-1 text-xs font-semibold text-sage">
                          Dodaj
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Notes + Finish Workout */}
          <div className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm">
            <label
              htmlFor="active-workout-notes"
              className="mb-1.5 block text-xs font-medium text-muted"
            >
              Notatka z treningu (opcjonalnie)
            </label>
            <textarea
              id="active-workout-notes"
              rows={2}
              value={draft.notesPl}
              onChange={(e) =>
                updateDraft((cur) =>
                  cur ? { ...cur, notesPl: e.target.value } : cur
                )
              }
              placeholder="Jak się dziś trenowało?"
              className="w-full rounded-xl border border-border-subtle bg-canvas p-3 text-base text-ink placeholder:text-muted focus:border-sage focus:outline-none"
            />

            <button
              type="button"
              disabled={isSavingSession}
              onClick={handleFinishWorkout}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sage px-5 py-3 text-base font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              {isSavingSession ? "Zapisywanie..." : "Zakończ trening"}
            </button>
          </div>
        </div>
      ) : (
        /* WORKOUT PICKER / TEMPLATES / RECENT HISTORY */
        <div className="flex flex-col gap-5">
          <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Rozpocznij sesję
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Wybierz gotowy plan lub zacznij pusty trening i dodawaj
                  ćwiczenia na bieżąco.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartEmptyWorkout}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-sage px-4 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
              >
                <Dumbbell className="h-4 w-4" aria-hidden="true" />
                Rozpocznij pusty trening
              </button>
            </div>
          </section>

          {/* Saved Templates */}
          <section
            aria-labelledby="templates-heading"
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="templates-heading"
                className="text-base font-semibold text-ink"
              >
                Twoje plany treningowe
              </h2>
              <button
                type="button"
                onClick={openNewTemplateEditor}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-sage"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nowy plan
              </button>
            </div>

            {showTemplateEditor ? (
              <form
                onSubmit={handleSaveTemplate}
                className="flex flex-col gap-3 rounded-3xl border border-sage/40 bg-surface p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">
                    {editingTemplateId
                      ? "Edytuj plan treningowy"
                      : "Nowy plan treningowy"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowTemplateEditor(false)}
                    aria-label="Zamknij formularz planu"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-subtle text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="tpl-name"
                    className="mb-1 block text-xs font-medium text-muted"
                  >
                    Nazwa planu
                  </label>
                  <input
                    id="tpl-name"
                    type="text"
                    required
                    value={tplNamePl}
                    onChange={(e) => setTplNamePl(e.target.value)}
                    placeholder="np. Spokojna góra ciała"
                    className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-base text-ink focus:border-sage focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="tpl-desc"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Krótki opis
                    </label>
                    <input
                      id="tpl-desc"
                      type="text"
                      value={tplDescriptionPl}
                      onChange={(e) => setTplDescriptionPl(e.target.value)}
                      placeholder="Opcjonalna notatka"
                      className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-base text-ink focus:border-sage focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="tpl-minutes"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Szacowany czas (min)
                    </label>
                    <input
                      id="tpl-minutes"
                      type="text"
                      inputMode="numeric"
                      value={tplEstimatedMinutes}
                      onChange={(e) => setTplEstimatedMinutes(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted">
                    Ćwiczenia w planie
                  </p>
                  {tplItems.map((item, idx) => (
                    <div
                      key={item.key}
                      className="flex flex-wrap items-center gap-2 rounded-2xl border border-border-subtle bg-canvas p-2.5"
                    >
                      <select
                        aria-label={`Ćwiczenie ${idx + 1} w planie`}
                        value={item.exerciseId}
                        onChange={(e) =>
                          setTplItems((prev) =>
                            prev.map((row) =>
                              row.key === item.key
                                ? { ...row, exerciseId: e.target.value }
                                : row
                            )
                          )
                        }
                        className="min-h-11 min-w-[180px] flex-1 rounded-xl border border-border-subtle bg-surface px-3 text-base text-ink focus:border-sage focus:outline-none"
                      >
                        {initialExercises.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.namePl}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`Liczba serii dla ćwiczenia ${idx + 1}`}
                        value={item.targetSets}
                        onChange={(e) =>
                          setTplItems((prev) =>
                            prev.map((row) =>
                              row.key === item.key
                                ? {
                                    ...row,
                                    targetSets: Number(e.target.value),
                                  }
                                : row
                            )
                          )
                        }
                        className="min-h-11 rounded-xl border border-border-subtle bg-surface px-3 text-base tabular-nums text-ink"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} ser.
                          </option>
                        ))}
                      </select>

                      {tplItems.length > 1 ? (
                        <button
                          type="button"
                          aria-label={`Usuń pozycję ${idx + 1}`}
                          onClick={() =>
                            setTplItems((prev) =>
                              prev.filter((row) => row.key !== item.key)
                            )
                          }
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-surface text-muted hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setTplItems((prev) => [
                        ...prev,
                        {
                          key: makeClientId("tpl-item"),
                          exerciseId: initialExercises[0]?.id ?? "",
                          targetSets: 3,
                          defaultRestSec: 90,
                        },
                      ])
                    }
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-subtle px-3 text-sm font-medium text-ink"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Dodaj pozycję
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSavingTemplate}
                  className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-sage px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {isSavingTemplate ? "Zapisywanie planu..." : "Zapisz plan"}
                </button>
              </form>
            ) : null}

            {sortedTemplates.length === 0 ? (
              <div className="rounded-3xl border border-border-subtle bg-surface p-5 text-sm text-muted">
                Nie masz jeszcze zapisanych planów. Utwórz własny lub rozpocznij
                pusty trening.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {sortedTemplates.map((tpl) => {
                  const isHighlighted = requestedTemplateId === tpl.id;
                  return (
                    <article
                      key={tpl.id}
                      className={`rounded-3xl border bg-surface p-4 shadow-sm ${
                        isHighlighted
                          ? "border-sage ring-1 ring-sage/30"
                          : "border-border-subtle"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold text-ink">
                              {tpl.namePl}
                            </h3>
                            <span className="rounded-lg bg-subtle px-2 py-0.5 tabular-nums text-xs text-muted">
                              ~{tpl.estimatedMinutes} min
                            </span>
                          </div>
                          {tpl.descriptionPl ? (
                            <p className="mt-1 text-sm text-muted">
                              {tpl.descriptionPl}
                            </p>
                          ) : null}
                          <ul className="mt-2 flex flex-wrap gap-1.5">
                            {tpl.items.map((item) => (
                              <li
                                key={item.id}
                                className="rounded-lg bg-canvas px-2.5 py-1 text-xs text-ink"
                              >
                                {item.exercise.namePl} ({item.targetSets}×)
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditTemplateEditor(tpl)}
                            aria-label={`Edytuj plan ${tpl.namePl}`}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-subtle text-ink hover:border-sage"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingTemplateId === tpl.id}
                            onClick={() => handleDeleteTemplate(tpl.id)}
                            aria-label={`Usuń plan ${tpl.namePl}`}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-subtle text-muted hover:text-danger disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartTemplate(tpl)}
                        aria-label={`Rozpocznij trening: ${tpl.namePl}`}
                        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sage px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        Rozpocznij trening
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Sessions */}
          <section
            aria-labelledby="recent-sessions-heading"
            className="flex flex-col gap-3"
          >
            <h2
              id="recent-sessions-heading"
              className="text-base font-semibold text-ink"
            >
              Ostatnie ukończone sesje
            </h2>

            {sessions.length === 0 ? (
              <div className="rounded-3xl border border-border-subtle bg-surface p-5 text-sm text-muted">
                Brak zapisanych sesji. Twój pierwszy ukończony trening pojawi się
                tutaj.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {sessions.map((sess) => {
                  const uniqueExercises = Array.from(
                    new Set(sess.sets.map((s) => s.exerciseNamePl))
                  );
                  return (
                    <article
                      key={sess.id}
                      className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-ink">
                              {sess.titlePl}
                            </h3>
                            <span
                              className={`rounded-lg px-2 py-0.5 text-xs font-medium ${
                                sess.sessionType === "RESCUE"
                                  ? "bg-clay/15 text-clay"
                                  : "bg-sage/15 text-sage"
                              }`}
                            >
                              {sess.sessionType === "RESCUE"
                                ? "Sesja ratunkowa"
                                : "Trening"}
                            </span>
                          </div>
                          <p className="mt-1 tabular-nums text-xs text-muted">
                            {sess.localDate} •{" "}
                            {formatDurationMinutesPl(sess.durationSec)} •{" "}
                            {sess.sets.length} serii
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={deletingSessionId === sess.id}
                          onClick={() => handleDeleteSession(sess.id)}
                          aria-label={`Usuń sesję ${sess.titlePl}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-canvas text-muted hover:text-danger disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      {uniqueExercises.length > 0 ? (
                        <p className="mt-2 text-xs text-muted">
                          {uniqueExercises
                            .map((name) => {
                              const firstEx = exerciseById.get(
                                sess.sets.find((s) => s.exerciseNamePl === name)
                                  ?.exerciseId ?? ""
                              );
                              return firstEx?.namePl ?? name;
                            })
                            .join(" • ")}
                        </p>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <QuickSwapSheet
        exerciseId={swapTarget?.exerciseId ?? ""}
        open={swapTarget !== null}
        onClose={() => setSwapTarget(null)}
        onSelect={handleQuickSwapSelect}
      />
    </div>
  );
}
