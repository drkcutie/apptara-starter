export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => queueMicrotask(onTick)}>tick</button>;
}
