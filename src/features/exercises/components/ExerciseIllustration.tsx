import type { ReactNode } from "react";

type ExerciseIllustrationProps = {
  svgPoseKey: string;
  titlePl: string;
  className?: string;
};

type PoseConfig = {
  render: () => ReactNode;
};

const POSE_MAP: Record<string, PoseConfig> = {
  "chest-press": {
    render: () => (
      <>
        {/* Bench */}
        <line x1="22" y1="68" x2="94" y2="68" className="stroke-border-subtle" strokeWidth="4" strokeLinecap="round" />
        <line x1="34" y1="68" x2="34" y2="78" className="stroke-border-subtle" strokeWidth="3" strokeLinecap="round" />
        <line x1="82" y1="68" x2="82" y2="78" className="stroke-border-subtle" strokeWidth="3" strokeLinecap="round" />
        {/* Reclined figure */}
        <circle cx="34" cy="54" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="40" y1="58" x2="72" y2="60" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="72,60 88,60 92,76" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Ghost lower press */}
        <polyline
          points="48,58 48,46 58,46"
          fill="none"
          className="stroke-clay/45 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Active extended press */}
        <line x1="50" y1="58" x2="50" y2="30" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <rect x="42" y="25" width="16" height="5" rx="2" className="fill-clay/80" />
      </>
    ),
  },
  "chest-fly": {
    render: () => (
      <>
        <line x1="26" y1="70" x2="94" y2="70" className="stroke-border-subtle" strokeWidth="4" strokeLinecap="round" />
        <circle cx="60" cy="55" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="60" y1="61" x2="60" y2="70" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        {/* Open arms ghost */}
        <path
          d="M54,60 Q34,54 24,42 M66,60 Q86,54 96,42"
          fill="none"
          className="stroke-clay/50 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Closed fly arc */}
        <path
          d="M54,60 Q46,38 56,28 M66,60 Q74,38 64,28"
          fill="none"
          className="stroke-sage"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="56" cy="27" r="3" className="fill-clay" />
        <circle cx="64" cy="27" r="3" className="fill-clay" />
      </>
    ),
  },
  pushup: {
    render: () => (
      <>
        <line x1="14" y1="78" x2="106" y2="78" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        {/* Lowered ghost */}
        <line
          x1="28"
          y1="66"
          x2="86"
          y2="74"
          className="stroke-clay/45 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* High plank pushup pose */}
        <circle cx="30" cy="44" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="35" y1="49" x2="92" y2="74" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="38" y1="51" x2="36" y2="76" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  "overhead-press": {
    render: () => (
      <>
        <line x1="20" y1="82" x2="100" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        {/* Standing figure */}
        <circle cx="60" cy="34" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="60" y1="40" x2="60" y2="62" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="52,80 60,62 68,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Shoulder rack ghost */}
        <polyline
          points="44,36 52,44 68,44 76,36"
          fill="none"
          className="stroke-clay/50 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Overhead press arms */}
        <polyline points="44,18 52,43" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <polyline points="76,18 68,43" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <line x1="36" y1="18" x2="84" y2="18" className="stroke-clay" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  row: {
    render: () => (
      <>
        <line x1="18" y1="80" x2="102" y2="80" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        {/* Hinge torso */}
        <circle cx="42" cy="36" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="47" y1="41" x2="74" y2="54" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="74,54 70,79" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <polyline points="74,54 84,79" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        {/* Extended arm ghost */}
        <line
          x1="50"
          y1="44"
          x2="46"
          y2="70"
          className="stroke-clay/50 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Pulled elbow */}
        <polyline points="50,44 64,40 58,56" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="52" y="55" width="12" height="5" rx="2" className="fill-clay" />
      </>
    ),
  },
  "lat-pulldown": {
    render: () => (
      <>
        {/* Top bar */}
        <line x1="34" y1="18" x2="86" y2="18" className="stroke-clay" strokeWidth="3" strokeLinecap="round" />
        <line x1="60" y1="10" x2="60" y2="18" className="stroke-border-subtle" strokeWidth="2" />
        {/* Ghost extended arms */}
        <polyline
          points="38,18 52,44 68,44 82,18"
          fill="none"
          className="stroke-clay/45 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Seated figure */}
        <circle cx="60" cy="40" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="60" y1="46" x2="60" y2="68" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="60,68 78,68 78,82" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Pulled down arms */}
        <polyline points="54,48 42,36 42,26" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="66,48 78,36 78,26" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  squat: {
    render: () => (
      <>
        <line x1="20" y1="82" x2="100" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        {/* Standing ghost */}
        <line
          x1="60"
          y1="26"
          x2="60"
          y2="80"
          className="stroke-clay/40 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Deep calm squat */}
        <circle cx="52" cy="34" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="54" y1="40" x2="68" y2="58" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="68,58 48,64 54,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Forward arms */}
        <line x1="56" y1="44" x2="38" y2="44" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  lunge: {
    render: () => (
      <>
        <line x1="16" y1="82" x2="104" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="58" cy="28" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="58" y1="34" x2="58" y2="56" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        {/* Front & back leg */}
        <polyline points="58,56 40,62 40,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="58,56 76,70 88,76" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="40" cy="48" r="2.5" className="fill-clay motion-safe:animate-pulse" />
      </>
    ),
  },
  hinge: {
    render: () => (
      <>
        <line x1="18" y1="82" x2="102" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        {/* Upright ghost */}
        <line
          x1="64"
          y1="26"
          x2="64"
          y2="80"
          className="stroke-clay/40 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Hip hinge */}
        <circle cx="40" cy="40" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="46" y1="44" x2="72" y2="54" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="72,54 68,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        {/* Arms holding dumbbells close to shins */}
        <line x1="50" y1="46" x2="52" y2="70" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <rect x="46" y="69" width="12" height="5" rx="2" className="fill-clay" />
      </>
    ),
  },
  "glute-bridge": {
    render: () => (
      <>
        <line x1="14" y1="78" x2="106" y2="78" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        {/* Flat mat ghost */}
        <line
          x1="34"
          y1="74"
          x2="68"
          y2="74"
          className="stroke-clay/45 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Elevated bridge */}
        <circle cx="28" cy="70" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <polyline points="34,74 66,54 84,76" fill="none" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="66" cy="54" r="3" className="fill-clay" />
      </>
    ),
  },
  "arm-curl": {
    render: () => (
      <>
        <line x1="26" y1="82" x2="94" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="56" cy="26" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="56" y1="32" x2="56" y2="58" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="50,80 56,58 62,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Lowered arm ghost */}
        <line
          x1="56"
          y1="38"
          x2="70"
          y2="58"
          className="stroke-clay/45 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Curled arm */}
        <polyline points="56,38 66,50 78,38" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="79" cy="36" r="3.5" className="fill-clay" />
      </>
    ),
  },
  "triceps-pushdown": {
    render: () => (
      <>
        <line x1="82" y1="16" x2="82" y2="52" className="stroke-border-subtle" strokeWidth="2" />
        <circle cx="52" cy="26" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="52" y1="32" x2="52" y2="58" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="46,80 52,58 58,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* 90-deg ghost */}
        <polyline
          points="52,38 64,48 76,40"
          fill="none"
          className="stroke-clay/45 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        {/* Extended pushdown */}
        <polyline points="52,38 64,48 70,66" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="65" y1="66" x2="75" y2="66" className="stroke-clay" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  plank: {
    render: () => (
      <>
        <line x1="14" y1="76" x2="106" y2="76" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="28" cy="52" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="34" y1="56" x2="94" y2="72" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="38,58 36,74 46,74" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="62" cy="54" r="2.5" className="fill-clay motion-safe:animate-pulse" />
      </>
    ),
  },
  "dead-bug": {
    render: () => (
      <>
        <line x1="16" y1="76" x2="104" y2="76" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="28" cy="68" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="34" y1="72" x2="74" y2="72" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        {/* Raised arm and opposite bent knee */}
        <line x1="42" y1="70" x2="42" y2="44" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <polyline points="74,72 74,50 92,50" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line
          x1="42"
          y1="70"
          x2="22"
          y2="56"
          className="stroke-clay/50 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  carry: {
    render: () => (
      <>
        <line x1="18" y1="82" x2="102" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="60" cy="24" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="60" y1="30" x2="60" y2="56" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="50,80 60,56 70,80" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="50" y1="36" x2="46" y2="60" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <line x1="70" y1="36" x2="74" y2="60" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <rect x="41" y="59" width="10" height="6" rx="2" className="fill-clay" />
        <rect x="69" y="59" width="10" height="6" rx="2" className="fill-clay" />
      </>
    ),
  },
  "cardio-row": {
    render: () => (
      <>
        <line x1="16" y1="74" x2="104" y2="74" className="stroke-border-subtle" strokeWidth="3" strokeLinecap="round" />
        <circle cx="46" cy="38" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="48" y1="44" x2="58" y2="68" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="58,68 78,60 92,72" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="50" y1="48" x2="74" y2="48" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <circle cx="80" cy="48" r="3" className="fill-clay motion-safe:animate-pulse" />
      </>
    ),
  },
  walk: {
    render: () => (
      <>
        <line x1="18" y1="82" x2="102" y2="82" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="60" cy="24" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="60" y1="30" x2="58" y2="54" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="58,54 46,78" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <polyline points="58,54 74,76" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <line x1="58" y1="36" x2="72" y2="48" className="stroke-clay/70 motion-safe:animate-pulse" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="58" y1="36" x2="46" y2="48" className="stroke-sage" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  "mobility-spine": {
    render: () => (
      <>
        <line x1="16" y1="78" x2="104" y2="78" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="34" cy="48" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        {/* Rounded cat arch */}
        <path d="M40,48 Q60,30 80,50" fill="none" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        {/* Cow dip ghost */}
        <path
          d="M40,50 Q60,62 80,50"
          fill="none"
          className="stroke-clay/50 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <line x1="42" y1="50" x2="42" y2="76" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        <line x1="80" y1="50" x2="80" y2="76" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  "mobility-open": {
    render: () => (
      <>
        <line x1="16" y1="76" x2="104" y2="76" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="42" cy="64" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="48" y1="68" x2="76" y2="68" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="76,68 92,62 86,74" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Opening arm */}
        <path
          d="M52,66 Q48,36 74,28"
          fill="none"
          className="stroke-clay/70 motion-safe:animate-pulse"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="75" cy="28" r="3" className="fill-clay" />
      </>
    ),
  },
  "mobility-stretch": {
    render: () => (
      <>
        <line x1="14" y1="80" x2="106" y2="80" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="52" cy="40" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="56" y1="45" x2="72" y2="62" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        <polyline points="72,62 42,64 42,78" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="72" y1="62" x2="96" y2="78" className="stroke-sage" strokeWidth="3" strokeLinecap="round" />
        {/* Reach up */}
        <line x1="54" y1="45" x2="54" y2="20" className="stroke-clay motion-safe:animate-pulse" strokeWidth="3" strokeLinecap="round" />
        <line x1="54" y1="45" x2="36" y2="78" className="stroke-sage" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  "mobility-hips": {
    render: () => (
      <>
        <line x1="16" y1="78" x2="104" y2="78" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
        <circle cx="60" cy="34" r="6" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
        <line x1="60" y1="40" x2="60" y2="64" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
        {/* 90/90 legs */}
        <polyline points="60,64 38,66 36,78" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="60,64 82,66 88,78" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M42,56 Q60,48 78,56"
          fill="none"
          className="stroke-clay/60 motion-safe:animate-pulse"
          strokeWidth="2"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      </>
    ),
  },
};

function DefaultCalmPose() {
  return (
    <>
      <line x1="20" y1="80" x2="100" y2="80" className="stroke-border-subtle" strokeWidth="2" strokeLinecap="round" />
      <circle cx="60" cy="28" r="7" className="fill-sage/20 stroke-sage" strokeWidth="2.5" />
      <line x1="60" y1="35" x2="60" y2="60" className="stroke-sage" strokeWidth="3.5" strokeLinecap="round" />
      <polyline points="48,78 60,60 72,78" fill="none" className="stroke-sage" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44,44 Q60,36 76,44" fill="none" className="stroke-clay/70 motion-safe:animate-pulse" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

/**
 * Calm dual-pose SVG vector technique illustration honoring prefers-reduced-motion.
 */
export function ExerciseIllustration({
  svgPoseKey,
  titlePl,
  className = "h-24 w-28",
}: ExerciseIllustrationProps) {
  const pose = POSE_MAP[svgPoseKey];

  return (
    <div
      className={`flex items-center justify-center rounded-xl border border-border-subtle bg-subtle/70 p-2 ${className}`}
    >
      <svg
        viewBox="0 0 120 96"
        role="img"
        aria-label={`Ilustracja techniki: ${titlePl}`}
        data-pose-key={svgPoseKey}
        className="h-full w-full"
      >
        <title>{`Ilustracja techniki: ${titlePl}`}</title>
        {pose ? pose.render() : <DefaultCalmPose />}
      </svg>
    </div>
  );
}
