import { ComponentToy } from "../artwork/ComponentToy";
import { TOY_SIZE } from "../artwork/measures";
import { dollars } from "./format";
import type { Part } from "./layout";

interface TrayProps {
  parts: Part[];
  canUndo: boolean;
  onAdd: (part: Part) => void;
  onUndo: () => void;
}

/** The Components a Learner can add to the design. */
export function Tray({ parts, canUndo, onAdd, onUndo }: TrayProps) {
  return (
    <section className="tray" aria-label="Components to add">
      {parts.map((part) => (
        <button key={part.kind} className="button tray-part" onClick={() => onAdd(part)}>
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
    </section>
  );
}
