import { useState } from "react";

export function Clock({ isVisible }: { isVisible: boolean }) {
  if (!isVisible) {
    return null;
  }
  const [ticks] = useState(0);
  return <p>{ticks}</p>;
}
