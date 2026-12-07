import { useMemo, useState } from 'react';
import { PixelSpendChart } from '../components/PixelSpendChart';
import { PixelLabel } from '../components/PixelDisplay';
import { formatDateTime, formatZarFromCents } from '../lib/format';
import { spendBucketsByMonth, spendBucketsByWeek } from '../lib/spend';
import { useData } from '../store/DataContext';

type TimelineItem =
  | { kind: 'purchase'; at: string; label: string; cents: number; id: string }
  | { kind: 'session'; at: string; label: string; id: string; stashName: string };

export function HistoryPage() {
  const { data } = useData();
  const [chartMode, setChartMode] = useState<'week' | 'month'>('week');

  const now = useMemo(() => new Date(), []);

  const chartBuckets =
    chartMode === 'week'
      ? spendBucketsByWeek(data.stashes, 8, now)
      : spendBucketsByMonth(data.stashes, 6, now);

  const timeline = useMemo(() => {
    const items: TimelineItem[] = [];
    const stashNames = Object.fromEntries(data.stashes.map((s) => [s.id, s.name]));
    for (const s of data.stashes) {
      items.push({
        kind: 'purchase',
        at: s.purchasedAt,
        label: s.name,
        cents: s.priceCents,
        id: s.id,
      });
    }
    for (const s of data.sessions) {
      items.push({
        kind: 'session',
        at: s.at,
        label: stashNames[s.stashId] ?? 'Unknown stash',
        id: s.id,
        stashName: stashNames[s.stashId] ?? 'Unknown',
      });
    }
    return items.sort((a, b) => b.at.localeCompare(a.at));
  }, [data]);

  return (
    <div className="page" data-testid="page-history">
      <header className="page-header">
        <PixelLabel>History</PixelLabel>
      </header>

      <section className="bb-card">
        <div className="row spread">
          <PixelLabel>Spend chart</PixelLabel>
          <ChartModeToggle chartMode={chartMode} setChartMode={setChartMode} />
        </div>
        <PixelSpendChart buckets={chartBuckets} />
      </section>

      <section className="bb-card">
        <PixelLabel>Timeline</PixelLabel>
        <ul className="timeline" data-testid="history-timeline">
          {timeline.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <span className="timeline-kind">
                {item.kind === 'purchase' ? 'Purchase' : 'Session'}
              </span>
              <span className="timeline-title">
                {item.kind === 'purchase' ? item.label : item.stashName}
              </span>
              <span className="timeline-meta">{formatDateTime(item.at)}</span>
              {item.kind === 'purchase' ? (
                <span className="timeline-amount">{formatZarFromCents(item.cents)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ChartModeToggle({
  chartMode,
  setChartMode,
}: {
  chartMode: 'week' | 'month';
  setChartMode: (m: 'week' | 'month') => void;
}) {
  return (
    <div className="seg" role="tablist" aria-label="Chart range">
      <button
        type="button"
        className={chartMode === 'week' ? 'seg active' : 'seg'}
        onClick={() => setChartMode('week')}
      >
        Week
      </button>
      <button
        type="button"
        className={chartMode === 'month' ? 'seg active' : 'seg'}
        onClick={() => setChartMode('month')}
      >
        Month
      </button>
    </div>
  );
}