import { chartBarHeightPercent, chartMaxCents } from '../lib/chartBars';
import { formatZarFromCents } from '../lib/format';

export function SpendChart({
  buckets,
}: {
  buckets: { label: string; cents: number }[];
}) {
  const max = chartMaxCents(buckets.map((b) => b.cents));

  return (
    <div className="chart" data-testid="spend-chart">
      {buckets.map((b) => {
        const heightPct = chartBarHeightPercent(b.cents, max);
        const zero = b.cents <= 0;
        return (
          <div key={b.label} className="chart-bar-wrap">
            <div className="chart-plot" data-testid="chart-plot">
              <div
                className={zero ? 'chart-bar zero' : 'chart-bar'}
                style={zero ? undefined : { height: `${heightPct}%` }}
                title={`${b.label}: ${formatZarFromCents(b.cents)}`}
                data-cents={b.cents}
                data-height-pct={heightPct}
              />
            </div>
            <span className="chart-label">{b.label}</span>
          </div>
        );
      })}
    </div>
  );
}