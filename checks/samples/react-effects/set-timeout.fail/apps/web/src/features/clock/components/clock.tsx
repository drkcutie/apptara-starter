export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => setTimeout(onTick, 100)}>tick</button>;
}
