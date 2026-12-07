import useMount from "react-use/lib/useMount";

export function Clock({ onMount }: { onMount: () => void }) {
  useMount(onMount);
  return <p>now</p>;
}
