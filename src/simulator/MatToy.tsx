import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { ComponentToy, stateLabels } from "../artwork/ComponentToy";
import { MAT_CELL, TOY_AREA } from "../artwork/measures";
import type { Component, ComponentSnapshot } from "../engine/simulate";
import type { Position } from "./layout";
import { cellNear, cornerOf, type Pan } from "./view";

export interface ToyActions {
  onChoose: (id: string) => void;
  /** Moves one step on the keyboard. */
  onStep: (id: string, step: Position) => void;
  onStartConnect: (id: string) => void;
  onRemove: (id: string) => void;
}

interface MatToyProps extends ToyActions {
  component: Component;
  position: Position;
  pan: Pan;
  measured: ComponentSnapshot | undefined;
  /** Names of the Components it sends requests to. */
  sendsTo: string[];
  selected: boolean;
  lifted: boolean;
  /** Called when it gets focus, unless a press gave it. */
  onFocus: () => void;
  onDrag: (position: Position) => void;
  onDrop: (position: Position) => void;
  onDragCancel: () => void;
}

const steps: Record<string, Position> = {
  ArrowLeft: { column: -1, row: 0 },
  ArrowRight: { column: 1, row: 0 },
  ArrowUp: { column: 0, row: -1 },
  ArrowDown: { column: 0, row: 1 },
};

/** A Component on the mat that can be chosen, dragged and moved with the keyboard. */
export function MatToy(props: MatToyProps) {
  const { component, position, pan, measured, sendsTo, selected, lifted } = props;
  const { onChoose, onStep, onStartConnect, onRemove, onFocus, onDrag, onDrop, onDragCancel } = props;
  const { id, kind, name } = component;
  /** What to subtract from the pointer to get the Component's corner, and the position it started at. */
  const pressed = useRef<{ x: number; y: number; from: Position }>(undefined);
  /** Where the last press has dragged it to, if it moved. */
  const dragged = useRef<Position>(undefined);

  function handlePointerDown(event: PointerEvent<SVGGElement>) {
    // The mat would take it as a press on an empty spot.
    event.stopPropagation();
    // On a Mac, Control and a click open a menu.
    if (event.button !== 0 || event.ctrlKey) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const corner = cornerOf(position, pan);
    pressed.current = { x: event.clientX - corner.x, y: event.clientY - corner.y, from: position };
    dragged.current = undefined;
  }

  function handlePointerMove(event: PointerEvent) {
    if (!pressed.current) return;
    // The release can go unheard, for example when a menu opens.
    if (event.buttons === 0) return handlePointerCancel();
    const { x, y, from } = pressed.current;
    const last = dragged.current ?? from;
    const next = cellNear({ x: event.clientX - x, y: event.clientY - y }, pan);
    if (next.column === last.column && next.row === last.row) return;
    dragged.current = next;
    onDrag(next);
  }

  function handlePointerUp() {
    if (pressed.current && dragged.current) onDrop(dragged.current);
    pressed.current = undefined;
  }

  function handlePointerCancel() {
    pressed.current = undefined;
    onDragCancel();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const step = steps[event.key];
    if (step) onStep(id, step);
    else if (event.key === "Enter" || event.key === " ") onChoose(id);
    else if (event.key === "Delete" || event.key === "Backspace") onRemove(id);
    else if (event.key.toLowerCase() === "c") onStartConnect(id);
    else return;
    event.preventDefault();
  }

  return (
    <g
      id={toyElementId(id)}
      className="mat-toy"
      role="button"
      tabIndex={0}
      aria-label={measured ? `${name}: ${stateLabels[measured.state]}` : name}
      aria-description={sendsTo.length > 0 ? `Sends requests to ${sendsTo.join(", ")}` : undefined}
      aria-pressed={selected}
      // Sliding the mat during a press would pull the Component from under the pointer.
      onFocus={() => !pressed.current && onFocus()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      // A drag also ends in a click, which shouldn't choose anything.
      onClick={() => !dragged.current && onChoose(id)}
      onKeyDown={handleKeyDown}
    >
      <g transform={`translate(${position.column * MAT_CELL} ${position.row * MAT_CELL})`}>
        <rect className="mat-toy-ring" {...TOY_AREA} />
        <ComponentToy
          kind={kind}
          name={name}
          x={0}
          y={0}
          state={measured?.state}
          load={measured?.load}
          lifted={lifted}
        />
      </g>
    </g>
  );
}

export const toyElementId = (id: string) => `toy-${id}`;
