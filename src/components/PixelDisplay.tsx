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

export function PixelLabel({ children }: { children: string }) {
  return <span className="bb-pixel-label">{children}</span>;
}