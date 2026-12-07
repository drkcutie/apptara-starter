export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => requestIdleCallback(onTick)}>tick</button>;
}
