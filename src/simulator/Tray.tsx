import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { ComponentToy } from "../artwork/ComponentToy";
import { TOY_SIZE } from "../artwork/measures";
import { dollars } from "./format";
import type { Part } from "./layout";
import { CLICK_WOBBLE, type Point } from "./view";

interface TrayProps {
  parts: Part[];
  canUndo: boolean;
  onAdd: (part: Part) => void;
  /** Called with the point of the window where a part was let go, which may not be on the mat. */
  onDrop: (part: Part, point: Point) => void;
  onUndo: () => void;
}

/** The Components a Learner can add to the design, by clicking them or dragging them onto the mat. */
export function Tray({ parts, canUndo, onAdd, onDrop, onUndo }: TrayProps) {
  /** The press on a part. One that became a drag is kept once it ends, because its click comes after. */
  const press = useRef<{ start: Point; state: "still" | "dragging" | "ended" }>(undefined);
  const [lifted, setLifted] = useState<{ part: Part; at: Point }>();

  const dragging = lifted !== undefined;
  useEffect(() => {
    if (!dragging) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // It backs out of one thing at a time, so nothing else on the page should hear it.
      event.stopPropagation();
      letGo();
    }
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [dragging]);

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    // On a Mac, Control and a click open a menu.
    if (event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = { start: pointOf(event), state: "still" };
  }

  function handlePointerMove(event: PointerEvent, part: Part) {
    if (!press.current || !event.isPrimary) return;
    // The release can go unheard, for example when a menu opens.
    if (event.buttons === 0) return letGo();
    const { start, state } = press.current;
    const at = pointOf(event);
    if (state === "still" && Math.hypot(at.x - start.x, at.y - start.y) > CLICK_WOBBLE) press.current.state = "dragging";
    if (press.current.state === "dragging") setLifted({ part, at });
  }

  function handlePointerUp(event: PointerEvent, part: Part) {
    if (!event.isPrimary) return;
    if (press.current?.state === "dragging") {
      letGo();
      onDrop(part, pointOf(event));
    } else if (press.current?.state === "still") press.current = undefined;
  }

  function letGo() {
    if (press.current) press.current.state = "ended";
    setLifted(undefined);
  }

  function handleClick(event: MouseEvent, part: Part) {
    // A drag also ends in a click, which shouldn't add another. A click from the keyboard has no
    // detail, and counts unless a part is being dragged.
    const state = press.current?.state;
    if (state === "dragging" || (state === "ended" && event.detail > 0)) return;
    onAdd(part);
  }

  return (
    <section className="tray" aria-label="Components to add">
      {parts.map((part) => (
        <button
          key={part.kind}
          className="button tray-part"
          onPointerDown={handlePointerDown}
          onPointerMove={(event) => handlePointerMove(event, part)}
          onPointerUp={(event) => handlePointerUp(event, part)}
          onPointerCancel={(event) => event.isPrimary && letGo()}
          onClick={(event) => handleClick(event, part)}
        >
          <svg viewBox={`-2 0 ${TOY_SIZE + 4} ${TOY_SIZE + 4}`} aria-hidden="true">
            <ComponentToy kind={part.kind} x={0} y={0} />
          </svg>
          <span>Add {part.name.toLowerCase()}</span>
          <span className="tray-note">{dollars(part.cost)}</span>
        </button>
      ))}
      <button className="button tray-undo" aria-disabled={!canUndo} onClick={onUndo}>
        <span>Undo</span>
        {!canUndo && <span className="tray-note">No changes yet</span>}
      </button>
      {lifted && (
        <svg
          className="tray-lifted"
          style={{ left: lifted.at.x - TOY_SIZE / 2, top: lifted.at.y - TOY_SIZE / 2 }}
          aria-hidden="true"
        >
          <ComponentToy kind={lifted.part.kind} x={0} y={0} lifted />
        </svg>
      )}
    </section>
  );
}

const pointOf = (event: PointerEvent): Point => ({ x: event.clientX, y: event.clientY });
