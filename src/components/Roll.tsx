/** Text that rolls in whenever its value changes. */
export function Roll({ value, className, testId }: { value: string | number; className?: string; testId?: string }) {
  return (
    <span className="roll-wrap" data-testid={testId}>
      <span key={String(value)} className={`roll ${className ?? ''}`}>
        {value}
      </span>
    </span>
  );
}
