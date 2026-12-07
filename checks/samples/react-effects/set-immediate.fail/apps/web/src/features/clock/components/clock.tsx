export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => setImmediate(onTick)}>tick</button>;
}
