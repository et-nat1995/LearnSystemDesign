import { useLayoutEffect, useState, type RefObject } from "react";
import type { Layout, Position } from "./layout";
import { centre, freeSpot, limitPan, reveal, type Area, type Pan } from "./view";

interface View {
  /** The size of the whole mat, panels included. */
  mat: { width: number; height: number };
  /** The part of the mat that no panel covers. */
  area: Area;
  pan: Pan;
  /** Whether the mat has been moved. Until then, the design stays centred. */
  moved: boolean;
  /** The position last slid to. Panning by hand lets go of it. */
  shown?: Position;
}

const unmeasured: View = {
  mat: { width: 0, height: 0 },
  area: { x: 0, y: 0, width: 0, height: 0 },
  pan: { x: 0, y: 0 },
  moved: false,
};

/**
 * Which part of the mat is on screen. It isn't part of the design, so undo leaves it alone.
 * The clear area is an empty element that the panels leave room for.
 */
export function useView(matRef: RefObject<Element | null>, clearRef: RefObject<Element | null>, layout: Layout) {
  const [view, setView] = useState(unmeasured);
  const { mat, area } = view;
  const positions = Object.values(layout.positions);

  useLayoutEffect(() => {
    function measure() {
      const { x, y, width, height } = matRef.current!.getBoundingClientRect();
      // Hidden, because the window is too narrow.
      if (width === 0) return;
      const mat = { width, height };
      const clear = clearRef.current!.getBoundingClientRect();
      const area = { x: clear.x - x, y: clear.y - y, width: clear.width, height: clear.height };
      setView((before) => {
        // Nothing has been added or moved yet, so the first positions still hold.
        if (!before.moved) return { mat, area, pan: centre(positions, area), moved: false };
        const { mat: oldMat, area: old, shown } = before;
        let { pan } = before;
        // When the window changes, whatever was in the middle stays there. A panel that opens, closes
        // or grows moves nothing, unless it hides what was last shown.
        if (width !== oldMat.width || height !== oldMat.height) {
          pan = {
            x: pan.x + area.x - old.x + (area.width - old.width) / 2,
            y: pan.y + area.y - old.y + (area.height - old.height) / 2,
          };
        }
        return { ...before, mat, area, pan: shown ? reveal(shown, pan, area) : pan };
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(matRef.current!);
    observer.observe(clearRef.current!);
    return () => observer.disconnect();
  }, [matRef, clearRef]);

  // A change to the design or the screen can also take the last Component out of view.
  const pan = limitPan(view.pan, positions, area);

  return {
    pan,
    /** Whether the mat slides to a new pan, instead of following the pointer. */
    sliding: view.shown !== undefined,
    /** Moves the mat with the pointer, as far as the design allows. */
    panTo: (next: Pan) => setView({ mat, area, pan: limitPan(next, positions, area), moved: true }),
    /** Slides the mat just far enough to show a Component at this position. */
    slideTo: (position: Position) =>
      setView({ mat, area, pan: reveal(position, pan, area), shown: position, moved: true }),
    /** A free spot in view, or the nearest one to it. */
    freeSpot: (near: Position) => freeSpot(layout, near, pan, area),
  };
}
