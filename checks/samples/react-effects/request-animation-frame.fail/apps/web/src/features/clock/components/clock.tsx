export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => requestAnimationFrame(onTick)}>tick</button>;
}
