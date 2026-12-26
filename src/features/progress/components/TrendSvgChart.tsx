"use client";

import { useId, useState } from "react";
import { FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import { useLocale } from "@/lib/i18n/client";
import { getProgressMessages } from "@/lib/i18n/messages/progress";

export type TrendChartPoint = {
  id: string;
  label: string;
  value: number;
  secondaryValue?: number;
};

type TrendSvgChartProps = {
  points: readonly TrendChartPoint[];
  unit: string;
  ariaLabel: string;
  emptyMessagePl: string;
  primarySeriesLabelPl: string;
  secondarySeriesLabelPl?: string;
  formatValue?: (value: number) => string;
};

function defaultFormat(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * Builds a smooth Catmull-Rom converted to cubic Bezier SVG path
 * for calm topographic elevation curves without overshooting.
 */
function buildSmoothPath(coords: ReadonlyArray<{ x: number; y: number }>): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) {
    const p = coords[0]!;
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  if (coords.length === 2) {
    const [a, b] = coords;
    return `M ${a!.x.toFixed(1)} ${a!.y.toFixed(1)} L ${b!.x.toFixed(1)} ${b!.y.toFixed(1)}`;
  }

  let d = `M ${coords[0]!.x.toFixed(1)} ${coords[0]!.y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)]!;
    const p1 = coords[i]!;
    const p2 = coords[i + 1]!;
    const p3 = coords[Math.min(coords.length - 1, i + 2)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function TrendSvgChart({
  points,
  unit,
  ariaLabel,
  emptyMessagePl,
  primarySeriesLabelPl,
  secondarySeriesLabelPl,
  formatValue = defaultFormat,
}: TrendSvgChartProps) {
  const gradientId = useId();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { locale } = useLocale();
  const t = getProgressMessages(locale);

  if (points.length === 0) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex min-h-48 items-center justify-center rounded-[var(--ui-radius-sm)] border border-dashed border-border-subtle bg-canvas px-5 py-8 text-center text-sm leading-relaxed text-muted"
      >
        {emptyMessagePl}
      </div>
    );
  }

  const activeIdx =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < points.length
      ? selectedIndex
      : points.length - 1;
  const activePoint = points[activeIdx]!;
  const prevPoint = activeIdx > 0 ? points[activeIdx - 1]! : null;
  const stepDelta = prevPoint ? activePoint.value - prevPoint.value : null;

  const width = 560;
  const height = 228;
  const padLeft = 52;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues: number[] = [];
  for (const pt of points) {
    allValues.push(pt.value);
    if (pt.secondaryValue != null && Number.isFinite(pt.secondaryValue)) {
      allValues.push(pt.secondaryValue);
    }
  }

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const peakPrimary = Math.max(...points.map((pt) => pt.value));
  const span = rawMax - rawMin;
  const padY = span > 0 ? span * 0.18 : Math.max(1, Math.abs(rawMax) * 0.12);
  const yMin = Math.max(0, rawMin - padY);
  const yMax = rawMax + padY;
  const yRange = yMax - yMin || 1;

  const xForIndex = (idx: number): number => {
    if (points.length === 1) {
      return padLeft + plotW / 2;
    }
    return padLeft + (idx / (points.length - 1)) * plotW;
  };

  const yForValue = (val: number): number => {
    const ratio = (val - yMin) / yRange;
    return padTop + plotH - ratio * plotH;
  };

  const primaryCoords = points.map((pt, idx) => ({
    x: xForIndex(idx),
    y: yForValue(pt.value),
    pt,
    idx,
  }));

  const primaryLinePath = buildSmoothPath(primaryCoords);
  const firstCoord = primaryCoords[0]!;
  const lastCoord = primaryCoords[primaryCoords.length - 1]!;
  const baselineY = padTop + plotH;
  const areaPath =
    primaryCoords.length >= 2
      ? `${primaryLinePath} L ${lastCoord.x.toFixed(1)} ${baselineY.toFixed(1)} L ${firstCoord.x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : "";

  const secondaryCoords = points
    .map((pt, idx) =>
      pt.secondaryValue != null
        ? {
            x: xForIndex(idx),
            y: yForValue(pt.secondaryValue),
            val: pt.secondaryValue,
          }
        : null
    )
    .filter(
      (item): item is { x: number; y: number; val: number } => item !== null
    );

  const peakY = yForValue(peakPrimary);
  const gridTicks = [yMin, (yMin + yMax) / 2, yMax];
  const firstLabel = points[0]?.label ?? "";
  const midLabel =
    points.length >= 3 ? points[Math.floor(points.length / 2)]?.label ?? "" : "";
  const lastLabel = points[points.length - 1]?.label ?? "";

  const activeCoord = primaryCoords[activeIdx]!;

  return (
    <div className="flex flex-col gap-3">
      {/* Interactive architectural inspector strip */}
      <div
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ui-radius-sm)] border border-hairline border-l-[3px] border-l-brass bg-canvas px-3.5 py-2.5 text-sm"
      >
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted tabular-nums">
            {activePoint.label}
          </span>
          <span className="font-mono text-base font-bold text-primary tabular-nums">
            {formatValue(activePoint.value)} {unit}
          </span>
          {stepDelta !== null ? (
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                stepDelta >= 0 ? "text-status-ok" : "text-terracotta"
              }`}
            >
              {stepDelta >= 0 ? "+" : ""}
              {formatValue(stepDelta)} {unit}
            </span>
          ) : null}
          {activePoint.secondaryValue != null ? (
            <span className="font-mono text-xs text-muted tabular-nums">
              · {secondarySeriesLabelPl ?? t.chart.defaultSecondaryLabel}:{" "}
              {formatValue(activePoint.secondaryValue)} {unit}
            </span>
          ) : null}
        </div>
        <span className="font-mono text-[11px] text-muted">
          {t.chart.inspectHint}
        </span>
      </div>

      {/* Topographic elevation canvas */}
      <div className="overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas/70 px-2 py-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ariaLabel}
          className="block h-auto w-full overflow-visible select-none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--ui-viz-1)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--ui-viz-1)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal architectural datum gridlines */}
          {gridTicks.map((tick, idx) => {
            const y = yForValue(tick);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--ui-viz-6)"
                  strokeOpacity="0.28"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--ui-viz-6)"
                  fontSize="11"
                  className="font-mono tabular-nums"
                >
                  {formatValue(tick)}
                </text>
              </g>
            );
          })}

          {/* Dashed brushed-brass PR / peak elevation line */}
          {points.length >= 2 ? (
            <g>
              <line
                x1={padLeft}
                y1={peakY}
                x2={width - padRight}
                y2={peakY}
                stroke="var(--ui-viz-5)"
                strokeDasharray="5 4"
                strokeWidth="1.25"
                strokeOpacity="0.85"
              />
              <text
                x={padLeft + 4}
                y={Math.max(12, peakY - 8)}
                textAnchor="start"
                fill="var(--ui-viz-5)"
                fontSize="10"
                className="font-mono font-semibold tabular-nums"
              >
                PR {formatValue(peakPrimary)} {unit}
              </text>
            </g>
          ) : null}

          {/* Topographic area wash */}
          {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}

          {/* Vertical hairline guide for active inspected point */}
          <line
            x1={activeCoord.x}
            y1={padTop}
            x2={activeCoord.x}
            y2={baselineY}
            stroke="var(--ui-viz-5)"
            strokeOpacity="0.45"
            strokeDasharray="2 3"
            strokeWidth="1"
          />

          {/* Secondary raw measurements (terracotta diamonds for colorblind distinction) */}
          {secondaryCoords.map((c, idx) => (
            <rect
              key={`sec-${idx}`}
              x={c.x - 3.2}
              y={c.y - 3.2}
              width="6.4"
              height="6.4"
              transform={`rotate(45 ${c.x} ${c.y})`}
              fill="var(--ui-viz-2)"
              fillOpacity="0.82"
            />
          ))}

          {/* Primary topographic curve */}
          {primaryCoords.length >= 2 ? (
            <path
              d={primaryLinePath}
              fill="none"
              stroke="var(--ui-viz-1)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {/* Visual nodes (pointer hover/click for desktop; keyboard & mobile use min-h-11 buttons below) */}
          {primaryCoords.map((c) => {
            const isSelected = c.idx === activeIdx;
            return (
              <g
                key={c.pt.id ?? c.idx}
                onClick={() => setSelectedIndex(c.idx)}
                onMouseEnter={() => setSelectedIndex(c.idx)}
                className="cursor-pointer"
              >
                <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
                {isSelected ? (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="7.5"
                    fill="var(--ui-viz-1)"
                    fillOpacity="0.18"
                  />
                ) : null}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? "4.8" : primaryCoords.length === 1 ? "5.2" : "3.6"}
                  fill="var(--ui-surface)"
                  stroke={isSelected ? "var(--ui-viz-5)" : "var(--ui-viz-1)"}
                  strokeWidth={isSelected ? "2.6" : "2.2"}
                />
              </g>
            );
          })}

          {/* Baseline architectural axis */}
          <line
            x1={padLeft}
            y1={baselineY}
            x2={width - padRight}
            y2={baselineY}
            stroke="var(--ui-viz-6)"
            strokeOpacity="0.4"
            strokeWidth="1"
          />

          {/* X-axis date ticks */}
          <text
            x={padLeft}
            y={height - 10}
            textAnchor="start"
            fill="var(--ui-viz-6)"
            fontSize="11"
            className="font-mono tabular-nums"
          >
            {firstLabel}
          </text>
          {midLabel ? (
            <text
              x={padLeft + plotW / 2}
              y={height - 10}
              textAnchor="middle"
              fill="var(--ui-viz-6)"
              fontSize="11"
              className="font-mono tabular-nums"
            >
              {midLabel}
            </text>
          ) : null}
          {points.length > 1 ? (
            <text
              x={width - padRight}
              y={height - 10}
              textAnchor="end"
              fill="var(--ui-viz-6)"
              fontSize="11"
              className="font-mono tabular-nums"
            >
              {lastLabel}
            </text>
          ) : null}
        </svg>
      </div>

      {/* Accessible >=44px point selector buttons for mobile & keyboard */}
      <div
        role="group"
        aria-label={t.chart.pointSelectorAriaLabel}
        className="flex flex-wrap gap-2"
      >
        {primaryCoords.map((c) => {
          const isSelected = c.idx === activeIdx;
          return (
            <button
              key={`btn-${c.pt.id ?? c.idx}`}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${c.pt.label}: ${formatValue(c.pt.value)} ${unit}`}
              onClick={() => setSelectedIndex(c.idx)}
              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border px-3 font-mono text-xs tabular-nums transition-colors ${
                isSelected
                  ? "border-brass bg-accent-soft font-semibold text-primary"
                  : "border-hairline bg-canvas text-muted hover:border-brass hover:text-ink"
              } ${FOCUS_RING_CLASS}`}
            >
              {c.pt.label}
            </button>
          );
        })}
      </div>

      {/* Legend with shape & stroke cues */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span
              className="inline-block h-0.5 w-4 rounded-full bg-viz-1"
              aria-hidden="true"
            />
            {primarySeriesLabelPl} ({unit})
          </span>
          {secondarySeriesLabelPl && secondaryCoords.length > 0 ? (
            <span className="inline-flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 rotate-45 bg-viz-2"
                aria-hidden="true"
              />
              {secondarySeriesLabelPl} ({unit})
            </span>
          ) : null}
          {points.length >= 2 ? (
            <span className="inline-flex items-center gap-2">
              <span
                className="inline-block w-4 border-t-2 border-dashed border-viz-5"
                aria-hidden="true"
              />
              {t.chart.prLevel}
            </span>
          ) : null}
        </div>
        <span className="tabular-nums">
          {t.chart.pointsCount(points.length)}
        </span>
      </div>
    </div>
  );
}
