import { useEffect, useState } from "react";
import { isLayout, type Layout } from "./layout";

/**
 * Holds a design and the ones before it, so that changes can be undone. They are kept until the
 * tab closes, so leaving the screen or reloading loses nothing.
 */
export function useHistory(initial: Layout, key: string) {
  const [layouts, setLayouts] = useState(() => loadKept(initial, key) ?? [initial]);

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(layouts));
    } catch {
      // Storage is blocked or full. The design still lasts until the Learner leaves the screen.
    }
  }, [key, layouts]);

  return {
    value: layouts.at(-1)!,
    previous: layouts.at(-2),
    change: (next: Layout) => setLayouts([...layouts, next]),
    undo: () => setLayouts(layouts.slice(0, -1)),
  };
}

/** Returns nothing if no design was kept, or it began from one that has since been changed. */
function loadKept(initial: Layout, key: string): Layout[] | undefined {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (!Array.isArray(kept) || !kept.every(isLayout)) return undefined;
    return JSON.stringify(kept[0]) === JSON.stringify(initial) ? kept : undefined;
  } catch {
    return undefined;
  }
}
