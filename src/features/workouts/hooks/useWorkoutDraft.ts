"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getWorkoutDraftStorageKey,
  type WorkoutDraft,
} from "@/features/workouts/contracts";

export type UseWorkoutDraftResult = {
  draft: WorkoutDraft | null;
  isHydrated: boolean;
  saveDraft: (nextDraft: WorkoutDraft) => void;
  updateDraft: (
    updater: (current: WorkoutDraft | null) => WorkoutDraft | null
  ) => void;
  clearDraft: () => void;
};

const noopSubscribe = () => () => {};

function safeReadItem(key: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteItem(key: string, value: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota/private-mode errors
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

function parseWorkoutDraft(
  raw: string | null,
  expectedUserId: string
): WorkoutDraft | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<WorkoutDraft>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      parsed.userId !== expectedUserId ||
      typeof parsed.titlePl !== "string" ||
      typeof parsed.startedAt !== "string" ||
      !Array.isArray(parsed.exercises)
    ) {
      return null;
    }
    return parsed as WorkoutDraft;
  } catch {
    return null;
  }
}

class WorkoutDraftStore {
  readonly storageKey: string;
  readonly userId: string;
  private snapshot: WorkoutDraft | null;
  private lastRaw: string | null;
  private listeners = new Set<() => void>();
  private storageListenerAttached = false;

  constructor(userId: string) {
    this.userId = userId;
    this.storageKey = getWorkoutDraftStorageKey(userId);
    this.lastRaw = safeReadItem(this.storageKey);
    this.snapshot = parseWorkoutDraft(this.lastRaw, userId);
  }

  getSnapshot = (): WorkoutDraft | null => {
    return this.snapshot;
  };

  subscribe = (listener: () => void): (() => void) => {
    const isFirst = this.listeners.size === 0;
    this.listeners.add(listener);

    if (isFirst) {
      const currentRaw = safeReadItem(this.storageKey);
      if (currentRaw !== this.lastRaw) {
        this.lastRaw = currentRaw;
        this.snapshot = parseWorkoutDraft(currentRaw, this.userId);
      }
      this.attachStorageListener();
    }

    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.detachStorageListener();
        draftStores.delete(this.storageKey);
      }
    };
  };

  save = (nextDraft: WorkoutDraft): void => {
    const normalized: WorkoutDraft = {
      ...nextDraft,
      version: 1,
      userId: this.userId,
      updatedAt: new Date().toISOString(),
    };
    const serialized = JSON.stringify(normalized);
    this.lastRaw = serialized;
    this.snapshot = normalized;
    safeWriteItem(this.storageKey, serialized);
    this.emit();
  };

  update = (
    updater: (current: WorkoutDraft | null) => WorkoutDraft | null
  ): void => {
    const next = updater(this.snapshot);
    if (!next) {
      this.clear();
      return;
    }
    this.save(next);
  };

  clear = (): void => {
    this.lastRaw = null;
    this.snapshot = null;
    safeRemoveItem(this.storageKey);
    this.emit();
  };

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private handleStorage = (event: StorageEvent): void => {
    if (event.key !== this.storageKey) {
      return;
    }
    this.lastRaw = event.newValue;
    this.snapshot = parseWorkoutDraft(event.newValue, this.userId);
    this.emit();
  };

  private attachStorageListener(): void {
    if (typeof window === "undefined" || this.storageListenerAttached) {
      return;
    }
    this.storageListenerAttached = true;
    window.addEventListener("storage", this.handleStorage);
  }

  private detachStorageListener(): void {
    if (typeof window === "undefined" || !this.storageListenerAttached) {
      return;
    }
    this.storageListenerAttached = false;
    window.removeEventListener("storage", this.handleStorage);
  }
}

const draftStores = new Map<string, WorkoutDraftStore>();

function getOrCreateDraftStore(userId: string): WorkoutDraftStore {
  const key = getWorkoutDraftStorageKey(userId);
  let store = draftStores.get(key);
  if (!store) {
    store = new WorkoutDraftStore(userId);
    draftStores.set(key, store);
  }
  return store;
}

/**
 * Persists active workout draft in user-scoped localStorage (`forfit.workoutDraft.<userId>`),
 * restoring automatically across reloads and clearing on completion or discard.
 */
export function useWorkoutDraft(userId: string): UseWorkoutDraftResult {
  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const subscribe = useCallback(
    (listener: () => void) => getOrCreateDraftStore(userId).subscribe(listener),
    [userId]
  );

  const getSnapshot = useCallback(
    () => getOrCreateDraftStore(userId).getSnapshot(),
    [userId]
  );

  const draft = useSyncExternalStore(subscribe, getSnapshot, () => null);

  const saveDraft = useCallback(
    (nextDraft: WorkoutDraft) => {
      getOrCreateDraftStore(userId).save(nextDraft);
    },
    [userId]
  );

  const updateDraft = useCallback(
    (updater: (current: WorkoutDraft | null) => WorkoutDraft | null) => {
      getOrCreateDraftStore(userId).update(updater);
    },
    [userId]
  );

  const clearDraft = useCallback(() => {
    getOrCreateDraftStore(userId).clear();
  }, [userId]);

  return {
    draft,
    isHydrated,
    saveDraft,
    updateDraft,
    clearDraft,
  };
}
