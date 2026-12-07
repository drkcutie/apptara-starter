export function Clock({ onTick }: { onTick: () => void }) {
  return <button onClick={() => globalThis["setTimeout"](onTick, 100)}>tick</button>;
}
