const url = "https://example.com/a";
const pattern = /\/\/ not a comment/;
const template = `/* ${url} */ // still text`;

export function Greeting() {
  return (
    <p title="// text">
      {template} {pattern.source} // shown to users
    </p>
  );
}
