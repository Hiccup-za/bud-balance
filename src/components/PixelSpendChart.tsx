import { useCallback, useMemo, useRef, useState } from 'react';
import { chartBarHeightPercent, chartMaxCents } from '../lib/chartBars';
import { dotColumnRows } from '../lib/chartDots';
import { formatZarFromCents } from '../lib/format';

const ROWS = 14;
const PIXEL = 3;

type Bucket = { label: string; cents: number };

export function PixelSpendChart({ buckets }: { buckets: Bucket[] }) {
  const max = chartMaxCents(buckets.map((b) => b.cents));
  const [active, setActive] = useState<number | null>(() =>
    buckets.length > 0 ? buckets.length - 1 : null,
  );
  const wrapRef = useRef<HTMLDivElement>(null);

  const columns = useMemo(
    () =>
      buckets.map((b) => ({
        ...b,
        rows: dotColumnRows(b.cents, max, ROWS),
        heightPct: chartBarHeightPercent(b.cents, max),
      })),
    [buckets, max],
  );

  const pickColumn = useCallback(
    (clientX: number) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const idx = Math.floor((x / rect.width) * columns.length);
      if (idx >= 0 && idx < columns.length) setActive(idx);
    },
    [columns.length],
  );

  return (
    <div className="pixel-chart" data-testid="spend-chart">
      {active !== null && columns[active] ? (
        <p className="pixel-chart-value" data-testid="chart-tooltip">
          {formatZarFromCents(columns[active].cents)}
        </p>
      ) : (
        <p className="pixel-chart-value dim">Tap a week</p>
      )}
      <div
        ref={wrapRef}
        className="pixel-chart-grid"
        role="img"
        aria-label="Weekly spend dot chart"
        onPointerDown={(e) => pickColumn(e.clientX)}
        onPointerMove={(e) => {
          if (e.buttons) pickColumn(e.clientX);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setActive((i) => Math.min(columns.length - 1, (i ?? 0) + 1));
          if (e.key === 'ArrowLeft') setActive((i) => Math.max(0, (i ?? 0) - 1));
        }}
        tabIndex={0}
      >
        {columns.map((col, ci) => (
          <div key={`${col.label}-${ci}`} className="pixel-chart-col-wrap">
            <div className="chart-plot pixel-chart-plot" data-testid="chart-plot">
              <div className="pixel-chart-col" aria-hidden>
                {Array.from({ length: ROWS }, (_, row) => {
                  const lit = row >= ROWS - col.rows;
                  const zero = col.cents <= 0;
                  return (
                    <span
                      key={row}
                      className={
                        zero
                          ? 'pixel-chart-dot zero'
                          : lit
                            ? ci === active
                              ? 'pixel-chart-dot lit active'
                              : 'pixel-chart-dot lit'
                            : 'pixel-chart-dot'
                      }
                      style={{ width: PIXEL, height: PIXEL }}
                    />
                  );
                })}
              </div>
              <span
                className={col.cents <= 0 ? 'chart-bar zero chart-bar-probe' : 'chart-bar chart-bar-probe'}
                data-cents={col.cents}
                data-height-pct={col.heightPct}
                style={
                  col.cents <= 0
                    ? undefined
                    : { height: `${col.heightPct}%` }
                }
                aria-hidden
              />
            </div>
            <span className="pixel-chart-label">{col.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}