import { useLayoutEffect, useState, type RefObject } from "react";
import { MAT_CELL } from "../artwork/measures";
import { MAT_COLUMNS, MAT_ROWS, type Spare } from "./layout";

/** Measures how many cells an element has beyond the smallest mat, as it changes size. */
export function useSpare(ref: RefObject<Element | null>): Spare {
  const [spare, setSpare] = useState<Spare>({ columns: 0, rows: 0 });

  useLayoutEffect(() => {
    const eachSide = (pixels: number, cells: number) => Math.max(0, Math.floor((pixels / MAT_CELL - cells) / 2));
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      const next = { columns: eachSide(width, MAT_COLUMNS), rows: eachSide(height, MAT_ROWS) };
      setSpare((now) => (now.columns === next.columns && now.rows === next.rows ? now : next));
    });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ref]);

  return spare;
}
