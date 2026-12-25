import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { connectionProblem, inSentence } from "../engine/rules";
import type { Connection } from "../engine/simulate";
import { add, connect, disconnect, fits, move, nextFree, remove, type Layout, type Part, type Position, type Spare } from "./layout";
import { toyElementId } from "./MatToy";
import { useHistory } from "./useHistory";
import type { usePlayback } from "./usePlayback";

const NOTICE_SECONDS = 3;

/** Everything the Learner can do to a design, and what to tell them about it. */
export function useDesignEditor(
  initial: Layout,
  { elapsed, status, pause, reset }: ReturnType<typeof usePlayback>,
  matRef: RefObject<HTMLElement | null>,
  spare: Spare,
) {
  const { value: layout, previous, change, undo } = useHistory(initial);
  const { design, positions } = layout;
  const [selectedId, setSelectedId] = useState<string>();
  const [connectingId, setConnectingId] = useState<string>();
  const [notice, setNotice] = useState<{ text: string; at: number }>();

  // An edit can take away whatever had focus. Keep focus nearby, so shortcuts still work.
  const shown = useRef(layout);
  useEffect(() => {
    if (shown.current !== layout && document.activeElement === document.body) matRef.current?.focus();
    shown.current = layout;
  }, [layout, matRef]);

  const componentOf = (id: string) => design.components.find((c) => c.id === id)!;
  const nameOf = (id: string) => inSentence(componentOf(id).name);
  const notify = (text: string) => setNotice({ text, at: elapsed });

  function edit(next: Layout) {
    change(next);
    showing(next);
  }

  function showing(next: Layout) {
    setNotice(undefined);
    setConnectingId(undefined);
    // Results belong to the design that was run. Moving a Component keeps them.
    if (next.design !== design) reset();
  }

  function addPart(part: Part) {
    const added = add(layout, part, spare);
    if (!added) return notify("There's no room left on the mat. Move or remove a component first.");
    edit(added.layout);
    setSelectedId(added.id);
    notify(`Added ${inSentence(added.name)}.`);
  }

  function removeComponent(id: string) {
    if (componentOf(id).kind === "client") return notify("The clients have to stay, because they send the traffic.");
    edit(remove(layout, id));
    notify(`Removed ${nameOf(id)}.`);
  }

  function startConnecting(id: string) {
    pause();
    setSelectedId(id);
    setConnectingId(id);
    notify(`Choose a component for ${nameOf(id)} to send requests to, or press Escape to cancel.`);
    document.getElementById(toyElementId(id))?.focus();
  }

  function cancelConnecting() {
    setConnectingId(undefined);
    setNotice(undefined);
  }

  /** Selects a Component, or connects to it if a connection has been started. */
  function choose(id: string) {
    if (connectingId === undefined) return setSelectedId(id);
    const connection = { from: connectingId, to: id };
    const refusal = connectionProblem(design, connection);
    setConnectingId(undefined);
    if (!refusal) edit(connect(layout, connection));
    notify(refusal ?? `Connected ${nameOf(connectingId)} to ${nameOf(id)}.`);
  }

  function removeConnection(connection: Connection) {
    edit(disconnect(layout, connection));
    notify(`Disconnected ${nameOf(connection.from)} from ${nameOf(connection.to)}.`);
  }

  function moveTo(id: string, position: Position) {
    if (connectingId !== undefined) return;
    setSelectedId(id);
    const { column, row } = positions[id]!;
    if (position.column === column && position.row === row) return;
    if (!fits(layout, position, id)) return notify("Leave some space between components.");
    edit(move(layout, id, position));
  }

  function step(id: string, direction: Position) {
    if (connectingId !== undefined) return;
    const position = nextFree(layout, id, direction, spare);
    if (position) moveTo(id, position);
    else notify("There's no room to move it that way. Move another component first.");
  }

  function undoLast() {
    if (!previous) return;
    undo();
    showing(previous);
    notify("Undid the last change.");
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && connectingId !== undefined) cancelConnecting();
    if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undoLast();
    }
  }

  // Time stands still unless a run is playing, so only then does a notice run out.
  const lasts = status === "finished" ? 0 : NOTICE_SECONDS;
  return {
    layout,
    selected: design.components.find((c) => c.id === selectedId),
    connecting: connectingId !== undefined,
    /** What the last change did, or why it was refused. */
    notice: notice && elapsed - notice.at <= lasts ? notice.text : undefined,
    canUndo: previous !== undefined,
    addPart,
    removeComponent,
    startConnecting,
    cancelConnecting,
    choose,
    removeConnection,
    moveTo,
    step,
    undoLast,
    handleKeyDown,
  };
}
