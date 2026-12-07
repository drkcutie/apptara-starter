import * as React from "react";

export function Clock() {
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    setWidth(100);
  }, []);
  return <p>{width}</p>;
}
