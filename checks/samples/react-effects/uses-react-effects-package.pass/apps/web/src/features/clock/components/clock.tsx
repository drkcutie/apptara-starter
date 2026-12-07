import { useInterval } from "@repo/react-effects";
import { useState } from "react";

export function Clock() {
  const [ticks, setTicks] = useState(0);
  useInterval(() => setTicks((count) => count + 1), 1000);
  return <p>{ticks}</p>;
}
