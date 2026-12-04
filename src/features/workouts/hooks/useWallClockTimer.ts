"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

export type TimerStatus = "idle" | "running" | "paused" | "completed";

export type WallClockTimerSnapshot = {
  status: TimerStatus;
  durationSec: number;
  remainingSec: number;
  targetEndAtMs: number | null;
  wakeLockActive: boolean;
};

type PersistedTimerRecord = {
  status: TimerStatus;
  durationSec: number;
  targetEndAtMs: number | null;
  pausedRemainingSec: number | null;
};

export type UseWallClockTimerOptions = {
  defaultDurationSec?: number;
  onComplete?: () => void;
};

export type UseWallClockTimerResult = WallClockTimerSnapshot & {
  progressRatio: number;
  start: (seconds?: number) => void;
  pause: () => void;
  resume: () => void;
  adjustSeconds: (deltaSec: number) => void;
  reset: (seconds?: number) => void;
  reconcileNow: () => void;
};

type WakeLockSentinelLike = {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

const DEFAULT_STORAGE_KEY = "forfit.restTimer";
const DEFAULT_DURATION_SEC = 90;

const serverSnapshotCache = new Map<number, WallClockTimerSnapshot>();

function getServerSnapshotForDuration(
  durationSec: number
): WallClockTimerSnapshot {
  let cached = serverSnapshotCache.get(durationSec);
  if (!cached) {
    cached = {
      status: "idle",
      durationSec,
      remainingSec: durationSec,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
    serverSnapshotCache.set(durationSec, cached);
  }
  return cached;
}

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
    // Ignore quota/private-mode storage errors
  }
}

/**
 * Plays a calm two-tone Web Audio chime when the rest/interval timer reaches 0.
 * Fails silently when AudioContext is unavailable or blocked by autoplay policies.
 */
export function playCalmTimerChime(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtor = win.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtor) {
      return;
    }

    const ctx = new AudioCtor();
    const now = ctx.currentTime ?? 0;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, now);
    osc.frequency.setValueAtTime(660, now + 0.16);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.46);

    window.setTimeout(() => {
      try {
        void ctx.close();
      } catch {
        // Ignore close error
      }
    }, 600);
  } catch {
    // Graceful fallback when audio is blocked or unsupported
  }
}

function parsePersistedTimer(
  raw: string | null,
  fallbackDurationSec: number
): WallClockTimerSnapshot {
  if (!raw) {
    return {
      status: "idle",
      durationSec: fallbackDurationSec,
      remainingSec: fallbackDurationSec,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedTimerRecord>;
    const durationSec =
      typeof parsed.durationSec === "number" &&
      Number.isFinite(parsed.durationSec) &&
      parsed.durationSec >= 1
        ? Math.round(parsed.durationSec)
        : fallbackDurationSec;

    if (
      parsed.status === "running" &&
      typeof parsed.targetEndAtMs === "number" &&
      Number.isFinite(parsed.targetEndAtMs)
    ) {
      const remaining = Math.max(
        0,
        Math.ceil((parsed.targetEndAtMs - Date.now()) / 1000)
      );
      if (remaining <= 0) {
        return {
          status: "completed",
          durationSec,
          remainingSec: 0,
          targetEndAtMs: null,
          wakeLockActive: false,
        };
      }
      return {
        status: "running",
        durationSec,
        remainingSec: remaining,
        targetEndAtMs: parsed.targetEndAtMs,
        wakeLockActive: false,
      };
    }

    if (
      parsed.status === "paused" &&
      typeof parsed.pausedRemainingSec === "number" &&
      Number.isFinite(parsed.pausedRemainingSec)
    ) {
      return {
        status: "paused",
        durationSec,
        remainingSec: Math.max(1, Math.round(parsed.pausedRemainingSec)),
        targetEndAtMs: null,
        wakeLockActive: false,
      };
    }

    if (parsed.status === "completed") {
      return {
        status: "completed",
        durationSec,
        remainingSec: 0,
        targetEndAtMs: null,
        wakeLockActive: false,
      };
    }

    return {
      status: "idle",
      durationSec,
      remainingSec: durationSec,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
  } catch {
    return {
      status: "idle",
      durationSec: fallbackDurationSec,
      remainingSec: fallbackDurationSec,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
  }
}

class WallClockTimerStore {
  readonly storageKey: string;
  private defaultDurationSec: number;
  private snapshot: WallClockTimerSnapshot;
  private lastRaw: string | null;
  private listeners = new Set<() => void>();
  private completeListeners = new Set<() => void>();
  private intervalId: number | null = null;
  private wakeLockSentinel: WakeLockSentinelLike | null = null;
  private lastChimedEndAtMs: number | null = null;
  private domAttached = false;

  constructor(storageKey: string, defaultDurationSec: number) {
    this.storageKey = storageKey;
    this.defaultDurationSec = defaultDurationSec;
    this.lastRaw = safeGetItem(storageKey);
    this.snapshot = parsePersistedTimer(this.lastRaw, defaultDurationSec);
  }

  getSnapshot = (): WallClockTimerSnapshot => {
    return this.snapshot;
  };

  subscribe = (listener: () => void): (() => void) => {
    const isFirst = this.listeners.size === 0;
    this.listeners.add(listener);

    if (isFirst) {
      const currentRaw = safeGetItem(this.storageKey);
      if (currentRaw !== this.lastRaw) {
        this.lastRaw = currentRaw;
        this.snapshot = parsePersistedTimer(currentRaw, this.defaultDurationSec);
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
        timerStores.delete(this.storageKey);
      }
    };
  };

  addCompleteListener(cb: () => void): () => void {
    this.completeListeners.add(cb);
    return () => {
      this.completeListeners.delete(cb);
    };
  }

  start = (seconds?: number): void => {
    const duration = Math.max(
      1,
      Math.round(seconds ?? this.snapshot.durationSec ?? this.defaultDurationSec)
    );
    const targetEndAtMs = Date.now() + duration * 1000;
    this.lastChimedEndAtMs = null;

    this.snapshot = {
      status: "running",
      durationSec: duration,
      remainingSec: duration,
      targetEndAtMs,
      wakeLockActive: this.snapshot.wakeLockActive,
    };
    this.persist({
      status: "running",
      durationSec: duration,
      targetEndAtMs,
      pausedRemainingSec: null,
    });
    this.ensureInterval();
    void this.acquireWakeLock();
    this.emit();
  };

  pause = (): void => {
    if (this.snapshot.status !== "running") {
      return;
    }
    const remaining =
      this.snapshot.targetEndAtMs !== null
        ? Math.max(
            1,
            Math.ceil((this.snapshot.targetEndAtMs - Date.now()) / 1000)
          )
        : this.snapshot.remainingSec;

    this.stopInterval();
    void this.releaseWakeLock();

    this.snapshot = {
      status: "paused",
      durationSec: this.snapshot.durationSec,
      remainingSec: remaining,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
    this.persist({
      status: "paused",
      durationSec: this.snapshot.durationSec,
      targetEndAtMs: null,
      pausedRemainingSec: remaining,
    });
    this.emit();
  };

  resume = (): void => {
    if (this.snapshot.status !== "paused") {
      return;
    }
    const remaining = Math.max(1, this.snapshot.remainingSec);
    const targetEndAtMs = Date.now() + remaining * 1000;
    this.lastChimedEndAtMs = null;

    this.snapshot = {
      status: "running",
      durationSec: this.snapshot.durationSec,
      remainingSec: remaining,
      targetEndAtMs,
      wakeLockActive: this.snapshot.wakeLockActive,
    };
    this.persist({
      status: "running",
      durationSec: this.snapshot.durationSec,
      targetEndAtMs,
      pausedRemainingSec: null,
    });
    this.ensureInterval();
    void this.acquireWakeLock();
    this.emit();
  };

  adjustSeconds = (deltaSec: number): void => {
    if (!Number.isFinite(deltaSec) || deltaSec === 0) {
      return;
    }

    if (
      this.snapshot.status === "running" &&
      this.snapshot.targetEndAtMs !== null
    ) {
      const currentRemaining = Math.max(
        0,
        Math.ceil((this.snapshot.targetEndAtMs - Date.now()) / 1000)
      );
      const nextRemaining = Math.max(1, currentRemaining + Math.round(deltaSec));
      const nextTargetEndAtMs = Date.now() + nextRemaining * 1000;
      const nextDuration = Math.max(this.snapshot.durationSec, nextRemaining);

      this.snapshot = {
        ...this.snapshot,
        durationSec: nextDuration,
        remainingSec: nextRemaining,
        targetEndAtMs: nextTargetEndAtMs,
      };
      this.persist({
        status: "running",
        durationSec: nextDuration,
        targetEndAtMs: nextTargetEndAtMs,
        pausedRemainingSec: null,
      });
      this.emit();
      return;
    }

    if (this.snapshot.status === "paused") {
      const nextRemaining = Math.max(
        1,
        this.snapshot.remainingSec + Math.round(deltaSec)
      );
      const nextDuration = Math.max(this.snapshot.durationSec, nextRemaining);
      this.snapshot = {
        ...this.snapshot,
        durationSec: nextDuration,
        remainingSec: nextRemaining,
      };
      this.persist({
        status: "paused",
        durationSec: nextDuration,
        targetEndAtMs: null,
        pausedRemainingSec: nextRemaining,
      });
      this.emit();
      return;
    }

    const nextDuration = Math.max(
      15,
      this.snapshot.durationSec + Math.round(deltaSec)
    );
    this.snapshot = {
      status: "idle",
      durationSec: nextDuration,
      remainingSec: nextDuration,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
    this.persist({
      status: "idle",
      durationSec: nextDuration,
      targetEndAtMs: null,
      pausedRemainingSec: null,
    });
    this.emit();
  };

  reset = (seconds?: number): void => {
    const duration = Math.max(
      1,
      Math.round(seconds ?? this.snapshot.durationSec ?? this.defaultDurationSec)
    );
    this.stopInterval();
    void this.releaseWakeLock();
    this.lastChimedEndAtMs = null;

    this.snapshot = {
      status: "idle",
      durationSec: duration,
      remainingSec: duration,
      targetEndAtMs: null,
      wakeLockActive: false,
    };
    this.persist({
      status: "idle",
      durationSec: duration,
      targetEndAtMs: null,
      pausedRemainingSec: null,
    });
    this.emit();
  };

  reconcile = (): void => {
    if (
      this.snapshot.status !== "running" ||
      this.snapshot.targetEndAtMs === null
    ) {
      return;
    }

    const deadlineMs = this.snapshot.targetEndAtMs;
    const remaining = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));

    if (remaining <= 0) {
      this.stopInterval();
      void this.releaseWakeLock();

      this.snapshot = {
        status: "completed",
        durationSec: this.snapshot.durationSec,
        remainingSec: 0,
        targetEndAtMs: null,
        wakeLockActive: false,
      };
      this.persist({
        status: "completed",
        durationSec: this.snapshot.durationSec,
        targetEndAtMs: null,
        pausedRemainingSec: 0,
      });
      this.emit();

      if (this.lastChimedEndAtMs !== deadlineMs) {
        this.lastChimedEndAtMs = deadlineMs;
        playCalmTimerChime();
        for (const cb of this.completeListeners) {
          cb();
        }
      }
      return;
    }

    if (remaining !== this.snapshot.remainingSec) {
      this.snapshot = {
        ...this.snapshot,
        remainingSec: remaining,
      };
      this.emit();
    }
  };

  private persist(record: PersistedTimerRecord): void {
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

  private handleStorage = (event: StorageEvent): void => {
    if (event.key !== this.storageKey) {
      return;
    }
    this.lastRaw = event.newValue;
    this.snapshot = parsePersistedTimer(event.newValue, this.defaultDurationSec);
    if (this.snapshot.status === "running") {
      this.ensureInterval();
    } else {
      this.stopInterval();
      void this.releaseWakeLock();
    }
    this.emit();
  };

  private handleIntervalTick = (): void => {
    // Pause polling while screen is locked/hidden (iOS Safari suspends intervals);
    // visibilitychange/focus reconciles immediately upon return.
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
    window.addEventListener("storage", this.handleStorage);
  }

  private detachDomListeners(): void {
    if (typeof window === "undefined" || !this.domAttached) {
      return;
    }
    this.domAttached = false;
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    window.removeEventListener("focus", this.handleWindowFocus);
    window.removeEventListener("pageshow", this.handleWindowFocus);
    window.removeEventListener("storage", this.handleStorage);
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
      // Progressive enhancement: ignore unsupported or permission errors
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

const timerStores = new Map<string, WallClockTimerStore>();

function getOrCreateTimerStore(
  storageKey: string,
  defaultDurationSec: number
): WallClockTimerStore {
  let store = timerStores.get(storageKey);
  if (!store) {
    store = new WallClockTimerStore(storageKey, defaultDurationSec);
    timerStores.set(storageKey, store);
  }
  return store;
}

/**
 * Wall-clock countdown timer anchored to `targetEndAtMs` in localStorage and
 * reconciled immediately on `visibilitychange` / `focus` / `pageshow` so iPhone
 * screen lock causes zero drift.
 */
export function useWallClockTimer(
  storageKey: string = DEFAULT_STORAGE_KEY,
  options?: UseWallClockTimerOptions
): UseWallClockTimerResult {
  const defaultDurationSec = Math.max(
    1,
    Math.round(options?.defaultDurationSec ?? DEFAULT_DURATION_SEC)
  );
  const onCompleteRef = useRef(options?.onComplete);

  useEffect(() => {
    onCompleteRef.current = options?.onComplete;
  }, [options?.onComplete]);

  const subscribe = useCallback(
    (listener: () => void) =>
      getOrCreateTimerStore(storageKey, defaultDurationSec).subscribe(listener),
    [storageKey, defaultDurationSec]
  );

  const getSnapshot = useCallback(
    () =>
      getOrCreateTimerStore(storageKey, defaultDurationSec).getSnapshot(),
    [storageKey, defaultDurationSec]
  );

  const getServerSnapshot = useCallback(
    () => getServerSnapshotForDuration(defaultDurationSec),
    [defaultDurationSec]
  );

  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    const store = getOrCreateTimerStore(storageKey, defaultDurationSec);
    return store.addCompleteListener(() => {
      onCompleteRef.current?.();
    });
  }, [storageKey, defaultDurationSec]);

  const start = useCallback(
    (seconds?: number) => {
      getOrCreateTimerStore(storageKey, defaultDurationSec).start(seconds);
    },
    [storageKey, defaultDurationSec]
  );

  const pause = useCallback(() => {
    getOrCreateTimerStore(storageKey, defaultDurationSec).pause();
  }, [storageKey, defaultDurationSec]);

  const resume = useCallback(() => {
    getOrCreateTimerStore(storageKey, defaultDurationSec).resume();
  }, [storageKey, defaultDurationSec]);

  const adjustSeconds = useCallback(
    (deltaSec: number) => {
      getOrCreateTimerStore(storageKey, defaultDurationSec).adjustSeconds(
        deltaSec
      );
    },
    [storageKey, defaultDurationSec]
  );

  const reset = useCallback(
    (seconds?: number) => {
      getOrCreateTimerStore(storageKey, defaultDurationSec).reset(seconds);
    },
    [storageKey, defaultDurationSec]
  );

  const reconcileNow = useCallback(() => {
    getOrCreateTimerStore(storageKey, defaultDurationSec).reconcile();
  }, [storageKey, defaultDurationSec]);

  const progressRatio =
    snapshot.durationSec > 0
      ? Math.min(1, Math.max(0, snapshot.remainingSec / snapshot.durationSec))
      : 0;

  return {
    ...snapshot,
    progressRatio,
    start,
    pause,
    resume,
    adjustSeconds,
    reset,
    reconcileNow,
  };
}
