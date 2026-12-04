"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { RescueRoutineDto, RescueStepDto } from "@/features/rescue/contracts";
import { playCalmTimerChime } from "@/features/workouts/hooks/useWallClockTimer";

export type RescuePlayerStatus = "idle" | "running" | "paused" | "completed";

export type RescuePlayerSnapshot = {
  status: RescuePlayerStatus;
  routine: RescueRoutineDto | null;
  stepIndex: number;
  currentStep: RescueStepDto | null;
  totalSteps: number;
  remainingSec: number;
  stepDurationSec: number;
  stepTargetEndAtMs: number | null;
  startedAtMs: number | null;
  wakeLockActive: boolean;
};

type PersistedRescuePlayerRecord = {
  routineId: string;
  status: Exclude<RescuePlayerStatus, "idle">;
  stepIndex: number;
  stepTargetEndAtMs: number | null;
  pausedRemainingSec: number | null;
  startedAtMs: number;
};

export type UseRescueIntervalPlayerResult = RescuePlayerSnapshot & {
  stepProgressRatio: number;
  overallProgressRatio: number;
  getElapsedSec: () => number;
  startRoutine: (routine: RescueRoutineDto) => void;
  pause: () => void;
  resume: () => void;
  nextStep: () => void;
  prevStep: () => void;
  clear: () => void;
  reconcileNow: () => void;
};

type WakeLockSentinelLike = {
  released?: boolean;
  release: () => Promise<void>;
};

const DEFAULT_STORAGE_KEY = "forfit.rescuePlayer";

const SERVER_SNAPSHOT: RescuePlayerSnapshot = {
  status: "idle",
  routine: null,
  stepIndex: 0,
  currentStep: null,
  totalSteps: 0,
  remainingSec: 0,
  stepDurationSec: 0,
  stepTargetEndAtMs: null,
  startedAtMs: null,
  wakeLockActive: false,
};

function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function safeRemoveItem(key: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function buildIdleSnapshot(): RescuePlayerSnapshot {
  return SERVER_SNAPSHOT;
}

function reconcileRunningStep(
  routine: RescueRoutineDto,
  initialStepIndex: number,
  initialTargetEndAtMs: number,
  nowMs: number
): {
  status: "running" | "completed";
  stepIndex: number;
  stepTargetEndAtMs: number | null;
  remainingSec: number;
  didAdvanceStep: boolean;
} {
  let stepIndex = Math.min(
    Math.max(0, initialStepIndex),
    routine.steps.length - 1
  );
  let targetEndAtMs = initialTargetEndAtMs;
  let didAdvanceStep = false;

  while (nowMs >= targetEndAtMs) {
    didAdvanceStep = true;
    if (stepIndex + 1 >= routine.steps.length) {
      return {
        status: "completed",
        stepIndex: routine.steps.length - 1,
        stepTargetEndAtMs: null,
        remainingSec: 0,
        didAdvanceStep: true,
      };
    }
    stepIndex += 1;
    const nextStep = routine.steps[stepIndex];
    const nextDurationMs = Math.max(1, nextStep?.durationSec ?? 60) * 1000;
    targetEndAtMs += nextDurationMs;
  }

  const remainingSec = Math.max(1, Math.ceil((targetEndAtMs - nowMs) / 1000));
  return {
    status: "running",
    stepIndex,
    stepTargetEndAtMs: targetEndAtMs,
    remainingSec,
    didAdvanceStep,
  };
}

function parsePersistedRecord(
  raw: string | null,
  routines: RescueRoutineDto[],
  nowMs: number
): { snapshot: RescuePlayerSnapshot; recordToSave?: PersistedRescuePlayerRecord } {
  if (!raw) {
    return { snapshot: buildIdleSnapshot() };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedRescuePlayerRecord>;
    if (!parsed.routineId) {
      return { snapshot: buildIdleSnapshot() };
    }
    const routine = routines.find((r) => r.id === parsed.routineId);
    if (!routine || routine.steps.length === 0) {
      return { snapshot: buildIdleSnapshot() };
    }

    const safeStepIndex =
      typeof parsed.stepIndex === "number" && Number.isFinite(parsed.stepIndex)
        ? Math.min(Math.max(0, Math.trunc(parsed.stepIndex)), routine.steps.length - 1)
        : 0;
    const startedAtMs =
      typeof parsed.startedAtMs === "number" && Number.isFinite(parsed.startedAtMs)
        ? parsed.startedAtMs
        : nowMs;

    if (
      parsed.status === "running" &&
      typeof parsed.stepTargetEndAtMs === "number" &&
      Number.isFinite(parsed.stepTargetEndAtMs)
    ) {
      const reconciled = reconcileRunningStep(
        routine,
        safeStepIndex,
        parsed.stepTargetEndAtMs,
        nowMs
      );
      const step = routine.steps[reconciled.stepIndex] ?? null;
      const snapshot: RescuePlayerSnapshot = {
        status: reconciled.status,
        routine,
        stepIndex: reconciled.stepIndex,
        currentStep: step,
        totalSteps: routine.steps.length,
        remainingSec: reconciled.remainingSec,
        stepDurationSec: step?.durationSec ?? 0,
        stepTargetEndAtMs: reconciled.stepTargetEndAtMs,
        startedAtMs,
        wakeLockActive: false,
      };
      return {
        snapshot,
        recordToSave: reconciled.didAdvanceStep
          ? {
              routineId: routine.id,
              status: reconciled.status,
              stepIndex: reconciled.stepIndex,
              stepTargetEndAtMs: reconciled.stepTargetEndAtMs,
              pausedRemainingSec: reconciled.status === "completed" ? 0 : null,
              startedAtMs,
            }
          : undefined,
      };
    }

    if (
      parsed.status === "paused" &&
      typeof parsed.pausedRemainingSec === "number" &&
      Number.isFinite(parsed.pausedRemainingSec)
    ) {
      const step = routine.steps[safeStepIndex] ?? null;
      return {
        snapshot: {
          status: "paused",
          routine,
          stepIndex: safeStepIndex,
          currentStep: step,
          totalSteps: routine.steps.length,
          remainingSec: Math.max(1, Math.round(parsed.pausedRemainingSec)),
          stepDurationSec: step?.durationSec ?? 0,
          stepTargetEndAtMs: null,
          startedAtMs,
          wakeLockActive: false,
        },
      };
    }

    if (parsed.status === "completed") {
      const lastIndex = routine.steps.length - 1;
      const step = routine.steps[lastIndex] ?? null;
      return {
        snapshot: {
          status: "completed",
          routine,
          stepIndex: lastIndex,
          currentStep: step,
          totalSteps: routine.steps.length,
          remainingSec: 0,
          stepDurationSec: step?.durationSec ?? 0,
          stepTargetEndAtMs: null,
          startedAtMs,
          wakeLockActive: false,
        },
      };
    }

    return { snapshot: buildIdleSnapshot() };
  } catch {
    return { snapshot: buildIdleSnapshot() };
  }
}

class RescueIntervalPlayerStore {
  readonly storageKey: string;
  private routines: RescueRoutineDto[];
  private snapshot: RescuePlayerSnapshot;
  private lastRaw: string | null;
  private listeners = new Set<() => void>();
  private intervalId: number | null = null;
  private wakeLockSentinel: WakeLockSentinelLike | null = null;
  private domAttached = false;

  constructor(storageKey: string, routines: RescueRoutineDto[]) {
    this.storageKey = storageKey;
    this.routines = routines;
    this.lastRaw = safeGetItem(storageKey);
    const hydrated = parsePersistedRecord(this.lastRaw, routines, Date.now());
    this.snapshot = hydrated.snapshot;
    if (hydrated.recordToSave) {
      this.persist(hydrated.recordToSave);
    }
  }

  setRoutines(routines: RescueRoutineDto[]): void {
    this.routines = routines;
    if (this.snapshot.status === "idle") {
      const raw = safeGetItem(this.storageKey);
      if (raw) {
        const hydrated = parsePersistedRecord(raw, routines, Date.now());
        if (hydrated.snapshot.status !== "idle") {
          this.lastRaw = raw;
          this.snapshot = hydrated.snapshot;
          if (hydrated.recordToSave) {
            this.persist(hydrated.recordToSave);
          }
          if (this.snapshot.status === "running") {
            this.ensureInterval();
            void this.acquireWakeLock();
          }
          this.emit();
        }
      }
    }
  }

  getSnapshot = (): RescuePlayerSnapshot => {
    return this.snapshot;
  };

  subscribe = (listener: () => void): (() => void) => {
    const isFirst = this.listeners.size === 0;
    this.listeners.add(listener);

    if (isFirst) {
      const currentRaw = safeGetItem(this.storageKey);
      if (currentRaw !== this.lastRaw) {
        this.lastRaw = currentRaw;
        const hydrated = parsePersistedRecord(
          currentRaw,
          this.routines,
          Date.now()
        );
        this.snapshot = hydrated.snapshot;
        if (hydrated.recordToSave) {
          this.persist(hydrated.recordToSave);
        }
      }
      this.attachDomListeners();
      if (this.snapshot.status === "running") {
        this.ensureInterval();
        void this.acquireWakeLock();
      }
    }

    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.teardown();
        playerStores.delete(this.storageKey);
      }
    };
  };

  startRoutine = (routine: RescueRoutineDto): void => {
    if (routine.steps.length === 0) {
      return;
    }
    const firstStep = routine.steps[0]!;
    const nowMs = Date.now();
    const stepDurationSec = Math.max(1, firstStep.durationSec);
    const stepTargetEndAtMs = nowMs + stepDurationSec * 1000;

    this.snapshot = {
      status: "running",
      routine,
      stepIndex: 0,
      currentStep: firstStep,
      totalSteps: routine.steps.length,
      remainingSec: stepDurationSec,
      stepDurationSec,
      stepTargetEndAtMs,
      startedAtMs: nowMs,
      wakeLockActive: this.snapshot.wakeLockActive,
    };

    this.persist({
      routineId: routine.id,
      status: "running",
      stepIndex: 0,
      stepTargetEndAtMs,
      pausedRemainingSec: null,
      startedAtMs: nowMs,
    });
    this.ensureInterval();
    void this.acquireWakeLock();
    this.emit();
  };

  pause = (): void => {
    const routine = this.snapshot.routine;
    if (this.snapshot.status !== "running" || !routine) {
      return;
    }
    const remaining =
      this.snapshot.stepTargetEndAtMs !== null
        ? Math.max(
            1,
            Math.ceil((this.snapshot.stepTargetEndAtMs - Date.now()) / 1000)
          )
        : this.snapshot.remainingSec;

    this.stopInterval();
    void this.releaseWakeLock();

    const startedAtMs = this.snapshot.startedAtMs ?? Date.now();
    this.snapshot = {
      ...this.snapshot,
      status: "paused",
      remainingSec: remaining,
      stepTargetEndAtMs: null,
      wakeLockActive: false,
    };

    this.persist({
      routineId: routine.id,
      status: "paused",
      stepIndex: this.snapshot.stepIndex,
      stepTargetEndAtMs: null,
      pausedRemainingSec: remaining,
      startedAtMs,
    });
    this.emit();
  };

  resume = (): void => {
    const routine = this.snapshot.routine;
    if (this.snapshot.status !== "paused" || !routine) {
      return;
    }
    const remaining = Math.max(1, this.snapshot.remainingSec);
    const nowMs = Date.now();
    const stepTargetEndAtMs = nowMs + remaining * 1000;
    const startedAtMs = this.snapshot.startedAtMs ?? nowMs;

    this.snapshot = {
      ...this.snapshot,
      status: "running",
      remainingSec: remaining,
      stepTargetEndAtMs,
      wakeLockActive: this.snapshot.wakeLockActive,
    };

    this.persist({
      routineId: routine.id,
      status: "running",
      stepIndex: this.snapshot.stepIndex,
      stepTargetEndAtMs,
      pausedRemainingSec: null,
      startedAtMs,
    });
    this.ensureInterval();
    void this.acquireWakeLock();
    this.emit();
  };

  nextStep = (): void => {
    const routine = this.snapshot.routine;
    if (!routine || this.snapshot.status === "idle") {
      return;
    }

    const startedAtMs = this.snapshot.startedAtMs ?? Date.now();
    if (this.snapshot.stepIndex + 1 >= routine.steps.length) {
      this.stopInterval();
      void this.releaseWakeLock();
      this.snapshot = {
        ...this.snapshot,
        status: "completed",
        remainingSec: 0,
        stepTargetEndAtMs: null,
        wakeLockActive: false,
      };
      this.persist({
        routineId: routine.id,
        status: "completed",
        stepIndex: this.snapshot.stepIndex,
        stepTargetEndAtMs: null,
        pausedRemainingSec: 0,
        startedAtMs,
      });
      this.emit();
      return;
    }

    const nextIdx = this.snapshot.stepIndex + 1;
    const nextStep = routine.steps[nextIdx]!;
    const durationSec = Math.max(1, nextStep.durationSec);

    if (this.snapshot.status === "paused") {
      this.snapshot = {
        ...this.snapshot,
        stepIndex: nextIdx,
        currentStep: nextStep,
        remainingSec: durationSec,
        stepDurationSec: durationSec,
        stepTargetEndAtMs: null,
      };
      this.persist({
        routineId: routine.id,
        status: "paused",
        stepIndex: nextIdx,
        stepTargetEndAtMs: null,
        pausedRemainingSec: durationSec,
        startedAtMs,
      });
      this.emit();
      return;
    }

    const stepTargetEndAtMs = Date.now() + durationSec * 1000;
    this.snapshot = {
      ...this.snapshot,
      status: "running",
      stepIndex: nextIdx,
      currentStep: nextStep,
      remainingSec: durationSec,
      stepDurationSec: durationSec,
      stepTargetEndAtMs,
    };
    this.persist({
      routineId: routine.id,
      status: "running",
      stepIndex: nextIdx,
      stepTargetEndAtMs,
      pausedRemainingSec: null,
      startedAtMs,
    });
    this.ensureInterval();
    void this.acquireWakeLock();
    this.emit();
  };

  prevStep = (): void => {
    const routine = this.snapshot.routine;
    if (!routine || this.snapshot.status === "idle" || this.snapshot.stepIndex <= 0) {
      return;
    }

    const startedAtMs = this.snapshot.startedAtMs ?? Date.now();
    const prevIdx = this.snapshot.stepIndex - 1;
    const prevStep = routine.steps[prevIdx]!;
    const durationSec = Math.max(1, prevStep.durationSec);

    if (this.snapshot.status === "paused") {
      this.snapshot = {
        ...this.snapshot,
        stepIndex: prevIdx,
        currentStep: prevStep,
        remainingSec: durationSec,
        stepDurationSec: durationSec,
        stepTargetEndAtMs: null,
      };
      this.persist({
        routineId: routine.id,
        status: "paused",
        stepIndex: prevIdx,
        stepTargetEndAtMs: null,
        pausedRemainingSec: durationSec,
        startedAtMs,
      });
      this.emit();
      return;
    }

    const stepTargetEndAtMs = Date.now() + durationSec * 1000;
    this.snapshot = {
      ...this.snapshot,
      status: "running",
      stepIndex: prevIdx,
      currentStep: prevStep,
      remainingSec: durationSec,
      stepDurationSec: durationSec,
      stepTargetEndAtMs,
    };
    this.persist({
      routineId: routine.id,
      status: "running",
      stepIndex: prevIdx,
      stepTargetEndAtMs,
      pausedRemainingSec: null,
      startedAtMs,
    });
    this.ensureInterval();
    void this.acquireWakeLock();
    this.emit();
  };

  clear = (): void => {
    this.stopInterval();
    void this.releaseWakeLock();
    this.lastRaw = null;
    safeRemoveItem(this.storageKey);
    this.snapshot = buildIdleSnapshot();
    this.emit();
  };

  reconcile = (): void => {
    if (
      this.snapshot.status !== "running" ||
      !this.snapshot.routine ||
      this.snapshot.stepTargetEndAtMs === null
    ) {
      return;
    }

    const routine = this.snapshot.routine;
    const nowMs = Date.now();
    const reconciled = reconcileRunningStep(
      routine,
      this.snapshot.stepIndex,
      this.snapshot.stepTargetEndAtMs,
      nowMs
    );

    if (reconciled.status === "completed") {
      this.stopInterval();
      void this.releaseWakeLock();

      const lastStep = routine.steps[reconciled.stepIndex] ?? null;
      const startedAtMs = this.snapshot.startedAtMs ?? nowMs;
      this.snapshot = {
        ...this.snapshot,
        status: "completed",
        stepIndex: reconciled.stepIndex,
        currentStep: lastStep,
        remainingSec: 0,
        stepDurationSec: lastStep?.durationSec ?? 0,
        stepTargetEndAtMs: null,
        wakeLockActive: false,
      };
      this.persist({
        routineId: routine.id,
        status: "completed",
        stepIndex: reconciled.stepIndex,
        stepTargetEndAtMs: null,
        pausedRemainingSec: 0,
        startedAtMs,
      });
      this.emit();
      playCalmTimerChime();
      return;
    }

    if (reconciled.didAdvanceStep) {
      const nextStep = routine.steps[reconciled.stepIndex] ?? null;
      const startedAtMs = this.snapshot.startedAtMs ?? nowMs;
      this.snapshot = {
        ...this.snapshot,
        status: "running",
        stepIndex: reconciled.stepIndex,
        currentStep: nextStep,
        remainingSec: reconciled.remainingSec,
        stepDurationSec: nextStep?.durationSec ?? 0,
        stepTargetEndAtMs: reconciled.stepTargetEndAtMs,
      };
      this.persist({
        routineId: routine.id,
        status: "running",
        stepIndex: reconciled.stepIndex,
        stepTargetEndAtMs: reconciled.stepTargetEndAtMs,
        pausedRemainingSec: null,
        startedAtMs,
      });
      this.emit();
      playCalmTimerChime();
      return;
    }

    if (reconciled.remainingSec !== this.snapshot.remainingSec) {
      this.snapshot = {
        ...this.snapshot,
        remainingSec: reconciled.remainingSec,
      };
      this.emit();
    }
  };

  private persist(record: PersistedRescuePlayerRecord): void {
    const serialized = JSON.stringify(record);
    this.lastRaw = serialized;
    safeSetItem(this.storageKey, serialized);
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private handleVisibilityChange = (): void => {
    if (typeof document === "undefined") {
      return;
    }
    if (document.visibilityState === "visible" || !document.hidden) {
      this.reconcile();
      if (this.snapshot.status === "running") {
        void this.acquireWakeLock();
      }
    }
  };

  private handleWindowFocus = (): void => {
    this.reconcile();
  };

  private handleIntervalTick = (): void => {
    if (
      typeof document !== "undefined" &&
      (document.hidden || document.visibilityState === "hidden")
    ) {
      return;
    }
    this.reconcile();
  };

  private ensureInterval(): void {
    if (typeof window === "undefined" || this.intervalId !== null) {
      return;
    }
    this.intervalId = window.setInterval(this.handleIntervalTick, 250);
  }

  private stopInterval(): void {
    if (typeof window !== "undefined" && this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private attachDomListeners(): void {
    if (typeof window === "undefined" || this.domAttached) {
      return;
    }
    this.domAttached = true;
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    window.addEventListener("focus", this.handleWindowFocus);
    window.addEventListener("pageshow", this.handleWindowFocus);
  }

  private detachDomListeners(): void {
    if (typeof window === "undefined" || !this.domAttached) {
      return;
    }
    this.domAttached = false;
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    window.removeEventListener("focus", this.handleWindowFocus);
    window.removeEventListener("pageshow", this.handleWindowFocus);
  }

  private async acquireWakeLock(): Promise<void> {
    if (typeof navigator === "undefined") {
      return;
    }
    const navWithWakeLock = navigator as unknown as {
      wakeLock?: {
        request?: (type: "screen") => Promise<WakeLockSentinelLike>;
      };
    };
    const requestFn = navWithWakeLock.wakeLock?.request;
    if (typeof requestFn !== "function") {
      return;
    }
    if (this.wakeLockSentinel && !this.wakeLockSentinel.released) {
      return;
    }

    try {
      const sentinel = await requestFn.call(navWithWakeLock.wakeLock, "screen");
      if (this.listeners.size === 0 || this.snapshot.status !== "running") {
        await sentinel.release().catch(() => {});
        return;
      }
      this.wakeLockSentinel = sentinel;
      this.snapshot = { ...this.snapshot, wakeLockActive: true };
      this.emit();
    } catch {
      // Progressive enhancement: ignore unsupported or blocked wakeLock
    }
  }

  private async releaseWakeLock(): Promise<void> {
    const sentinel = this.wakeLockSentinel;
    this.wakeLockSentinel = null;
    if (!sentinel) {
      return;
    }
    try {
      await sentinel.release();
    } catch {
      // Ignore release errors
    }
  }

  private teardown(): void {
    this.stopInterval();
    this.detachDomListeners();
    void this.releaseWakeLock();
  }
}

const playerStores = new Map<string, RescueIntervalPlayerStore>();

function getOrCreateRescuePlayerStore(
  storageKey: string
): RescueIntervalPlayerStore {
  let store = playerStores.get(storageKey);
  if (!store) {
    store = new RescueIntervalPlayerStore(storageKey, []);
    playerStores.set(storageKey, store);
  }
  return store;
}

/**
 * Guided interval player anchored to wall-clock timestamps in localStorage,
 * reconciling across iPhone screen locks (`visibilitychange` / `focus`),
 * with Screen Wake Lock and calm Web Audio step chimes.
 */
export function useRescueIntervalPlayer(
  routines: RescueRoutineDto[],
  storageKey: string = DEFAULT_STORAGE_KEY
): UseRescueIntervalPlayerResult {
  const subscribe = useCallback(
    (listener: () => void) =>
      getOrCreateRescuePlayerStore(storageKey).subscribe(listener),
    [storageKey]
  );

  const getSnapshot = useCallback(
    () => getOrCreateRescuePlayerStore(storageKey).getSnapshot(),
    [storageKey]
  );

  const getServerSnapshot = useCallback(() => SERVER_SNAPSHOT, []);

  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    getOrCreateRescuePlayerStore(storageKey).setRoutines(routines);
  }, [storageKey, routines]);

  const startRoutine = useCallback(
    (routine: RescueRoutineDto) => {
      getOrCreateRescuePlayerStore(storageKey).startRoutine(routine);
    },
    [storageKey]
  );

  const pause = useCallback(() => {
    getOrCreateRescuePlayerStore(storageKey).pause();
  }, [storageKey]);

  const resume = useCallback(() => {
    getOrCreateRescuePlayerStore(storageKey).resume();
  }, [storageKey]);

  const nextStep = useCallback(() => {
    getOrCreateRescuePlayerStore(storageKey).nextStep();
  }, [storageKey]);

  const prevStep = useCallback(() => {
    getOrCreateRescuePlayerStore(storageKey).prevStep();
  }, [storageKey]);

  const clear = useCallback(() => {
    getOrCreateRescuePlayerStore(storageKey).clear();
  }, [storageKey]);

  const reconcileNow = useCallback(() => {
    getOrCreateRescuePlayerStore(storageKey).reconcile();
  }, [storageKey]);

  const getElapsedSec = useCallback(() => {
    if (!snapshot.startedAtMs) {
      return snapshot.routine ? snapshot.routine.durationMinutes * 60 : 60;
    }
    return Math.max(1, Math.round((Date.now() - snapshot.startedAtMs) / 1000));
  }, [snapshot.startedAtMs, snapshot.routine]);

  const stepProgressRatio =
    snapshot.stepDurationSec > 0
      ? Math.min(1, Math.max(0, 1 - snapshot.remainingSec / snapshot.stepDurationSec))
      : 0;

  const overallProgressRatio =
    snapshot.totalSteps > 0
      ? Math.min(
          1,
          Math.max(
            0,
            (snapshot.stepIndex + (snapshot.status === "completed" ? 1 : stepProgressRatio)) /
              snapshot.totalSteps
          )
        )
      : 0;

  return {
    ...snapshot,
    stepProgressRatio,
    overallProgressRatio,
    getElapsedSec,
    startRoutine,
    pause,
    resume,
    nextStep,
    prevStep,
    clear,
    reconcileNow,
  };
}
