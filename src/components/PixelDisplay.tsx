import { formatZarFromCents } from '../lib/format';

export function PixelAmount({
  cents,
  testId,
}: {
  cents: number;
  testId?: string;
}) {
  return (
    <span className="bb-pixel-num" data-testid={testId}>
      {formatZarFromCents(cents)}
    </span>
  );
}

/** Section / page titles — Silkscreen at readable size. */
export function PixelLabel({ children }: { children: string }) {
  return <span className="bb-pixel-label">{children}</span>;
}

/** Small caps metadata — system sans, not micro Silkscreen. */
export function SansLabel({ children }: { children: string }) {
  return <span className="bb-sans-label">{children}</span>;
}