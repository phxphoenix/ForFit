"use client";

import type { ReactNode } from "react";
import { useLocale, type Locale } from "@/lib/i18n";
import { getExercisesMessages } from "@/lib/i18n/messages/exercises";

export type ExerciseIllustrationProps = {
  svgPoseKey: string;
  titlePl: string;
  className?: string;
  locale?: Locale;
};

type PoseConfig = {
  render: () => ReactNode;
};

/**
 * Shared Le Corbusier Modulor architectural elevation backdrop:
 * hairline frame, golden-ratio vaulted arch (brass), plumb axis, and honed travertine datum.
 */
function ModulorElevationBackdrop() {
  return (
    <g aria-hidden="true">
      {/* Hairline drafting border */}
      <rect
        x="4"
        y="4"
        width="172"
        height="120"
        fill="none"
        stroke="var(--ui-hairline)"
        strokeWidth="1"
      />
      {/* Corner brass registration ticks */}
      <path
        d="M4 14 V4 H14 M166 4 H176 V14 M4 114 V124 H14 M166 124 H176 V114"
        fill="none"
        stroke="var(--ui-brass)"
        strokeWidth="1.25"
        opacity="0.8"
      />
      {/* Vaulted Bofill/Modulor arch */}
      <path
        d="M42 114 V56 A48 48 0 0 1 138 56 V114"
        fill="none"
        stroke="var(--ui-brass)"
        strokeWidth="1"
        strokeDasharray="4 3"
        opacity="0.72"
      />
      {/* Central plumb line */}
      <line
        x1="90"
        y1="12"
        x2="90"
        y2="114"
        stroke="var(--ui-border)"
        strokeWidth="0.75"
        strokeDasharray="2 4"
        opacity="0.5"
      />
      {/* Travertine ground datum */}
      <line
        x1="18"
        y1="114"
        x2="162"
        y2="114"
        stroke="var(--ui-border)"
        strokeWidth="1.25"
      />
    </g>
  );
}

const POSE_MAP: Record<string, PoseConfig> = {
  "chest-press": {
    render: () => (
      <>
        {/* Bench elevation */}
        <g stroke="var(--ui-border)" strokeWidth="2" strokeLinecap="round" fill="none">
          <line x1="42" y1="92" x2="128" y2="92" />
          <line x1="56" y1="92" x2="56" y2="114" />
          <line x1="114" y1="92" x2="114" y2="114" />
        </g>
        {/* Prussian-cobalt figure */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="58" cy="78" r="6" fill="var(--ui-primary-tint)" />
          <line x1="65" y1="82" x2="116" y2="84" />
          <polyline points="116,84 130,84 134,114" />
          <line x1="80" y1="82" x2="80" y2="40" />
        </g>
        {/* Terracotta weight & vertical motion vector */}
        <line
          x1="68"
          y1="39"
          x2="92"
          y2="39"
          stroke="var(--ui-accent-warm)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M104 66 V36 M99 42 L104 35 L109 42"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  "chest-fly": {
    render: () => (
      <>
        <line
          x1="44"
          y1="94"
          x2="136"
          y2="94"
          stroke="var(--ui-border)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Open arms terracotta arc */}
        <path
          d="M82 82 Q52 74 38 56 M98 82 Q128 74 142 56"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Prussian-cobalt figure */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="90" cy="72" r="6" fill="var(--ui-primary-tint)" />
          <line x1="90" y1="78" x2="90" y2="94" />
          <path d="M84 82 Q70 54 84 38 M96 82 Q110 54 96 38" />
        </g>
        <circle cx="84" cy="37" r="3.2" fill="var(--ui-accent-warm)" />
        <circle cx="96" cy="37" r="3.2" fill="var(--ui-accent-warm)" />
      </>
    ),
  },
  pushup: {
    render: () => (
      <>
        {/* Lowered plane vector */}
        <line
          x1="50"
          y1="94"
          x2="132"
          y2="108"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Prussian-cobalt high plank */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="48" cy="64" r="6" fill="var(--ui-primary-tint)" />
          <line x1="54" y1="70" x2="138" y2="110" />
          <line x1="60" y1="73" x2="58" y2="114" />
        </g>
        {/* Vertical descent cue */}
        <path
          d="M36 66 V94 M31 88 L36 95 L41 88"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  "overhead-press": {
    render: () => (
      <>
        {/* Rack ghost */}
        <polyline
          points="66,54 78,64 102,64 114,54"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Prussian-cobalt standing elevation */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="90" cy="52" r="6" fill="var(--ui-primary-tint)" />
          <line x1="90" y1="58" x2="90" y2="88" />
          <polyline points="78,114 90,88 102,114" />
          <line x1="72" y1="62" x2="72" y2="30" />
          <line x1="108" y1="62" x2="108" y2="30" />
        </g>
        {/* Terracotta bar & upward arrow */}
        <line
          x1="62"
          y1="28"
          x2="118"
          y2="28"
          stroke="var(--ui-accent-warm)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M132 62 V28 M127 34 L132 27 L137 34"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  row: {
    render: () => (
      <>
        {/* Extended arm ghost */}
        <line
          x1="78"
          y1="62"
          x2="74"
          y2="98"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Prussian-cobalt hinged row */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="64" cy="50" r="6" fill="var(--ui-primary-tint)" />
          <line x1="70" y1="56" x2="112" y2="74" />
          <line x1="112" y1="74" x2="104" y2="114" />
          <line x1="112" y1="74" x2="124" y2="114" />
          <polyline points="78,60 98,56 90,78" />
        </g>
        <rect
          x="82"
          y="78"
          width="15"
          height="6"
          rx="2"
          fill="var(--ui-accent-warm)"
        />
        <path
          d="M52 86 L62 64 M56 68 L62 63 L66 70"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  "lat-pulldown": {
    render: () => (
      <>
        {/* Overhead cable */}
        <line
          x1="90"
          y1="10"
          x2="90"
          y2="24"
          stroke="var(--ui-border)"
          strokeWidth="1.5"
        />
        <line
          x1="56"
          y1="24"
          x2="124"
          y2="24"
          stroke="var(--ui-accent-warm)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Extended reach ghost */}
        <polyline
          points="62,24 78,56 102,56 118,24"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Seated Prussian-cobalt figure */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="90" cy="52" r="6" fill="var(--ui-primary-tint)" />
          <line x1="90" y1="58" x2="90" y2="90" />
          <polyline points="90,90 116,90 116,114" />
          <polyline points="82,62 66,48 66,34" />
          <polyline points="98,62 114,48 114,34" />
        </g>
        <path
          d="M138 34 V64 M133 58 L138 65 L143 58"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  squat: {
    render: () => (
      <>
        {/* Prussian-cobalt squat elevation */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="86" cy="42" r="6.5" fill="var(--ui-primary-tint)" />
          <line x1="86" y1="49" x2="76" y2="78" />
          <polyline points="76,78 106,84 94,114" />
          <line x1="84" y1="56" x2="62" y2="56" />
        </g>
        {/* Terracotta bar & vertical depth vector */}
        <line
          x1="66"
          y1="52"
          x2="104"
          y2="52"
          stroke="var(--ui-accent-warm)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M128 46 V86 M123 80 L128 87 L133 80"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  lunge: {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="88" cy="36" r="6" fill="var(--ui-primary-tint)" />
          <line x1="88" y1="42" x2="88" y2="74" />
          <polyline points="88,74 62,82 62,114" />
          <polyline points="88,74 114,94 130,104" />
          <line x1="88" y1="52" x2="76" y2="72" />
        </g>
        <path
          d="M128 48 V78 M123 72 L128 79 L133 72"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="motion-safe:animate-pulse"
        />
        <circle cx="62" cy="82" r="3" fill="var(--ui-accent-warm)" />
      </>
    ),
  },
  hinge: {
    render: () => (
      <>
        {/* Upright plumb reference */}
        <line
          x1="106"
          y1="34"
          x2="106"
          y2="112"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.5"
          strokeDasharray="3 3"
          opacity="0.7"
        />
        {/* Prussian-cobalt hip hinge */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="60" cy="54" r="6" fill="var(--ui-primary-tint)" />
          <line x1="66" y1="58" x2="108" y2="72" />
          <line x1="108" y1="72" x2="102" y2="114" />
          <line x1="76" y1="62" x2="78" y2="96" />
        </g>
        <rect
          x="70"
          y="96"
          width="16"
          height="6"
          rx="2"
          fill="var(--ui-accent-warm)"
        />
        <path
          d="M116 68 H138 M132 63 L139 68 L132 73"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  "glute-bridge": {
    render: () => (
      <>
        {/* Flat starting datum */}
        <line
          x1="54"
          y1="108"
          x2="106"
          y2="108"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Elevated bridge */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="44" cy="102" r="6" fill="var(--ui-primary-tint)" />
          <polyline points="50,108 100,76 128,112" />
        </g>
        <circle cx="100" cy="76" r="3.5" fill="var(--ui-accent-warm)" />
        <path
          d="M100 66 V46 M95 52 L100 45 L105 52"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  "arm-curl": {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="84" cy="34" r="6" fill="var(--ui-primary-tint)" />
          <line x1="84" y1="40" x2="84" y2="78" />
          <polyline points="74,114 84,78 94,114" />
          <polyline points="84,50 98,68 114,52" />
        </g>
        {/* Lowered arm arc */}
        <path
          d="M106 80 A22 22 0 0 0 116 56"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        <circle cx="116" cy="50" r="4" fill="var(--ui-accent-warm)" />
      </>
    ),
  },
  "triceps-pushdown": {
    render: () => (
      <>
        <line
          x1="124"
          y1="14"
          x2="124"
          y2="66"
          stroke="var(--ui-border)"
          strokeWidth="1.5"
        />
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="78" cy="34" r="6" fill="var(--ui-primary-tint)" />
          <line x1="78" y1="40" x2="78" y2="78" />
          <polyline points="68,114 78,78 88,114" />
          <polyline points="78,50 96,66 104,92" />
        </g>
        <polyline
          points="78,50 96,66 116,56"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        <line
          x1="96"
          y1="92"
          x2="112"
          y2="92"
          stroke="var(--ui-accent-warm)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </>
    ),
  },
  plank: {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="46" cy="78" r="6" fill="var(--ui-primary-tint)" />
          <line x1="52" y1="84" x2="140" y2="108" />
          <polyline points="58,86 56,112 72,112" />
        </g>
        {/* Core alignment horizontal vector */}
        <path
          d="M72 72 H118 M112 67 L119 72 L112 77"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  "dead-bug": {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="44" cy="100" r="6" fill="var(--ui-primary-tint)" />
          <line x1="50" y1="106" x2="112" y2="106" />
          <line x1="64" y1="104" x2="64" y2="64" />
          <polyline points="112,106 112,74 138,74" />
        </g>
        <line
          x1="64"
          y1="104"
          x2="36"
          y2="84"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        <circle cx="64" cy="64" r="3" fill="var(--ui-accent-warm)" />
      </>
    ),
  },
  carry: {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="90" cy="30" r="6" fill="var(--ui-primary-tint)" />
          <line x1="90" y1="36" x2="90" y2="76" />
          <polyline points="76,114 90,76 104,114" />
          <line x1="76" y1="48" x2="70" y2="82" />
          <line x1="104" y1="48" x2="110" y2="82" />
        </g>
        <rect x="63" y="82" width="14" height="8" rx="2" fill="var(--ui-accent-warm)" />
        <rect x="103" y="82" width="14" height="8" rx="2" fill="var(--ui-accent-warm)" />
      </>
    ),
  },
  "cardio-row": {
    render: () => (
      <>
        <line
          x1="28"
          y1="104"
          x2="152"
          y2="104"
          stroke="var(--ui-border)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="68" cy="52" r="6" fill="var(--ui-primary-tint)" />
          <line x1="72" y1="58" x2="86" y2="94" />
          <polyline points="86,94 116,84 136,102" />
          <line x1="74" y1="68" x2="112" y2="68" />
        </g>
        <circle
          cx="120"
          cy="68"
          r="4"
          fill="var(--ui-accent-warm)"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  walk: {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="90" cy="32" r="6" fill="var(--ui-primary-tint)" />
          <line x1="90" y1="38" x2="88" y2="74" />
          <line x1="88" y1="74" x2="70" y2="112" />
          <line x1="88" y1="74" x2="112" y2="110" />
          <line x1="88" y1="48" x2="70" y2="66" />
        </g>
        <line
          x1="88"
          y1="48"
          x2="108"
          y2="66"
          stroke="var(--ui-accent-warm)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  "mobility-spine": {
    render: () => (
      <>
        {/* Cow dip ghost */}
        <path
          d="M62 72 Q90 92 118 72"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        {/* Cat arch Prussian-cobalt */}
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="52" cy="70" r="6" fill="var(--ui-primary-tint)" />
          <path d="M60 70 Q90 42 120 72" />
          <line x1="62" y1="72" x2="62" y2="114" />
          <line x1="120" y1="72" x2="120" y2="114" />
        </g>
      </>
    ),
  },
  "mobility-open": {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="62" cy="96" r="6" fill="var(--ui-primary-tint)" />
          <line x1="68" y1="102" x2="114" y2="102" />
          <polyline points="114,102 138,92 128,112" />
        </g>
        {/* Thoracic opening arc */}
        <path
          d="M76 98 Q72 54 114 42"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
        <circle cx="116" cy="42" r="3.5" fill="var(--ui-accent-warm)" />
      </>
    ),
  },
  "mobility-stretch": {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="80" cy="58" r="6" fill="var(--ui-primary-tint)" />
          <line x1="84" y1="64" x2="108" y2="90" />
          <polyline points="108,90 64,92 64,114" />
          <line x1="108" y1="90" x2="142" y2="114" />
          <line x1="82" y1="66" x2="56" y2="114" />
        </g>
        <path
          d="M82 64 V28 M77 34 L82 27 L87 34"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
  "mobility-hips": {
    render: () => (
      <>
        <g
          fill="none"
          stroke="var(--ui-primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="90" cy="46" r="6" fill="var(--ui-primary-tint)" />
          <line x1="90" y1="52" x2="90" y2="90" />
          <polyline points="90,90 56,94 52,114" />
          <polyline points="90,90 124,94 132,114" />
        </g>
        <path
          d="M62 80 Q90 66 118 80"
          fill="none"
          stroke="var(--ui-accent-warm)"
          strokeWidth="2"
          strokeDasharray="3 3"
          strokeLinecap="round"
          className="motion-safe:animate-pulse"
        />
      </>
    ),
  },
};

function DefaultCalmPose() {
  return (
    <>
      <g
        fill="none"
        stroke="var(--ui-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="90" cy="38" r="6.5" fill="var(--ui-primary-tint)" />
        <line x1="90" y1="45" x2="90" y2="82" />
        <polyline points="74,112 90,82 106,112" />
      </g>
      <path
        d="M66 60 Q90 48 114 60"
        fill="none"
        stroke="var(--ui-accent-warm)"
        strokeWidth="2"
        strokeLinecap="round"
        className="motion-safe:animate-pulse"
      />
    </>
  );
}

/**
 * Cohesive Le Corbusier Modulor architectural elevation SVG artwork for all 21
 * seeded movement poses + default fallback, honoring prefers-reduced-motion.
 */
export function ExerciseIllustration({
  svgPoseKey,
  titlePl,
  className = "h-24 w-32",
  locale: localeOverride,
}: ExerciseIllustrationProps) {
  const { locale: contextLocale } = useLocale();
  const locale = localeOverride ?? contextLocale;
  const label = getExercisesMessages(locale).media.illustrationAria(titlePl);
  const pose = POSE_MAP[svgPoseKey];

  return (
    <div
      className={`flex items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-2 ${className}`}
    >
      <svg
        viewBox="0 0 180 128"
        role="img"
        aria-label={label}
        data-pose-key={svgPoseKey}
        className="h-full w-full"
      >
        <title>{label}</title>
        <ModulorElevationBackdrop />
        {pose ? pose.render() : <DefaultCalmPose />}
      </svg>
    </div>
  );
}
