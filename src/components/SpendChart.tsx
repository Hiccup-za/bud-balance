import { formatZarFromCents } from '../lib/format';

export function SpendChart({
  buckets,
}: {
  buckets: { label: string; cents: number }[];
}) {
  const max = Math.max(...buckets.map((b) => b.cents), 1);

  return (
    <div className="chart" data-testid="spend-chart">
      {buckets.map((b) => (
        <div key={b.label} className="chart-bar-wrap">
          <div
            className="chart-bar"
            style={{ height: `${Math.max(4, (b.cents / max) * 100)}%` }}
            title={`${b.label}: ${formatZarFromCents(b.cents)}`}
          />
          <span className="chart-label">{b.label}</span>
        </div>
      ))}
    </div>
  );
}