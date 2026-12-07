export function NoteTitles({ titles }: { titles: string[] }) {
  return (
    <ul>
      {titles.map((title) => (
        <li key={Math.random()}>{title}</li>
      ))}
    </ul>
  );
}
