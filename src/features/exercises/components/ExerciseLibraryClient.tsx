"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Search,
  ZoomIn,
} from "lucide-react";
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
import {
  ActionButton,
  EditorialBadge,
  EditorialHeader,
  EditorialSurface,
  SheetDialog,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  resolveExerciseMedia,
  type ExerciseMediaEntry,
} from "@/components/ui/theme-constants";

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

function normalizePolish(value: string): string {
  return value
    .toLocaleLowerCase("pl-PL")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l");
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const FROSTED_ICON_BTN_CLASS =
  "inline-flex h-11 w-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-monolith-brass/60 bg-basalt/65 text-monolith-fg backdrop-blur-sm transition-colors hover:border-monolith-accent hover:bg-monolith/90";

type AtelierMediaStageProps = {
  exercise: ExerciseDto;
  media: ExerciseMediaEntry;
  onOpenLightbox: () => void;
};

function AtelierMediaStage({
  exercise,
  media,
  onOpenLightbox,
}: AtelierMediaStageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  function handleTogglePlayback() {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden border-b border-hairline bg-basalt">
      <video
        ref={videoRef}
        src={media.videoSrc}
        poster={media.posterSrc}
        loop
        muted
        playsInline
        preload="metadata"
        data-media-source="atelier"
        aria-label={media.altPl}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="h-full w-full object-cover object-[center_22%]"
      />
      {/* Subtle corner radial scrim for frosted icon legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tl from-basalt/55 via-transparent to-transparent"
      />
      {/* Full-stage zoom trigger behind discreet circular controls */}
      <button
        type="button"
        onClick={onOpenLightbox}
        aria-label={`Powiększ animację: ${exercise.namePl}`}
        className={`absolute inset-0 z-[1] min-h-11 cursor-zoom-in bg-transparent ${FOCUS_RING_CLASS}`}
      />
      {/* Discreet circular frosted-glass Play/Pause & Zoom controls */}
      <div className="absolute right-2.5 bottom-2.5 z-[2] flex items-center gap-1.5">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handleTogglePlayback();
          }}
          aria-pressed={isPlaying}
          aria-label={
            isPlaying
              ? `Wstrzymaj animację: ${exercise.namePl}`
              : `Odtwórz animację: ${exercise.namePl}`
          }
          title={isPlaying ? "Wstrzymaj" : "Odtwórz"}
          className={`${FROSTED_ICON_BTN_CLASS} ${FOCUS_RING_CLASS}`}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenLightbox();
          }}
          aria-label={`Powiększ podgląd techniki: ${exercise.namePl}`}
          title="Powiększ"
          className={`${FROSTED_ICON_BTN_CLASS} ${FOCUS_RING_CLASS}`}
        >
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

type CinemaLightboxProps = {
  exercise: ExerciseDto | null;
  media: ExerciseMediaEntry | null;
  onClose: () => void;
};

function CinemaLightbox({ exercise, media, onClose }: CinemaLightboxProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!exercise || !media || !video) {
      return;
    }

    if (prefersReducedMotion()) {
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }

    return () => {
      if (!video.paused) {
        video.pause();
      }
    };
  }, [exercise, media]);

  function handleTogglePlayback() {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }

  return (
    <SheetDialog
      open={exercise !== null && media !== null}
      onClose={onClose}
      title={exercise?.namePl ?? "Podgląd techniki"}
      subtitle={
        exercise
          ? `${PRIMARY_MUSCLE_LABELS_PL[exercise.primaryMuscle]} · ${EQUIPMENT_LABELS_PL[exercise.equipment]} · ${MOVEMENT_PATTERN_LABELS_PL[exercise.movementPattern]}`
          : undefined
      }
      className="max-w-2xl"
    >
      {exercise && media ? (
        <div className="flex flex-col gap-4">
          <div className="relative aspect-video w-full overflow-hidden rounded-[var(--ui-radius-sm)] border border-brass bg-basalt">
            <video
              ref={videoRef}
              src={media.videoSrc}
              poster={media.posterSrc}
              loop
              muted
              playsInline
              preload="metadata"
              data-media-source="lightbox"
              aria-label={media.altPl}
              onPause={() => setIsPlaying(false)}
              onPlay={() => setIsPlaying(true)}
              className="h-full w-full object-cover object-[center_22%]"
            />
            <div className="absolute right-3 bottom-3 z-[2] flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlayback}
                aria-pressed={isPlaying}
                aria-label={
                  isPlaying
                    ? `Wstrzymaj animację w podglądzie: ${exercise.namePl}`
                    : `Odtwórz animację w podglądzie: ${exercise.namePl}`
                }
                title={isPlaying ? "Wstrzymaj" : "Odtwórz"}
                className={`${FROSTED_ICON_BTN_CLASS} ${FOCUS_RING_CLASS}`}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {exercise.cuesPl.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {exercise.cuesPl.map((cue, index) => (
                <div
                  key={index}
                  className="rounded-[var(--ui-radius-sm)] border border-hairline border-l-2 border-l-brass bg-canvas px-3.5 py-2.5"
                >
                  <p className="font-mono text-[0.68rem] font-medium uppercase tracking-[0.09em] text-terracotta">
                    Wskazówka {String(index + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink">{cue}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
            <div className="flex items-center gap-3">
              <ExerciseIllustration
                svgPoseKey={exercise.svgPoseKey}
                titlePl={exercise.namePl}
                className="h-14 w-20 shrink-0"
              />
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                  Rysunek Modulora
                </span>
                <span className="text-xs text-muted">
                  {SET_TYPE_LABELS_PL[exercise.setType]}
                </span>
              </div>
            </div>
            <ActionButton variant="secondary" onClick={onClose}>
              Zamknij podgląd
            </ActionButton>
          </div>
        </div>
      ) : null}
    </SheetDialog>
  );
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
  const [lightboxExercise, setLightboxExercise] = useState<{
    exercise: ExerciseDto;
    media: ExerciseMediaEntry;
  } | null>(null);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedMuscle !== "ALL" ||
    selectedEquipment !== "ALL";

  const filteredExercises = useMemo(() => {
    const needle = normalizePolish(searchQuery.trim());
    return initialExercises.filter((ex) => {
      if (selectedMuscle !== "ALL" && ex.primaryMuscle !== selectedMuscle) {
        return false;
      }
      if (selectedEquipment !== "ALL" && ex.equipment !== selectedEquipment) {
        return false;
      }
      if (needle && !normalizePolish(ex.namePl).includes(needle)) {
        return false;
      }
      return true;
    });
  }, [initialExercises, searchQuery, selectedMuscle, selectedEquipment]);

  function handleResetFilters() {
    setSearchQuery("");
    setSelectedMuscle("ALL");
    setSelectedEquipment("ALL");
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow="Atelier Ruchu · Rysunki Modulora"
        title="Baza ćwiczeń"
        lead="Spokojne wskazówki techniczne, animacje wideo HD, rysunki Modulora oraz szybka zamiana sprzętu."
      />

      {swapNote ? <StatusBanner tone="info">{swapNote}</StatusBanner> : null}

      <EditorialSurface variant="slab" padding="md" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="exercise-search"
            className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted"
          >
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
              placeholder="np. wyciskanie, przysiad, wiosłowanie..."
              className={`min-h-11 w-full rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas py-2.5 pr-4 pl-10 text-base text-ink placeholder:text-muted/80 ${FOCUS_RING_CLASS}`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
            Partia mięśniowa
          </p>
          <div
            role="group"
            aria-label="Filtruj według partii mięśniowej"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              onClick={() => setSelectedMuscle("ALL")}
              aria-pressed={selectedMuscle === "ALL"}
              className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-3.5 text-sm font-medium transition-colors ${FOCUS_RING_CLASS} ${
                selectedMuscle === "ALL"
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-hairline bg-canvas text-ink hover:border-primary"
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
                className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-3.5 text-sm font-medium transition-colors ${FOCUS_RING_CLASS} ${
                  selectedMuscle === muscle
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-hairline bg-canvas text-ink hover:border-primary"
                }`}
              >
                {PRIMARY_MUSCLE_LABELS_PL[muscle]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
            Sprzęt
          </p>
          <div
            role="group"
            aria-label="Filtruj według sprzętu"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              onClick={() => setSelectedEquipment("ALL")}
              aria-pressed={selectedEquipment === "ALL"}
              className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-3.5 text-sm font-medium transition-colors ${FOCUS_RING_CLASS} ${
                selectedEquipment === "ALL"
                  ? "border-terracotta bg-terracotta text-primary-fg"
                  : "border-hairline bg-canvas text-ink hover:border-terracotta"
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
                className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-3.5 text-sm font-medium transition-colors ${FOCUS_RING_CLASS} ${
                  selectedEquipment === equip
                    ? "border-terracotta bg-terracotta text-primary-fg"
                    : "border-hairline bg-canvas text-ink hover:border-terracotta"
                }`}
              >
                {EQUIPMENT_LABELS_PL[equip]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
          <p className="tabular-nums font-mono text-xs font-medium text-muted">
            Wyświetlono ćwiczeń: {filteredExercises.length}
          </p>
          {hasActiveFilters ? (
            <ActionButton variant="quiet" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Wyczyść filtry
            </ActionButton>
          ) : null}
        </div>
      </EditorialSurface>

      {filteredExercises.length === 0 ? (
        <EditorialSurface
          variant="tinted"
          padding="lg"
          className="flex flex-col items-center gap-3 text-center"
        >
          <p className="font-display text-lg font-semibold text-ink">
            Komnata czeka na dopasowanie
          </p>
          <p className="max-w-md text-sm text-muted">
            Brak ćwiczeń spełniających wybrane kryteria. Spróbuj wyczyścić filtry.
          </p>
          <ActionButton variant="secondary" onClick={handleResetFilters}>
            Wyczyść filtry
          </ActionButton>
        </EditorialSurface>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredExercises.map((ex) => {
            const safeVideo = isSafeVideoUrl(ex.videoUrl) ? ex.videoUrl : null;
            const atelierMedia = resolveExerciseMedia({
              slug: ex.slug,
              namePl: ex.namePl,
              svgPoseKey: ex.svgPoseKey,
            });

            return (
              <li key={ex.id} className="flex">
                <EditorialSurface
                  variant="slab"
                  padding="none"
                  className="flex w-full flex-col overflow-hidden"
                >
                  {atelierMedia ? (
                    <AtelierMediaStage
                      exercise={ex}
                      media={atelierMedia}
                      onOpenLightbox={() =>
                        setLightboxExercise({ exercise: ex, media: atelierMedia })
                      }
                    />
                  ) : (
                    <div className="flex aspect-video w-full items-center justify-center border-b border-hairline bg-surface-tinted p-4">
                      <ExerciseIllustration
                        svgPoseKey={ex.svgPoseKey}
                        titlePl={ex.namePl}
                        className="h-full max-h-36 w-full max-w-52 border-0 bg-transparent p-0"
                      />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="flex flex-wrap gap-1.5">
                      <EditorialBadge tone="accent">
                        {PRIMARY_MUSCLE_LABELS_PL[ex.primaryMuscle]}
                      </EditorialBadge>
                      <EditorialBadge tone="warm">
                        {EQUIPMENT_LABELS_PL[ex.equipment]}
                      </EditorialBadge>
                      <EditorialBadge tone="neutral">
                        {MOVEMENT_PATTERN_LABELS_PL[ex.movementPattern]}
                      </EditorialBadge>
                      <EditorialBadge tone="neutral">
                        {SET_TYPE_LABELS_PL[ex.setType]}
                      </EditorialBadge>
                    </div>

                    <h2 className="font-display text-lg font-semibold leading-snug tracking-[-0.015em] text-ink">
                      {ex.namePl}
                    </h2>

                    {ex.cuesPl.length > 0 ? (
                      <ul className="flex flex-col gap-1.5 border-t border-hairline pt-2.5 text-sm leading-relaxed text-muted">
                        {ex.cuesPl.map((cue, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brass"
                            />
                            <span>{cue}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {safeVideo ? (
                      <div className="flex flex-col gap-2 rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-2.5">
                        {isDirectVideoFileUrl(safeVideo) ? (
                          <video
                            controls
                            playsInline
                            preload="metadata"
                            src={safeVideo}
                            data-media-source="external"
                            aria-label={`Wideo techniki: ${ex.namePl}`}
                            className="max-h-44 w-full rounded-[var(--ui-radius-sm)] bg-basalt"
                          />
                        ) : null}
                        <a
                          href={safeVideo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface px-3 text-sm font-medium text-primary transition-colors hover:border-primary hover:bg-accent-soft ${FOCUS_RING_CLASS}`}
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          Otwórz wideo techniki
                        </a>
                      </div>
                    ) : null}

                    <div className="mt-auto flex items-center justify-end gap-2 border-t border-hairline pt-3">
                      <ActionButton
                        variant="secondary"
                        onClick={() => setSwapTargetId(ex.id)}
                        className="w-full"
                      >
                        <ArrowLeftRight
                          className="h-4 w-4 text-primary"
                          aria-hidden="true"
                        />
                        Podgląd zamienników
                      </ActionButton>
                    </div>
                  </div>
                </EditorialSurface>
              </li>
            );
          })}
        </ul>
      )}

      <CinemaLightbox
        exercise={lightboxExercise?.exercise ?? null}
        media={lightboxExercise?.media ?? null}
        onClose={() => setLightboxExercise(null)}
      />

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
