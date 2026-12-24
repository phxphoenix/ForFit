export type BrandPaletteHex = {
  readonly lightCanvas: string;
  readonly darkCanvas: string;
  readonly lightPrimary: string;
  readonly darkPrimary: string;
  readonly primaryAccent: string;
  readonly terracotta: string;
  readonly warmAccent: string;
  readonly brass: string;
  readonly seaPatina: string;
  readonly iconGlyph: string;
  readonly iconBrassStroke: string;
  readonly iconSunBeam: string;
};

/**
 * Single source of truth for static hex colors required by Next.js viewport.themeColor,
 * Web App Manifest, and Satori PNG icons (icon.tsx, apple-icon.tsx).
 * Synchronized 1:1 with docs/design/DESIGN.md (Forma i Światło v2.1.0).
 */
export const BRAND_HEX: BrandPaletteHex = {
  lightCanvas: "#F3EDE2",
  darkCanvas: "#0E131F",
  lightPrimary: "#1E3A63",
  darkPrimary: "#84B4F5",
  primaryAccent: "#1E3A63",
  terracotta: "#A54B1F",
  warmAccent: "#A54B1F",
  brass: "#8F6C28",
  seaPatina: "#1F6169",
  iconGlyph: "#FAF6EE",
  iconBrassStroke: "#D4AE5F",
  iconSunBeam: "#E89B54",
};

/**
 * Accessible >=3:1 focus-visible outline class aligned with --ui-focus-ring.
 * Never use bare outline-none on interactive elements.
 */
export const FOCUS_RING_CLASS =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export {
  EXERCISE_KEYFRAMES,
  EXERCISE_MEDIA_MAP,
  GENERATED_ASSETS,
  resolveExerciseMedia,
  type ExerciseMediaEntry,
} from "./exercise-media-manifest";
