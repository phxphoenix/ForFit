"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, ExternalLink, Search } from "lucide-react";
import {
  EQUIPMENT_LABELS_PL,
  EquipmentTypeSchema,
  MOVEMENT_PATTERN_LABELS_PL,
  PRIMARY_MUSCLE_LABELS_PL,
  PrimaryMuscleSchema,
  SET_TYPE_LABELS_PL,
  isSafeVideoUrl,
  type EquipmentType,
  type ExerciseDto,
  type PrimaryMuscle,
} from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import { QuickSwapSheet } from "@/features/exercises/components/QuickSwapSheet";

type ExerciseLibraryClientProps = {
  initialExercises: ExerciseDto[];
};

function isDirectVideoFileUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return /\.(mp4|webm|ogg)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function ExerciseLibraryClient({
  initialExercises,
}: ExerciseLibraryClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState<PrimaryMuscle | "ALL">(
    "ALL"
  );
  const [selectedEquipment, setSelectedEquipment] = useState<
    EquipmentType | "ALL"
  >("ALL");
  const [swapTargetId, setSwapTargetId] = useState<string | null>(null);
  const [swapNote, setSwapNote] = useState<string | null>(null);

  const filteredExercises = useMemo(() => {
    const needle = searchQuery.trim().toLocaleLowerCase("pl-PL");
    return initialExercises.filter((ex) => {
      if (selectedMuscle !== "ALL" && ex.primaryMuscle !== selectedMuscle) {
        return false;
      }
      if (selectedEquipment !== "ALL" && ex.equipment !== selectedEquipment) {
        return false;
      }
      if (
        needle &&
        !ex.namePl.toLocaleLowerCase("pl-PL").includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [initialExercises, searchQuery, selectedMuscle, selectedEquipment]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Baza ćwiczeń
        </h1>
        <p className="text-sm text-muted">
          Spokojne wskazówki techniczne, ilustracje pozycji oraz szybka zamiana
          sprzętu.
        </p>
      </header>

      {swapNote ? (
        <div
          role="status"
          className="rounded-2xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink"
        >
          {swapNote}
        </div>
      ) : null}

      <section className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-4">
        <label htmlFor="exercise-search" className="sr-only">
          Szukaj ćwiczenia
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="exercise-search"
            type="search"
            aria-label="Szukaj ćwiczenia"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Szukaj ćwiczenia (np. wyciskanie, przysiad)..."
            className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas py-2.5 pr-4 pl-10 text-base text-ink placeholder:text-muted focus:border-sage focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted">Partia mięśniowa</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedMuscle("ALL")}
              aria-pressed={selectedMuscle === "ALL"}
              className={`min-h-11 rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                selectedMuscle === "ALL"
                  ? "border-sage bg-sage text-white"
                  : "border-border-subtle bg-subtle text-ink hover:border-sage/50"
              }`}
            >
              Wszystkie
            </button>
            {PrimaryMuscleSchema.options.map((muscle) => (
              <button
                key={muscle}
                type="button"
                onClick={() => setSelectedMuscle(muscle)}
                aria-pressed={selectedMuscle === muscle}
                className={`min-h-11 rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                  selectedMuscle === muscle
                    ? "border-sage bg-sage text-white"
                    : "border-border-subtle bg-subtle text-ink hover:border-sage/50"
                }`}
              >
                {PRIMARY_MUSCLE_LABELS_PL[muscle]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted">Sprzęt</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedEquipment("ALL")}
              aria-pressed={selectedEquipment === "ALL"}
              className={`min-h-11 rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                selectedEquipment === "ALL"
                  ? "border-clay bg-clay text-white"
                  : "border-border-subtle bg-subtle text-ink hover:border-clay/50"
              }`}
            >
              Cały sprzęt
            </button>
            {EquipmentTypeSchema.options.map((equip) => (
              <button
                key={equip}
                type="button"
                onClick={() => setSelectedEquipment(equip)}
                aria-pressed={selectedEquipment === equip}
                className={`min-h-11 rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                  selectedEquipment === equip
                    ? "border-clay bg-clay text-white"
                    : "border-border-subtle bg-subtle text-ink hover:border-clay/50"
                }`}
              >
                {EQUIPMENT_LABELS_PL[equip]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <p className="tabular-nums text-xs font-medium text-muted">
        Wyświetlono ćwiczeń: {filteredExercises.length}
      </p>

      {filteredExercises.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center text-sm text-muted">
          Brak ćwiczeń spełniających wybrane kryteria. Spróbuj wyczyścić filtry.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {filteredExercises.map((ex) => {
            const safeVideo = isSafeVideoUrl(ex.videoUrl) ? ex.videoUrl : null;
            return (
              <li
                key={ex.id}
                className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-4"
              >
                <div className="flex items-start gap-3">
                  <ExerciseIllustration
                    svgPoseKey={ex.svgPoseKey}
                    titlePl={ex.namePl}
                    className="h-20 w-24 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold text-ink">
                      {ex.namePl}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className="rounded-lg bg-sage/15 px-2 py-0.5 text-xs font-medium text-sage">
                        {PRIMARY_MUSCLE_LABELS_PL[ex.primaryMuscle]}
                      </span>
                      <span className="rounded-lg bg-clay/15 px-2 py-0.5 text-xs font-medium text-clay">
                        {EQUIPMENT_LABELS_PL[ex.equipment]}
                      </span>
                      <span className="rounded-lg bg-subtle px-2 py-0.5 text-xs text-muted">
                        {MOVEMENT_PATTERN_LABELS_PL[ex.movementPattern]}
                      </span>
                      <span className="rounded-lg bg-subtle px-2 py-0.5 text-xs text-muted">
                        {SET_TYPE_LABELS_PL[ex.setType]}
                      </span>
                    </div>
                  </div>
                </div>

                {ex.cuesPl.length > 0 ? (
                  <ul className="flex flex-col gap-1 border-t border-border-subtle pt-2.5 text-sm text-muted">
                    {ex.cuesPl.map((cue, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage"
                        />
                        <span>{cue}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {safeVideo ? (
                  <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-subtle/50 p-3">
                    {isDirectVideoFileUrl(safeVideo) ? (
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        src={safeVideo}
                        aria-label={`Wideo techniki: ${ex.namePl}`}
                        className="max-h-52 w-full rounded-lg bg-canvas"
                      />
                    ) : null}
                    <a
                      href={safeVideo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-3 text-sm font-medium text-sage hover:border-sage"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      Otwórz wideo techniki
                    </a>
                  </div>
                ) : null}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSwapTargetId(ex.id)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-subtle bg-subtle px-3.5 text-sm font-medium text-ink hover:border-sage"
                  >
                    <ArrowLeftRight className="h-4 w-4 text-sage" aria-hidden="true" />
                    Podgląd zamienników
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <QuickSwapSheet
        exerciseId={swapTargetId ?? ""}
        open={swapTargetId !== null}
        onClose={() => setSwapTargetId(null)}
        onSelect={(replacement) => {
          setSwapTargetId(null);
          setSearchQuery(replacement.namePl);
          setSelectedMuscle("ALL");
          setSelectedEquipment("ALL");
          setSwapNote(`Wybrano zamiennik: ${replacement.namePl}.`);
        }}
      />
    </div>
  );
}
