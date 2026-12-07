import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useInterval } from "./index";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("calls the callback once per elapsed delay", () => {
  const onTick = vi.fn();
  renderHook(() => {
    useInterval(onTick, 1000);
  });

  vi.advanceTimersByTime(3500);

  expect(onTick).toHaveBeenCalledTimes(3);
});

test("stops calling the callback after unmount", () => {
  const onTick = vi.fn();
  const { unmount } = renderHook(() => {
    useInterval(onTick, 1000);
  });

  unmount();
  vi.advanceTimersByTime(5000);

  expect(onTick).not.toHaveBeenCalled();
});

test("calls the latest callback without restarting the interval", () => {
  const firstTick = vi.fn();
  const latestTick = vi.fn();
  const { rerender } = renderHook(
    ({ onTick }) => {
      useInterval(onTick, 1000);
    },
    {
      initialProps: { onTick: firstTick },
    },
  );

  vi.advanceTimersByTime(600);
  rerender({ onTick: latestTick });
  vi.advanceTimersByTime(400);

  expect(firstTick).not.toHaveBeenCalled();
  expect(latestTick).toHaveBeenCalledTimes(1);
});
