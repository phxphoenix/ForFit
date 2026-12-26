"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Dumbbell,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import {
  ActionButton,
  EditorialBadge,
  EditorialHeader,
  EditorialInput,
  EditorialSelect,
  EditorialSurface,
  EditorialTextarea,
  SectionHeading,
  SheetDialog,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  resolveExerciseMedia,
  type ExerciseMediaEntry,
} from "@/components/ui/theme-constants";
import { type ExerciseDto } from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import { QuickSwapSheet } from "@/features/exercises/components/QuickSwapSheet";
import type { GamificationStateDto } from "@/features/gamification/contracts";
import {
  formatLocaleDate,
  localizeErrorMessage,
  toLocalizedLowerCase,
  useLocale,
  type Locale,
} from "@/lib/i18n";
import {
  getEquipmentLabel,
  getPrimaryMuscleLabel,
  getSetTypeLabel,
  localizeExercise,
  localizeExerciseMediaAlt,
} from "@/lib/i18n/catalog";
import { getWorkoutsMessages } from "@/lib/i18n/messages/workouts";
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

type LightboxState = {
  media: ExerciseMediaEntry;
  exercise: ExerciseDto;
};

function prefersReducedMotion(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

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

function formatStartedTime(isoTimestamp: string, locale: Locale): string {
  try {
    return formatLocaleDate(new Date(isoTimestamp), locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatPreviousSetSummary(
  prev: PreviousExercisePerformanceDto,
  setType: SetType,
  repsUnit: string
): string {
  const first = prev.sets[0];
  if (!first) {
    return "";
  }
  if (setType === "STRENGTH") {
    return `${first.weightKg ?? 0} kg × ${first.reps ?? 0} (${prev.lastSessionDate})`;
  }
  if (setType === "BODYWEIGHT") {
    return `${first.reps ?? 0} ${repsUnit} (${prev.lastSessionDate})`;
  }
  if (setType === "TIMED") {
    return `${first.durationSec ?? 0} s (${prev.lastSessionDate})`;
  }
  return `${first.durationSec ?? 0} s, ${first.distanceMeters ?? 0} m (${prev.lastSessionDate})`;
}

function formatPreviousRowCell(
  prevSet: PreviousExerciseSetDto | undefined,
  setType: SetType,
  repsUnit: string
): string {
  if (!prevSet) {
    return "—";
  }
  if (setType === "STRENGTH") {
    return `${prevSet.weightKg ?? 0} kg × ${prevSet.reps ?? 0}`;
  }
  if (setType === "BODYWEIGHT") {
    return `${prevSet.reps ?? 0} ${repsUnit}`;
  }
  if (setType === "TIMED") {
    return `${prevSet.durationSec ?? 0} s`;
  }
  return `${prevSet.durationSec ?? 0} s · ${prevSet.distanceMeters ?? 0} m`;
}

function formatDurationMinutes(durationSec: number): string {
  const mins = Math.max(1, Math.round(durationSec / 60));
  return `${mins} min`;
}

function extractApiError(
  body: ApiFailureShape,
  fallback: string,
  locale: Locale
): string {
  const firstField = body.fieldErrors
    ? Object.values(body.fieldErrors)[0]?.[0]
    : undefined;
  return localizeErrorMessage(firstField ?? body.message ?? fallback, locale);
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
  const { locale } = useLocale();
  const t = getWorkoutsMessages(locale);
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

  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [isLightboxPlaying, setIsLightboxPlaying] = useState(false);
  const lightboxVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = lightboxVideoRef.current;
    if (!lightbox || !video) {
      return;
    }

    if (prefersReducedMotion()) {
      return;
    }

    const playPromise = video.play?.();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => setIsLightboxPlaying(true))
        .catch(() => setIsLightboxPlaying(false));
    }

    return () => {
      if (!video.paused) {
        video.pause?.();
      }
    };
  }, [lightbox]);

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

  const localizedExercises = useMemo(
    () => initialExercises.map((ex) => localizeExercise(ex, locale)),
    [initialExercises, locale]
  );

  const exerciseById = useMemo(
    () => new Map(localizedExercises.map((ex) => [ex.id, ex])),
    [localizedExercises]
  );

  const filteredPickerExercises = useMemo(() => {
    const needle = toLocalizedLowerCase(exerciseSearch.trim(), locale);
    if (!needle) {
      return localizedExercises;
    }
    return localizedExercises.filter((ex) =>
      toLocalizedLowerCase(ex.namePl, locale).includes(needle)
    );
  }, [localizedExercises, exerciseSearch, locale]);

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

  function openLightbox(media: ExerciseMediaEntry, exercise: ExerciseDto) {
    setIsLightboxPlaying(false);
    setLightbox({ media, exercise });
  }

  function handleToggleLightboxVideo() {
    const videoEl = lightboxVideoRef.current;
    if (!videoEl) {
      return;
    }
    if (isLightboxPlaying) {
      videoEl.pause?.();
      setIsLightboxPlaying(false);
      return;
    }
    try {
      const playResult = videoEl.play?.();
      if (playResult && typeof playResult.then === "function") {
        playResult
          .then(() => setIsLightboxPlaying(true))
          .catch(() => setIsLightboxPlaying(false));
      } else {
        setIsLightboxPlaying(true);
      }
    } catch {
      setIsLightboxPlaying(false);
    }
  }

  function handleStartEmptyWorkout() {
    setErrorMessage(null);
    setStatusMessage(null);
    const nowIso = new Date().toISOString();
    const defaultEx = localizedExercises[0];
    const nextDraft: WorkoutDraft = {
      version: 1,
      userId,
      templateId: null,
      titlePl: t.draft.defaultEmptyTitle,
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
        localizeExercise(item.exercise, locale),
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
    const localizedReplacement = localizeExercise(replacement, locale);

    // Replace ONLY the exercise metadata in-place while preserving ALL logged sets & other slots
    updateDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        quickSwapsCount: current.quickSwapsCount + 1,
        exercises: current.exercises.map((slot) =>
          slot.slotId === slotId
            ? { ...slot, exercise: localizedReplacement }
            : slot
        ),
      };
    });

    setSwapTarget(null);
    setStatusMessage(t.draft.swappedNotice(localizedReplacement.namePl));
    void fetchPreviousForExercises([localizedReplacement.id]);
  }

  function handleDiscardDraft() {
    clearDraft();
    timer.reset();
    setErrorMessage(null);
    setStatusMessage(t.draft.discardedNotice);
  }

  async function handleFinishWorkout() {
    if (!draft || isSavingSession) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);

    if (draft.titlePl.trim().length < 2) {
      setErrorMessage(t.errors.titleTooShort);
      return;
    }

    const preparedSets: WorkoutSetInput[] = [];

    for (const slot of draft.exercises) {
      const slotExercise = localizeExercise(slot.exercise, locale);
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
          setErrorMessage(t.errors.invalidNumbers(slotExercise.namePl, order));
          return;
        }

        const setType = slotExercise.setType;
        const candidate: WorkoutSetInput = {
          exerciseId: slotExercise.id,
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
          const issueMsg = schemaResult.error.issues[0]?.message;
          setErrorMessage(
            issueMsg
              ? localizeErrorMessage(issueMsg, locale)
              : t.errors.invalidSetData(slotExercise.namePl)
          );
          return;
        }

        const modalityErr = validateWorkoutSetForType(
          slotExercise.setType,
          candidate
        );
        if (modalityErr) {
          setErrorMessage(
            `${slotExercise.namePl}: ${localizeErrorMessage(modalityErr, locale)}`
          );
          return;
        }

        preparedSets.push(candidate);
      }
    }

    if (preparedSets.length === 0) {
      setErrorMessage(t.errors.noCompletedSets);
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
            t.errors.saveSessionFailed,
            locale
          )
        );
        return;
      }

      clearDraft();
      timer.reset();
      setSessions((prev) => [body.data.session, ...prev]);
      setStatusMessage(
        t.draft.savedNotice(body.data.gamification.currentWeekSessions)
      );
      router.refresh();
    } catch {
      setErrorMessage(t.errors.offlineDraftSafe);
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
      setErrorMessage(t.errors.estimatedMinutesRequired);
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
            t.errors.saveTemplateFailed,
            locale
          )
        );
        return;
      }

      if (editingTemplateId) {
        setTemplates((prev) =>
          prev.map((tItem) =>
            tItem.id === editingTemplateId ? body.data.template : tItem
          )
        );
        setStatusMessage(t.templates.updatedNotice);
      } else {
        setTemplates((prev) => [body.data.template, ...prev]);
        setStatusMessage(t.templates.createdNotice);
      }
      setShowTemplateEditor(false);
      router.refresh();
    } catch {
      setErrorMessage(t.errors.offlineRetry);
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
            t.errors.deleteTemplateFailed,
            locale
          )
        );
        return;
      }
      setTemplates((prev) => prev.filter((tItem) => tItem.id !== templateId));
      setStatusMessage(t.templates.deletedNotice);
      router.refresh();
    } catch {
      setErrorMessage(t.errors.offline);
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
            t.errors.deleteSessionFailed,
            locale
          )
        );
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setStatusMessage(t.history.deletedNotice);
      router.refresh();
    } catch {
      setErrorMessage(t.errors.offline);
    } finally {
      setDeletingSessionId(null);
    }
  }

  const activeLightboxExercise = lightbox
    ? localizeExercise(lightbox.exercise, locale)
    : null;
  const activeLightboxAlt =
    lightbox && activeLightboxExercise
      ? localizeExerciseMediaAlt(
          activeLightboxExercise.slug,
          lightbox.media.altPl,
          locale
        )
      : "";

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow={t.header.eyebrow}
        title={t.header.title}
        lead={t.header.lead}
      />

      {errorMessage ? (
        <StatusBanner tone="danger" role="alert">
          <span>{errorMessage}</span>
        </StatusBanner>
      ) : null}

      {statusMessage ? (
        <StatusBanner tone="success" role="status">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </span>
        </StatusBanner>
      ) : null}

      {isHydrated && draft ? (
        /* ACTIVE WORKOUT STUDIO: 2-column architectural split on desktop */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)] lg:items-start">
          {/* Left Column: Session Ledger */}
          <div className="flex min-w-0 flex-col gap-5">
            <EditorialSurface variant="slab" padding="md">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <EditorialBadge tone="warm">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t.draft.savedLocallyPrefix}{" "}
                    <span className="tabular-nums">
                      {formatStartedTime(draft.startedAt, locale)}
                    </span>
                  </span>
                </EditorialBadge>

                <ActionButton variant="danger" onClick={handleDiscardDraft}>
                  {t.draft.discard}
                </ActionButton>
              </div>

              <label
                htmlFor="active-workout-title"
                className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted"
              >
                {t.draft.titleLabel}
              </label>
              <EditorialInput
                id="active-workout-title"
                type="text"
                aria-label={t.draft.titleLabel}
                value={draft.titlePl}
                onChange={(e) =>
                  updateDraft((cur) =>
                    cur ? { ...cur, titlePl: e.target.value } : cur
                  )
                }
                className="font-display font-semibold"
              />
            </EditorialSurface>

            {/* Exercise Ledgers */}
            <div className="flex flex-col gap-5">
              {draft.exercises.map((slot, slotIdx) => {
                const slotExercise = localizeExercise(slot.exercise, locale);
                const prevPerf = previousMap[slotExercise.id];
                const setType = slotExercise.setType;
                const prevSummary = prevPerf
                  ? formatPreviousSetSummary(
                      prevPerf,
                      setType,
                      t.exercise.repsUnit
                    )
                  : "";
                const media = resolveExerciseMedia({
                  slug: slotExercise.slug,
                  namePl: slotExercise.namePl,
                  svgPoseKey: slotExercise.svgPoseKey,
                });
                const mediaAlt = media
                  ? localizeExerciseMediaAlt(
                      slotExercise.slug,
                      media.altPl,
                      locale
                    )
                  : "";

                const gridColsClass =
                  setType === "STRENGTH" || setType === "CARDIO"
                    ? "grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_auto] sm:grid-cols-[2.5rem_6.25rem_5.75rem_minmax(4.5rem,1fr)_auto]"
                    : "grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:grid-cols-[2.5rem_7.5rem_minmax(4.5rem,1fr)_auto]";

                return (
                  <article
                    key={slot.slotId}
                    className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-surface p-4 shadow-[var(--ui-shadow-sm)] sm:p-5"
                  >
                    {/* Exercise Header */}
                    <div className="flex flex-col gap-3 border-b border-hairline pb-3.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {media ? (
                          <button
                            type="button"
                            onClick={() => openLightbox(media, slotExercise)}
                            aria-label={t.exercise.videoPreviewAria(
                              slotExercise.namePl
                            )}
                            className={`group relative min-h-11 h-16 w-24 shrink-0 cursor-zoom-in overflow-hidden rounded-[2px] border border-brass bg-basalt p-0 sm:w-28 ${FOCUS_RING_CLASS}`}
                          >
                            <img
                              src={media.posterSrc}
                              alt={mediaAlt}
                              className="block h-full w-full object-cover object-[center_22%] transition-transform duration-300 group-hover:scale-105"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute right-1 bottom-1 inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-monolith-brass/70 bg-basalt/85 text-monolith-fg"
                            >
                              <ZoomIn className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        ) : (
                          <ExerciseIllustration
                            svgPoseKey={slotExercise.svgPoseKey}
                            titlePl={slotExercise.namePl}
                            className="h-16 w-20 shrink-0 rounded-[2px] border border-hairline bg-subtle p-1"
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-terracotta">
                            {t.exercise.eyebrow(slotIdx)}
                          </p>
                          <h2 className="mt-0.5 font-display text-lg font-bold leading-snug tracking-[-0.015em] text-ink">
                            {slotExercise.namePl}
                          </h2>

                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <EditorialBadge tone="accent">
                              {getEquipmentLabel(
                                slotExercise.equipment,
                                locale
                              )}
                            </EditorialBadge>
                            <EditorialBadge tone="neutral">
                              {getSetTypeLabel(setType, locale)}
                            </EditorialBadge>
                          </div>

                          {prevSummary ? (
                            <p className="mt-1.5 font-mono text-xs tabular-nums text-muted">
                              {t.exercise.previousPrefix}{" "}
                              <span className="font-semibold text-ink">
                                {prevSummary}
                              </span>
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <ActionButton
                          variant="brass"
                          onClick={() =>
                            setSwapTarget({
                              slotId: slot.slotId,
                              exerciseId: slotExercise.id,
                            })
                          }
                          aria-label={t.exercise.swapAria(slotExercise.namePl)}
                          className="px-3 text-xs sm:text-sm"
                        >
                          <ArrowLeftRight
                            className="h-4 w-4 text-terracotta"
                            aria-hidden="true"
                          />
                          <span>{t.exercise.swapButton}</span>
                        </ActionButton>

                        <button
                          type="button"
                          onClick={() => handleRemoveExerciseSlot(slot.slotId)}
                          aria-label={t.exercise.removeAria(
                            slotExercise.namePl
                          )}
                          className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas text-muted transition-colors hover:border-danger hover:text-danger ${FOCUS_RING_CLASS}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {slotExercise.cuesPl[0] ? (
                      <p className="mt-3 rounded-[2px] border-l-2 border-l-brass bg-subtle/70 px-3 py-2 text-xs leading-relaxed text-muted">
                        {t.exercise.cuePrefix} {slotExercise.cuesPl[0]}
                      </p>
                    ) : null}

                    {/* Compact Aligned Numeric Set Grid */}
                    <div className="mt-4 flex flex-col">
                      <div
                        className={`grid items-center gap-2 border-b border-border-subtle pb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted ${gridColsClass}`}
                      >
                        <span>{t.setGrid.set}</span>
                        {setType === "STRENGTH" ? (
                          <>
                            <span>{t.setGrid.weight}</span>
                            <span>{t.setGrid.reps}</span>
                          </>
                        ) : null}
                        {setType === "BODYWEIGHT" ? (
                          <span>{t.setGrid.reps}</span>
                        ) : null}
                        {setType === "TIMED" ? (
                          <span>{t.setGrid.timeSec}</span>
                        ) : null}
                        {setType === "CARDIO" ? (
                          <>
                            <span>{t.setGrid.timeSec}</span>
                            <span>{t.setGrid.distance}</span>
                          </>
                        ) : null}
                        <span className="hidden sm:block">
                          {t.setGrid.previous}
                        </span>
                        <span className="text-right">{t.setGrid.status}</span>
                      </div>

                      {slot.sets.map((setRow, idx) => {
                        const setNum = idx + 1;
                        const prevRow = prevPerf?.sets[idx];
                        const prevCellText = formatPreviousRowCell(
                          prevRow,
                          setType,
                          t.exercise.repsUnit
                        );

                        return (
                          <div
                            key={setRow.id}
                            className={`grid items-center gap-2 py-2.5 transition-colors ${gridColsClass} ${
                              setRow.completed
                                ? "-mx-1.5 rounded-[2px] border-b border-status-ok-border bg-status-ok-bg/60 px-1.5"
                                : "border-b border-hairline"
                            }`}
                          >
                            <span className="font-mono text-sm font-semibold tabular-nums text-muted">
                              #{setNum}
                            </span>

                            {setType === "STRENGTH" ? (
                              <>
                                <div className="relative flex items-center">
                                  <input
                                    id={`${setRow.id}-weight`}
                                    type="text"
                                    inputMode="decimal"
                                    aria-label={t.setGrid.weightAria(
                                      setNum,
                                      slotExercise.namePl
                                    )}
                                    placeholder={t.setGrid.weightPlaceholder}
                                    value={setRow.weightKg}
                                    onChange={(e) =>
                                      handleSetFieldChange(
                                        slot.slotId,
                                        setRow.id,
                                        "weightKg",
                                        e.target.value
                                      )
                                    }
                                    className={`min-h-11 w-full rounded-[2px] border border-border-subtle bg-canvas py-1.5 pr-7 pl-2 text-right font-mono text-base tabular-nums text-ink placeholder:text-muted/70 ${FOCUS_RING_CLASS}`}
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute right-2 font-mono text-[11px] text-muted"
                                  >
                                    kg
                                  </span>
                                </div>

                                <div className="relative flex items-center">
                                  <input
                                    id={`${setRow.id}-reps`}
                                    type="text"
                                    inputMode="numeric"
                                    aria-label={t.setGrid.repsAria(
                                      setNum,
                                      slotExercise.namePl
                                    )}
                                    placeholder={t.setGrid.repsPlaceholder}
                                    value={setRow.reps}
                                    onChange={(e) =>
                                      handleSetFieldChange(
                                        slot.slotId,
                                        setRow.id,
                                        "reps",
                                        e.target.value
                                      )
                                    }
                                    className={`min-h-11 w-full rounded-[2px] border border-border-subtle bg-canvas px-2 py-1.5 text-right font-mono text-base tabular-nums text-ink placeholder:text-muted/70 ${FOCUS_RING_CLASS}`}
                                  />
                                </div>
                              </>
                            ) : null}

                            {setType === "BODYWEIGHT" ? (
                              <div className="relative flex items-center">
                                <input
                                  id={`${setRow.id}-bw-reps`}
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={t.setGrid.repsAria(
                                    setNum,
                                    slotExercise.namePl
                                  )}
                                  placeholder={t.setGrid.bwRepsPlaceholder}
                                  value={setRow.reps}
                                  onChange={(e) =>
                                    handleSetFieldChange(
                                      slot.slotId,
                                      setRow.id,
                                      "reps",
                                      e.target.value
                                    )
                                  }
                                  className={`min-h-11 w-full rounded-[2px] border border-border-subtle bg-canvas px-2.5 py-1.5 text-right font-mono text-base tabular-nums text-ink placeholder:text-muted/70 ${FOCUS_RING_CLASS}`}
                                />
                              </div>
                            ) : null}

                            {setType === "TIMED" ? (
                              <div className="relative flex items-center">
                                <input
                                  id={`${setRow.id}-timed`}
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={t.setGrid.durationAria(
                                    setNum,
                                    slotExercise.namePl
                                  )}
                                  placeholder={t.setGrid.timedPlaceholder}
                                  value={setRow.durationSec}
                                  onChange={(e) =>
                                    handleSetFieldChange(
                                      slot.slotId,
                                      setRow.id,
                                      "durationSec",
                                      e.target.value
                                    )
                                  }
                                  className={`min-h-11 w-full rounded-[2px] border border-border-subtle bg-canvas py-1.5 pr-6 pl-2.5 text-right font-mono text-base tabular-nums text-ink placeholder:text-muted/70 ${FOCUS_RING_CLASS}`}
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute right-2 font-mono text-[11px] text-muted"
                                >
                                  s
                                </span>
                              </div>
                            ) : null}

                            {setType === "CARDIO" ? (
                              <>
                                <div className="relative flex items-center">
                                  <input
                                    id={`${setRow.id}-cardio-sec`}
                                    type="text"
                                    inputMode="numeric"
                                    aria-label={t.setGrid.durationAria(
                                      setNum,
                                      slotExercise.namePl
                                    )}
                                    placeholder="600"
                                    value={setRow.durationSec}
                                    onChange={(e) =>
                                      handleSetFieldChange(
                                        slot.slotId,
                                        setRow.id,
                                        "durationSec",
                                        e.target.value
                                      )
                                    }
                                    className={`min-h-11 w-full rounded-[2px] border border-border-subtle bg-canvas py-1.5 pr-6 pl-2 text-right font-mono text-base tabular-nums text-ink placeholder:text-muted/70 ${FOCUS_RING_CLASS}`}
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute right-2 font-mono text-[11px] text-muted"
                                  >
                                    s
                                  </span>
                                </div>

                                <div className="relative flex items-center">
                                  <input
                                    id={`${setRow.id}-cardio-dist`}
                                    type="text"
                                    inputMode="decimal"
                                    aria-label={t.setGrid.distanceAria(
                                      setNum,
                                      slotExercise.namePl
                                    )}
                                    placeholder="1500"
                                    value={setRow.distanceMeters}
                                    onChange={(e) =>
                                      handleSetFieldChange(
                                        slot.slotId,
                                        setRow.id,
                                        "distanceMeters",
                                        e.target.value
                                      )
                                    }
                                    className={`min-h-11 w-full rounded-[2px] border border-border-subtle bg-canvas py-1.5 pr-6 pl-2 text-right font-mono text-base tabular-nums text-ink placeholder:text-muted/70 ${FOCUS_RING_CLASS}`}
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute right-2 font-mono text-[11px] text-muted"
                                  >
                                    m
                                  </span>
                                </div>
                              </>
                            ) : null}

                            <span className="hidden truncate font-mono text-xs tabular-nums text-muted sm:block">
                              {prevCellText}
                            </span>

                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                aria-pressed={setRow.completed}
                                aria-label={t.setGrid.completeAria(
                                  setNum,
                                  slotExercise.namePl
                                )}
                                onClick={() =>
                                  handleToggleSetCompleted(
                                    slot.slotId,
                                    setRow.id,
                                    slot.defaultRestSec
                                  )
                                }
                                className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-[2px] border px-2.5 font-mono text-xs font-semibold tracking-[0.04em] transition-colors ${
                                  setRow.completed
                                    ? "border-status-ok-border bg-status-ok-bg text-status-ok"
                                    : "border-border-subtle bg-surface text-ink hover:border-status-ok hover:text-status-ok"
                                } ${FOCUS_RING_CLASS}`}
                              >
                                <Check
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  {setRow.completed
                                    ? t.setGrid.completed
                                    : t.setGrid.save}
                                </span>
                              </button>

                              {slot.sets.length > 1 ? (
                                <button
                                  type="button"
                                  aria-label={t.setGrid.removeSetAria(
                                    setNum,
                                    slotExercise.namePl
                                  )}
                                  onClick={() =>
                                    handleRemoveSetRow(slot.slotId, setRow.id)
                                  }
                                  className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[2px] border border-hairline bg-surface text-muted transition-colors hover:border-danger hover:text-danger ${FOCUS_RING_CLASS}`}
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      <ActionButton
                        variant="secondary"
                        onClick={() => handleAddSetRow(slot.slotId)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        {t.exercise.addSet}
                      </ActionButton>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Add Exercise Drawer / Picker */}
            <EditorialSurface variant="slab" padding="md">
              {!showExercisePicker ? (
                <ActionButton
                  variant="brass"
                  onClick={() => setShowExercisePicker(true)}
                  className="w-full border-dashed"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {t.exercise.addExercise}
                </ActionButton>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-ink">
                      {t.exercise.pickerTitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowExercisePicker(false)}
                      aria-label={t.exercise.pickerCloseAria}
                      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas text-ink hover:border-primary ${FOCUS_RING_CLASS}`}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <EditorialInput
                      type="search"
                      aria-label={t.exercise.pickerSearchAria}
                      placeholder={t.exercise.pickerSearchPlaceholder}
                      value={exerciseSearch}
                      onChange={(e) => setExerciseSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                    {filteredPickerExercises.map((ex) => (
                      <li key={ex.id}>
                        <button
                          type="button"
                          onClick={() => handleAddExerciseToDraft(ex)}
                          className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-3.5 py-2 text-left transition-colors hover:border-brass hover:bg-subtle/60 ${FOCUS_RING_CLASS}`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-ink">
                              {ex.namePl}
                            </p>
                            <p className="text-xs text-muted">
                              {getPrimaryMuscleLabel(ex.primaryMuscle, locale)}{" "}
                              • {getEquipmentLabel(ex.equipment, locale)}
                            </p>
                          </div>
                          <EditorialBadge tone="accent">
                            {t.exercise.pickerAddBadge}
                          </EditorialBadge>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </EditorialSurface>

            {/* Notes + Finish Workout */}
            <EditorialSurface variant="slab" padding="md">
              <label
                htmlFor="active-workout-notes"
                className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted"
              >
                {t.draft.notesLabel}
              </label>
              <EditorialTextarea
                id="active-workout-notes"
                rows={2}
                value={draft.notesPl}
                onChange={(e) =>
                  updateDraft((cur) =>
                    cur ? { ...cur, notesPl: e.target.value } : cur
                  )
                }
                placeholder={t.draft.notesPlaceholder}
              />

              <ActionButton
                variant="primary"
                disabled={isSavingSession}
                onClick={handleFinishWorkout}
                className="mt-4 w-full py-3 text-base"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                {isSavingSession ? t.draft.saving : t.draft.finish}
              </ActionButton>
            </EditorialSurface>
          </div>

          {/* Right Column: Signature Mechanic #2 — Świetlik Turrella */}
          <RestTimerBar timer={timer} />
        </div>
      ) : (
        /* WORKOUT PICKER / TEMPLATES / RECENT HISTORY */
        <div className="flex flex-col gap-6">
          <EditorialSurface variant="slab" padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                  {t.startSection.eyebrow}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-ink">
                  {t.startSection.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {t.startSection.description}
                </p>
              </div>
              <ActionButton
                variant="primary"
                onClick={handleStartEmptyWorkout}
              >
                <Dumbbell className="h-4 w-4" aria-hidden="true" />
                {t.startSection.startEmpty}
              </ActionButton>
            </div>
          </EditorialSurface>

          {/* Saved Templates */}
          <section
            aria-labelledby="templates-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="templates-heading"
                className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
              >
                {t.templates.heading}
              </h2>
              <ActionButton variant="secondary" onClick={openNewTemplateEditor}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t.templates.newButton}
              </ActionButton>
            </div>

            {showTemplateEditor ? (
              <EditorialSurface variant="slab" padding="md">
                <form
                  onSubmit={handleSaveTemplate}
                  className="flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <h3 className="font-display text-base font-bold text-ink">
                      {editingTemplateId
                        ? t.templates.editTitle
                        : t.templates.newTitle}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowTemplateEditor(false)}
                      aria-label={t.templates.closeFormAria}
                      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas text-ink hover:border-primary ${FOCUS_RING_CLASS}`}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="tpl-name"
                      className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted"
                    >
                      {t.templates.nameLabel}
                    </label>
                    <EditorialInput
                      id="tpl-name"
                      type="text"
                      required
                      value={tplNamePl}
                      onChange={(e) => setTplNamePl(e.target.value)}
                      placeholder={t.templates.namePlaceholder}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="tpl-desc"
                        className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted"
                      >
                        {t.templates.descriptionLabel}
                      </label>
                      <EditorialInput
                        id="tpl-desc"
                        type="text"
                        value={tplDescriptionPl}
                        onChange={(e) => setTplDescriptionPl(e.target.value)}
                        placeholder={t.templates.descriptionPlaceholder}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="tpl-minutes"
                        className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted"
                      >
                        {t.templates.estimatedMinutesLabel}
                      </label>
                      <EditorialInput
                        id="tpl-minutes"
                        type="text"
                        inputMode="numeric"
                        value={tplEstimatedMinutes}
                        onChange={(e) => setTplEstimatedMinutes(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted">
                      {t.templates.exercisesLabel}
                    </p>
                    {tplItems.map((item, idx) => (
                      <div
                        key={item.key}
                        className="flex flex-wrap items-center gap-2 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-2.5"
                      >
                        <EditorialSelect
                          aria-label={t.templates.exerciseSelectAria(idx)}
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
                          className="min-w-[180px] flex-1 bg-surface"
                        >
                          {localizedExercises.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.namePl}
                            </option>
                          ))}
                        </EditorialSelect>

                        <EditorialSelect
                          aria-label={t.templates.targetSetsAria(idx)}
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
                          className="w-28 bg-surface font-mono tabular-nums"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {t.templates.setsOption(n)}
                            </option>
                          ))}
                        </EditorialSelect>

                        {tplItems.length > 1 ? (
                          <button
                            type="button"
                            aria-label={t.templates.removeItemAria(idx)}
                            onClick={() =>
                              setTplItems((prev) =>
                                prev.filter((row) => row.key !== item.key)
                              )
                            }
                            className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-surface text-muted transition-colors hover:border-danger hover:text-danger ${FOCUS_RING_CLASS}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    ))}

                    <ActionButton
                      variant="secondary"
                      onClick={() =>
                        setTplItems((prev) => [
                          ...prev,
                          {
                            key: makeClientId("tpl-item"),
                            exerciseId: localizedExercises[0]?.id ?? "",
                            targetSets: 3,
                            defaultRestSec: 90,
                          },
                        ])
                      }
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {t.templates.addItem}
                    </ActionButton>
                  </div>

                  <ActionButton
                    type="submit"
                    variant="primary"
                    disabled={isSavingTemplate}
                  >
                    {isSavingTemplate ? t.templates.saving : t.templates.save}
                  </ActionButton>
                </form>
              </EditorialSurface>
            ) : null}

            {sortedTemplates.length === 0 ? (
              <EditorialSurface variant="muted" padding="md">
                <p className="text-sm text-muted">{t.templates.empty}</p>
              </EditorialSurface>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sortedTemplates.map((tpl) => {
                  const isHighlighted = requestedTemplateId === tpl.id;
                  return (
                    <article
                      key={tpl.id}
                      className={`flex flex-col justify-between gap-4 rounded-[var(--ui-radius-sm)] border bg-surface p-5 shadow-[var(--ui-shadow-sm)] ${
                        isHighlighted
                          ? "border-primary border-t-2 border-t-primary ring-1 ring-primary/25"
                          : "border-hairline border-t-2 border-t-brass"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-ink">
                                {tpl.namePl}
                              </h3>
                              <EditorialBadge
                                tone="neutral"
                                className="tabular-nums"
                              >
                                ~{tpl.estimatedMinutes} min
                              </EditorialBadge>
                            </div>
                            {tpl.descriptionPl ? (
                              <p className="mt-1 text-sm text-muted">
                                {tpl.descriptionPl}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditTemplateEditor(tpl)}
                              aria-label={t.templates.editAria(tpl.namePl)}
                              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas text-ink transition-colors hover:border-primary ${FOCUS_RING_CLASS}`}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingTemplateId === tpl.id}
                              onClick={() => handleDeleteTemplate(tpl.id)}
                              aria-label={t.templates.deleteAria(tpl.namePl)}
                              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas text-muted transition-colors hover:border-danger hover:text-danger disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {tpl.items.map((item) => {
                            const localizedItemExercise = localizeExercise(
                              item.exercise,
                              locale
                            );
                            return (
                              <li
                                key={item.id}
                                className="rounded-[2px] border border-hairline bg-canvas px-2.5 py-1 font-mono text-xs text-ink"
                              >
                                {localizedItemExercise.namePl}{" "}
                                <span className="tabular-nums text-muted">
                                  ({item.targetSets}×)
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <ActionButton
                        variant="primary"
                        onClick={() => handleStartTemplate(tpl)}
                        aria-label={t.templates.startAria(tpl.namePl)}
                        className="w-full"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        {t.templates.startButton}
                      </ActionButton>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Sessions */}
          <section
            aria-labelledby="recent-sessions-heading"
            className="flex flex-col gap-4"
          >
            <SectionHeading
              eyebrow={t.history.eyebrow}
              title={t.history.title}
              className="mb-0"
            />
            {/* Hidden anchor ID for aria-labelledby compatibility */}
            <span id="recent-sessions-heading" className="sr-only">
              {t.history.title}
            </span>

            {sessions.length === 0 ? (
              <EditorialSurface variant="muted" padding="md">
                <p className="text-sm text-muted">{t.history.empty}</p>
              </EditorialSurface>
            ) : (
              <div className="flex flex-col gap-3">
                {sessions.map((sess) => {
                  const uniqueExerciseMap = new Map<string, string>();
                  for (const s of sess.sets) {
                    if (!uniqueExerciseMap.has(s.exerciseId)) {
                      const localized = exerciseById.get(s.exerciseId);
                      uniqueExerciseMap.set(
                        s.exerciseId,
                        localized?.namePl ?? s.exerciseNamePl
                      );
                    }
                  }
                  const uniqueExercises = Array.from(
                    uniqueExerciseMap.values()
                  );
                  return (
                    <article
                      key={sess.id}
                      className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-surface p-4 shadow-[var(--ui-shadow-sm)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-ink">
                              {sess.titlePl}
                            </h3>
                            <EditorialBadge
                              tone={
                                sess.sessionType === "RESCUE"
                                  ? "warm"
                                  : "accent"
                              }
                            >
                              {sess.sessionType === "RESCUE"
                                ? t.history.rescueBadge
                                : t.history.standardBadge}
                            </EditorialBadge>
                          </div>
                          <p className="mt-1 font-mono text-xs tabular-nums text-muted">
                            {sess.localDate} •{" "}
                            {formatDurationMinutes(sess.durationSec)} •{" "}
                            {t.history.setsCount(sess.sets.length)}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={deletingSessionId === sess.id}
                          onClick={() => handleDeleteSession(sess.id)}
                          aria-label={t.history.deleteAria(sess.titlePl)}
                          className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas text-muted transition-colors hover:border-danger hover:text-danger disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      {uniqueExercises.length > 0 ? (
                        <p className="mt-2 text-xs text-muted">
                          {uniqueExercises.join(" • ")}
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

      {/* Cinema Lightbox Modal for Exercise Flow Videos */}
      <SheetDialog
        open={lightbox !== null}
        onClose={() => setLightbox(null)}
        title={activeLightboxExercise?.namePl ?? t.lightbox.fallbackTitle}
        subtitle={
          activeLightboxExercise
            ? `${getEquipmentLabel(activeLightboxExercise.equipment, locale)} • ${getPrimaryMuscleLabel(activeLightboxExercise.primaryMuscle, locale)}`
            : undefined
        }
        className="max-w-2xl"
      >
        {lightbox && activeLightboxExercise ? (
          <div className="flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-[2px] border border-brass/70 bg-basalt">
              <video
                ref={lightboxVideoRef}
                src={lightbox.media.videoSrc}
                poster={lightbox.media.posterSrc}
                loop
                muted
                playsInline
                preload="metadata"
                onPlay={() => setIsLightboxPlaying(true)}
                onPause={() => setIsLightboxPlaying(false)}
                aria-label={activeLightboxAlt}
                className="aspect-video w-full object-cover"
              />
              <button
                type="button"
                onClick={handleToggleLightboxVideo}
                aria-label={
                  isLightboxPlaying
                    ? t.lightbox.pauseAria
                    : t.lightbox.playAria
                }
                className={`absolute right-3 bottom-3 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-monolith-brass/80 bg-basalt/85 text-monolith-fg transition-colors hover:bg-basalt ${FOCUS_RING_CLASS}`}
              >
                {isLightboxPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {activeLightboxExercise.cuesPl.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-terracotta">
                  {t.lightbox.cuesHeading}
                </p>
                <ul className="flex flex-col gap-1.5 text-sm leading-relaxed text-muted">
                  {activeLightboxExercise.cuesPl.map((cue, idx) => (
                    <li
                      key={`${activeLightboxExercise.id}-cue-${idx}`}
                      className="border-l-2 border-l-brass pl-3"
                    >
                      {cue}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </SheetDialog>

      <QuickSwapSheet
        exerciseId={swapTarget?.exerciseId ?? ""}
        open={swapTarget !== null}
        onClose={() => setSwapTarget(null)}
        onSelect={handleQuickSwapSelect}
      />
    </div>
  );
}
