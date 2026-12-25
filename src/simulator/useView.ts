import { useLayoutEffect, useState, type RefObject } from "react";
import type { Layout, Position } from "./layout";
import { centre, freeSpot, limitPan, reveal, type Area, type Pan } from "./view";

interface View {
  /** The part of the mat that nothing covers. For now, all of it. */
  area: Area;
  pan: Pan;
  /** The position last slid to. Panning by hand lets go of it. */
  shown?: Position;
}

const unmeasured: View = { area: { x: 0, y: 0, width: 0, height: 0 }, pan: { x: 0, y: 0 } };

/** Which part of the mat is on screen. It isn't part of the design, so undo leaves it alone. */
export function useView(ref: RefObject<Element | null>, layout: Layout) {
  const [view, setView] = useState(unmeasured);
  const { area } = view;
  const positions = Object.values(layout.positions);

  useLayoutEffect(() => {
    function measure() {
      const { clientWidth: width, clientHeight: height } = ref.current!;
      setView((before) => {
        const area = { x: 0, y: 0, width, height };
        if (before === unmeasured) return { area, pan: centre(positions, area) };
        // Whatever was in the middle stays there, unless that hides what was last shown.
        const { pan, area: old, shown } = before;
        const middle = { x: pan.x + (width - old.width) / 2, y: pan.y + (height - old.height) / 2 };
        return { area, pan: shown ? reveal(shown, middle, area) : middle, shown };
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ref]);

  // A change to the design or the screen can also take the last Component out of view.
  const pan = limitPan(view.pan, positions, area);

  return {
    pan,
    /** Whether the mat slides to a new pan, instead of following the pointer. */
    sliding: view.shown !== undefined,
    /** Moves the mat with the pointer, as far as the design allows. */
    panTo: (next: Pan) => setView({ area, pan: limitPan(next, positions, area) }),
    /** Slides the mat just far enough to show a Component at this position. */
    slideTo: (position: Position) => setView({ area, pan: reveal(position, pan, area), shown: position }),
    /** A free spot in view, or the nearest one to it. */
    freeSpot: (near: Position) => freeSpot(layout, near, pan, area),
  };
}
