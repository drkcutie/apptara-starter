declare namespace JSX {
  type Element = { readonly type: string };
  interface IntrinsicElements {
    [element: string]: Record<string, unknown>;
  }
}
