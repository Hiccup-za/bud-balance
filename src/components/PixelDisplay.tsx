import { formatZarFromCents } from '../lib/format';

export function PixelAmount({
  cents,
  testId,
  className = 'bb-pixel-num',
}: {
  cents: number;
  testId?: string;
  className?: string;
}) {
  return (
    <span className={className} data-testid={testId}>
      {formatZarFromCents(cents)}
    </span>
  );
}

export function HeroAmount({
  cents,
  testId,
}: {
  cents: number;
  testId?: string;
}) {
  return (
    <p className="bb-hero-amount" data-testid={testId}>
      {formatZarFromCents(cents)}
    </p>
  );
}

/** Silkscreen at 12px minimum — section tags only. */
export function PixelLabel({ children }: { children: string }) {
  return <span className="bb-pixel-label">{children}</span>;
}

export function SansLabel({ children }: { children: string }) {
  return <span className="bb-sans-label">{children}</span>;
}