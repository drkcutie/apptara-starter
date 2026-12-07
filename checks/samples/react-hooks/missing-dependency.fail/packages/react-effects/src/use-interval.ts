import { useEffect } from "react";

export function useInterval(onTick: () => void, delayMs: number): void {
  useEffect(() => {
    const interval = window.setInterval(onTick, delayMs);
    return () => clearInterval(interval);
  }, [delayMs]);
}
