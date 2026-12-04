"use client";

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

export function TrendSvgChart({
  points,
  unit,
  ariaLabel,
  emptyMessagePl,
  primarySeriesLabelPl,
  secondarySeriesLabelPl,
  formatValue = defaultFormat,
}: TrendSvgChartProps) {
  if (points.length === 0) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex min-h-44 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-canvas px-4 py-8 text-center text-sm text-muted"
      >
        {emptyMessagePl}
      </div>
    );
  }

  const width = 360;
  const height = 180;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 32;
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
  const span = rawMax - rawMin;
  const padY = span > 0 ? span * 0.15 : Math.max(1, Math.abs(rawMax) * 0.1);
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
  }));

  const primaryLinePath = primaryCoords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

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
    .filter((item): item is { x: number; y: number; val: number } => item !== null);

  const gridTicks = [yMin, (yMin + yMax) / 2, yMax];
  const firstLabel = points[0]?.label ?? "";
  const lastLabel = points[points.length - 1]?.label ?? "";

  return (
    <div className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="h-auto w-full overflow-visible select-none"
      >
        <defs>
          <linearGradient id="forfit-sage-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick, idx) => {
          const y = yForValue(tick);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10"
                className="tabular-nums"
              >
                {formatValue(tick)}
              </text>
            </g>
          );
        })}

        {areaPath ? <path d={areaPath} fill="url(#forfit-sage-area)" /> : null}

        {secondaryCoords.map((c, idx) => (
          <circle
            key={`sec-${idx}`}
            cx={c.x}
            cy={c.y}
            r="3.2"
            fill="var(--accent-warm)"
            fillOpacity="0.7"
          />
        ))}

        {primaryCoords.length >= 2 ? (
          <path
            d={primaryLinePath}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {primaryCoords.map((c, idx) => (
          <circle
            key={c.pt.id ?? idx}
            cx={c.x}
            cy={c.y}
            r={primaryCoords.length === 1 ? "5" : "3.5"}
            fill="var(--bg-surface)"
            stroke="var(--accent-primary)"
            strokeWidth="2.2"
          />
        ))}

        <text
          x={padLeft}
          y={height - 8}
          textAnchor="start"
          fill="var(--text-muted)"
          fontSize="10"
          className="tabular-nums"
        >
          {firstLabel}
        </text>
        {points.length > 1 ? (
          <text
            x={width - padRight}
            y={height - 8}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize="10"
            className="tabular-nums"
          >
            {lastLabel}
          </text>
        ) : null}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full bg-sage"
            aria-hidden="true"
          />
          {primarySeriesLabelPl} ({unit})
        </span>
        {secondarySeriesLabelPl && secondaryCoords.length > 0 ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-clay"
              aria-hidden="true"
            />
            {secondarySeriesLabelPl} ({unit})
          </span>
        ) : null}
      </div>
    </div>
  );
}
