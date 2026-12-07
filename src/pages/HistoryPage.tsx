import { useMemo, useState } from 'react';
import { PixelSpendChart } from '../components/PixelSpendChart';
import { SansLabel } from '../components/PixelDisplay';
import { formatDate, formatDateTime, formatZarFromCents } from '../lib/format';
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

  const grouped = useMemo(() => groupTimelineByDay(timeline), [timeline]);

  return (
    <div className="page page--flush" data-testid="page-history">
      <header className="page-header">
        <h1 className="page-title">History</h1>
      </header>

      <section className="history-hero" data-testid="history-chart-hero">
        <div className="row spread" style={{ padding: '0 4px' }}>
          <SansLabel>Spend</SansLabel>
          <ChartModeToggle chartMode={chartMode} setChartMode={setChartMode} />
        </div>
        <PixelSpendChart buckets={chartBuckets} />
      </section>

      {timeline.length === 0 ? (
        <section className="empty-state">
          <div className="empty-state__icon" aria-hidden>
            <svg width="48" height="48" viewBox="0 0 16 16">
              <path
                d="M5 5 V9 H9 M5 14 H11 M5 17 H8"
                fill="none"
                stroke="var(--bb-accent)"
                strokeWidth="2"
                shapeRendering="crispEdges"
              />
            </svg>
          </div>
          <h2>No history yet</h2>
          <p>Purchases and sessions show up here as you log them.</p>
        </section>
      ) : (
        <section className="bb-group" data-testid="history-timeline">
          <h2 className="bb-group-title">Timeline</h2>
          {grouped.map(([day, items]) => (
            <div key={day}>
              <div className="timeline-day-header" data-testid="timeline-day">
                {day}
              </div>
              {items.map((item) => (
                <div key={`${item.kind}-${item.id}`} className="timeline-row">
                  <div className="timeline-row-main">
                    <span className="timeline-row-kind">
                      {item.kind === 'purchase' ? 'Purchase' : 'Session'}
                    </span>
                    <span className="timeline-row-title">
                      {item.kind === 'purchase' ? item.label : item.stashName}
                    </span>
                    <span className="timeline-row-time">{formatDateTime(item.at)}</span>
                  </div>
                  {item.kind === 'purchase' ? (
                    <span className="timeline-row-amount">
                      {formatZarFromCents(item.cents)}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </section>
      )}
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

function groupTimelineByDay(items: TimelineItem[]): [string, TimelineItem[]][] {
  const map = new Map<string, TimelineItem[]>();
  for (const item of items) {
    const day = formatDate(item.at);
    const list = map.get(day) ?? [];
    list.push(item);
    map.set(day, list);
  }
  return [...map.entries()];
}
