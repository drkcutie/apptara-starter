import { useEffectEvent } from "react";

export function Clock({ onTick }: { onTick: () => void }) {
  const tick = useEffectEvent(onTick);
  return <button onClick={tick}>tick</button>;
}
