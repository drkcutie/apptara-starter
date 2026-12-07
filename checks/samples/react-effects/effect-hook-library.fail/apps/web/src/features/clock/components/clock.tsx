import { useInterval } from "usehooks-ts";

export function Clock({ onTick }: { onTick: () => void }) {
  useInterval(onTick, 1000);
  return <p>now</p>;
}
