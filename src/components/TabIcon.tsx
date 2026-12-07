type IconName = 'home' | 'stashes' | 'history' | 'settings';

export function TabIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    home: 'M4 11 L8 7 L12 11 V17 H4 Z M6 11 H10 V15 H6 Z',
    stashes: 'M4 6 H12 V8 H4 Z M4 10 H12 V12 H4 Z M4 14 H9 V16 H4 Z',
    history: 'M5 5 V9 H9 M5 14 H11 M5 17 H8',
    settings: 'M8 4 L9 6 L11 6 L10 8 L11 10 L9 9 L8 11 L7 9 L5 10 L6 8 L5 6 L7 6 Z',
  };
  return (
    <svg width="24" height="24" viewBox="0 0 16 16" aria-hidden>
      <path
        d={paths[name]}
        fill="currentColor"
        shapeRendering="crispEdges"
      />
    </svg>
  );
}