// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useRescueIntervalPlayer } from "@/features/rescue/hooks/useRescueIntervalPlayer";
import type { RescueRoutineDto } from "@/features/rescue/contracts";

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

const SAMPLE_ROUTINE: RescueRoutineDto = {
  id: "rescue-test-1",
  slug: "test-rozruszanie",
  titlePl: "Poranne rozruszanie testowe",
  subtitlePl: "Krótka sesja próbna.",
  durationMinutes: 10,
  energyLevel: "LOW",
  steps: [
    {
      titlePl: "Spokojny oddech",
      cuePl: "Wdech nosem, długi wydech.",
      durationSec: 90,
      svgPoseKey: "mobility-open",
      kind: "WORK",
    },
    {
      titlePl: "Koci grzbiet",
      cuePl: "Zaokrąglaj plecy w rytmie oddechu.",
      durationSec: 120,
      svgPoseKey: "mobility-spine",
      kind: "WORK",
    },
    {
      titlePl: "Odpoczynek",
      cuePl: "Rozluźnij barki.",
      durationSec: 30,
      svgPoseKey: "walk",
      kind: "REST",
    },
  ],
};

describe("useRescueIntervalPlayer (S5)", () => {
  beforeEach(() => {
    localStorage.clear();
    setDocumentHidden(false);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-04T10:00:00.000Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("reconciles single-step and multi-step progression across simulated screen lock on visibilitychange", async () => {
    const releaseMock = vi.fn().mockResolvedValue(undefined);
    const wakeLockRequestMock = vi.fn().mockResolvedValue({
      released: false,
      release: releaseMock,
    });
    Object.defineProperty(navigator, "wakeLock", {
      value: { request: wakeLockRequestMock },
      configurable: true,
    });

    const oscillatorStart = vi.fn();
    class FakeAudioContext {
      currentTime = 0;
      destination = {};
      createOscillator() {
        return {
          type: "sine",
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: oscillatorStart,
          stop: vi.fn(),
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
      close = vi.fn().mockResolvedValue(undefined);
    }
    vi.stubGlobal("AudioContext", FakeAudioContext);

    const storageKey = "forfit.test.rescue.player";
    const { result, unmount } = renderHook(() =>
      useRescueIntervalPlayer([SAMPLE_ROUTINE], storageKey)
    );

    await act(async () => {
      result.current.startRoutine(SAMPLE_ROUTINE);
      await Promise.resolve();
    });

    expect(result.current.status).toBe("running");
    expect(result.current.stepIndex).toBe(0);
    expect(result.current.remainingSec).toBe(90);
    expect(wakeLockRequestMock).toHaveBeenCalledWith("screen");

    // 1. Lock screen for 65s (still within step 0 of 90s)
    setDocumentHidden(true);
    act(() => {
      vi.advanceTimersByTime(65_000);
    });
    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current.stepIndex).toBe(0);
    expect(result.current.remainingSec).toBe(25);
    expect(result.current.status).toBe("running");

    // 2. Lock screen for another 45s (25s left in step 0 + 20s into step 1 of 120s -> 100s left in step 1)
    setDocumentHidden(true);
    act(() => {
      vi.advanceTimersByTime(45_000);
    });
    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current.stepIndex).toBe(1);
    expect(result.current.remainingSec).toBe(100);
    expect(result.current.status).toBe("running");
    expect(oscillatorStart).toHaveBeenCalledTimes(1);

    // 3. Advance past remaining steps (100s + 30s) -> completes routine cleanly
    setDocumentHidden(true);
    act(() => {
      vi.advanceTimersByTime(135_000);
    });
    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current.status).toBe("completed");
    expect(result.current.stepIndex).toBe(2);
    expect(result.current.remainingSec).toBe(0);
    expect(releaseMock).toHaveBeenCalled();

    unmount();
  });

  it("handles pause/resume, step navigation, localStorage recovery, and missing WakeLock/AudioContext gracefully", () => {
    Object.defineProperty(navigator, "wakeLock", {
      value: undefined,
      configurable: true,
    });
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", undefined);

    const storageKey = "forfit.test.rescue.recovery";
    const first = renderHook(() =>
      useRescueIntervalPlayer([SAMPLE_ROUTINE], storageKey)
    );

    act(() => {
      first.result.current.startRoutine(SAMPLE_ROUTINE);
    });
    expect(first.result.current.status).toBe("running");

    act(() => {
      vi.advanceTimersByTime(10_000);
      first.result.current.pause();
    });
    expect(first.result.current.status).toBe("paused");
    expect(first.result.current.remainingSec).toBe(80);

    // Remount recovers paused state cleanly
    first.unmount();
    const second = renderHook(() =>
      useRescueIntervalPlayer([SAMPLE_ROUTINE], storageKey)
    );
    expect(second.result.current.status).toBe("paused");
    expect(second.result.current.remainingSec).toBe(80);
    expect(second.result.current.routine?.id).toBe(SAMPLE_ROUTINE.id);

    act(() => {
      second.result.current.resume();
    });
    expect(second.result.current.status).toBe("running");

    act(() => {
      second.result.current.nextStep();
    });
    expect(second.result.current.stepIndex).toBe(1);
    expect(second.result.current.remainingSec).toBe(120);

    act(() => {
      second.result.current.prevStep();
    });
    expect(second.result.current.stepIndex).toBe(0);
    expect(second.result.current.remainingSec).toBe(90);

    act(() => {
      second.result.current.clear();
    });
    expect(second.result.current.status).toBe("idle");
    expect(localStorage.getItem(storageKey)).toBeNull();
  });
});
