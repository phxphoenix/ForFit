// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useWallClockTimer } from "@/features/workouts/hooks/useWallClockTimer";
import { useWorkoutDraft } from "@/features/workouts/hooks/useWorkoutDraft";
import {
  getWorkoutDraftStorageKey,
  type WorkoutDraft,
} from "@/features/workouts/contracts";

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", {
    value: hidden,
    configurable: true,
  });
  Object.defineProperty(document, "visibilityState", {
    value: hidden ? "hidden" : "visible",
    configurable: true,
  });
}

describe("useWallClockTimer & useWorkoutDraft (S4)", () => {
  beforeEach(() => {
    localStorage.clear();
    setDocumentHidden(false);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-04T12:00:00.000Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("reconciles wall-clock countdown across simulated 65s screen lock on visibilitychange without drift", async () => {
    const releaseMock = vi.fn().mockResolvedValue(undefined);
    const wakeLockRequestMock = vi.fn().mockResolvedValue({
      released: false,
      release: releaseMock,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    Object.defineProperty(navigator, "wakeLock", {
      value: { request: wakeLockRequestMock },
      configurable: true,
    });

    const oscillatorStop = vi.fn();
    const oscillatorStart = vi.fn();
    const audioClose = vi.fn().mockResolvedValue(undefined);
    class FakeAudioContext {
      currentTime = 0;
      destination = {};
      createOscillator() {
        return {
          type: "sine",
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: oscillatorStart,
          stop: oscillatorStop,
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
        };
      }
      close = audioClose;
    }
    vi.stubGlobal("AudioContext", FakeAudioContext);

    const storageKey = "forfit.test.timer.screenlock";
    const { result, unmount } = renderHook(() => useWallClockTimer(storageKey));

    await act(async () => {
      result.current.start(90);
      await Promise.resolve();
    });

    expect(result.current.status).toBe("running");
    expect(result.current.remainingSec).toBe(90);
    expect(wakeLockRequestMock).toHaveBeenCalledWith("screen");

    const rawStored = localStorage.getItem(storageKey);
    expect(rawStored).not.toBeNull();
    const parsedStored = JSON.parse(rawStored!) as { targetEndAtMs: number };
    expect(parsedStored.targetEndAtMs).toBe(Date.now() + 90_000);

    // Simulate iPhone screen lock for 65 seconds
    setDocumentHidden(true);
    act(() => {
      vi.advanceTimersByTime(65_000);
    });

    // Unlock screen -> visibilitychange reconciles immediately to 25s
    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current.remainingSec).toBe(25);
    expect(result.current.status).toBe("running");

    // Advance remaining 25s -> reaches 0, plays gentle Web Audio chime, releases Wake Lock
    act(() => {
      vi.advanceTimersByTime(25_250);
    });

    expect(result.current.remainingSec).toBe(0);
    expect(result.current.status).toBe("completed");
    expect(oscillatorStart).toHaveBeenCalled();
    expect(releaseMock).toHaveBeenCalled();

    unmount();
  });

  it("handles missing navigator.wakeLock and missing AudioContext gracefully without throwing", () => {
    Object.defineProperty(navigator, "wakeLock", {
      value: undefined,
      configurable: true,
    });
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", undefined);

    const storageKey = "forfit.test.timer.fallback";
    const { result } = renderHook(() => useWallClockTimer(storageKey));

    act(() => {
      result.current.start(60);
    });
    expect(result.current.status).toBe("running");

    act(() => {
      result.current.adjustSeconds(15);
    });
    expect(result.current.remainingSec).toBe(75);

    act(() => {
      result.current.pause();
    });
    expect(result.current.status).toBe("paused");
    expect(result.current.remainingSec).toBe(75);

    act(() => {
      result.current.resume();
    });
    expect(result.current.status).toBe("running");

    // Advance past completion with zero AudioContext -> no uncaught errors
    act(() => {
      vi.advanceTimersByTime(76_000);
    });
    expect(result.current.status).toBe("completed");
    expect(result.current.remainingSec).toBe(0);

    act(() => {
      result.current.reset(90);
    });
    expect(result.current.status).toBe("idle");
    expect(result.current.remainingSec).toBe(90);
  });

  it("restores running timer across simulated remount and catches throwing AudioContext", () => {
    class ThrowingAudioContext {
      constructor() {
        throw new Error("Autoplay blocked");
      }
    }
    vi.stubGlobal("AudioContext", ThrowingAudioContext);

    const storageKey = "forfit.test.timer.remount";
    const hook1 = renderHook(() => useWallClockTimer(storageKey));

    act(() => {
      hook1.result.current.start(90);
    });
    hook1.unmount();

    // Advance wall clock by 40s while unmounted (e.g. PWA killed and reopened)
    vi.setSystemTime(Date.now() + 40_000);
    const hook2 = renderHook(() => useWallClockTimer(storageKey));

    expect(hook2.result.current.status).toBe("running");
    expect(hook2.result.current.remainingSec).toBe(50);

    // Finish countdown with throwing AudioContext -> zero errors
    act(() => {
      vi.advanceTimersByTime(50_500);
    });
    expect(hook2.result.current.status).toBe("completed");
    expect(hook2.result.current.remainingSec).toBe(0);
    hook2.unmount();
  });

  it("persists active workout draft in user-scoped localStorage, recovers across remount, and clears on discard", () => {
    const userId = "user-123";
    const sampleDraft: WorkoutDraft = {
      version: 1,
      userId,
      templateId: null,
      titlePl: "Poranny trening",
      notesPl: "Dobra energia",
      startedAt: "2026-12-04T11:50:00.000Z",
      quickSwapsCount: 1,
      updatedAt: "2026-12-04T12:00:00.000Z",
      exercises: [
        {
          slotId: "slot-1",
          defaultRestSec: 90,
          exercise: {
            id: "ex-wyciskanie-maszyna-siedzac",
            slug: "wyciskanie-maszyna-siedzac",
            namePl: "Wyciskanie na maszynie siedząc",
            movementPattern: "HORIZONTAL_PUSH",
            primaryMuscle: "CHEST",
            equipment: "MACHINE",
            setType: "STRENGTH",
            cuesPl: ["Ściągnij łopatki."],
            svgPoseKey: "chest-press",
            videoUrl: null,
            isSystem: true,
          },
          sets: [
            {
              id: "set-1",
              reps: "10",
              weightKg: "45",
              durationSec: "",
              distanceMeters: "",
              completed: true,
            },
          ],
        },
      ],
    };

    const hook1 = renderHook(() => useWorkoutDraft(userId));
    expect(hook1.result.current.draft).toBeNull();

    act(() => {
      hook1.result.current.saveDraft(sampleDraft);
    });

    const raw = localStorage.getItem(getWorkoutDraftStorageKey(userId));
    expect(raw).not.toBeNull();
    hook1.unmount();

    // Simulated reload / remount for same user restores draft
    const hook2 = renderHook(() => useWorkoutDraft(userId));
    expect(hook2.result.current.draft?.titlePl).toBe("Poranny trening");
    expect(hook2.result.current.draft?.exercises[0]?.sets[0]?.weightKg).toBe("45");
    expect(hook2.result.current.draft?.quickSwapsCount).toBe(1);

    // Different user does NOT see userId's draft
    const hookOther = renderHook(() => useWorkoutDraft("other-user"));
    expect(hookOther.result.current.draft).toBeNull();
    hookOther.unmount();

    // Explicit clear removes draft from localStorage
    act(() => {
      hook2.result.current.clearDraft();
    });
    expect(hook2.result.current.draft).toBeNull();
    expect(localStorage.getItem(getWorkoutDraftStorageKey(userId))).toBeNull();
    hook2.unmount();
  });
});
