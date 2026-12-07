export function Dialog({ text }: { text: string }) {
  return <div className="fixed z-[999]">{text}</div>;
}
