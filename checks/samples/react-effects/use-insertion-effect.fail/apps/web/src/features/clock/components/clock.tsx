import { useInsertionEffect } from "react";

export function Clock() {
  useInsertionEffect(() => {}, []);
  return <p>now</p>;
}
