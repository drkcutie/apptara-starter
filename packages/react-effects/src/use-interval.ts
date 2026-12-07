import { useEffect, useEffectEvent } from "react";

export function useInterval(onTick: () => void, delayMs: number): void {
  const tick = useEffectEvent(onTick);
  useEffect(() => {
    const interval = setInterval(() => {
      tick();
    }, delayMs);
    return () => {
      clearInterval(interval);
    };
  }, [delayMs]);
}
