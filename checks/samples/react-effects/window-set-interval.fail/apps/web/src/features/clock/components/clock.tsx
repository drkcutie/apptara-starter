export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => window.setInterval(onTick, 100)}>tick</button>;
}
