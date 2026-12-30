import { useEffect, useRef, useState, type RefObject } from "react";
import { connectionProblem, inSentence } from "../engine/rules";
import type { Connection } from "../engine/simulate";
import { add, placeNear, connect, disconnect, fits, move, nextFree, remove, setTimeToLive, type Layout, type Part, type Position } from "./layout";
import { seconds } from "./format";
import { toyElementId } from "./MatToy";
import { useHistory } from "./useHistory";
import type { usePlayback } from "./usePlayback";
import { useView } from "./useView";
import type { Point } from "./view";

const NOTICE_SECONDS = 3;
const TOO_CLOSE = "Leave some space between components.";

/** Everything the Learner can do to a design, and what to tell them about it. */
export function useDesignEditor(
  initial: Layout,
  keepAs: string,
  { elapsed, status, pause, reset }: ReturnType<typeof usePlayback>,
  matRef: RefObject<HTMLElement | null>,
  clearRef: RefObject<HTMLElement | null>,
) {
  const { value: layout, previous, change, undo } = useHistory(initial, keepAs);
  const { design, positions } = layout;
  const view = useView(matRef, clearRef, layout);
  const [selectedId, setSelectedId] = useState<string>();
  const [connectingId, setConnectingId] = useState<string>();
  const [notice, setNotice] = useState<{ text: string; at: number }>();

  // An edit can take away whatever had focus. Keep focus nearby, so shortcuts still work.
  const shown = useRef(layout);
  useEffect(() => {
    if (shown.current !== layout && document.activeElement === document.body) matRef.current?.focus();
    shown.current = layout;
  }, [layout, matRef]);

  const selected = design.components.find((c) => c.id === selectedId);
  const componentOf = (id: string) => design.components.find((c) => c.id === id)!;
  const nameOf = (id: string) => inSentence(componentOf(id).name);
  const notify = (text: string) => setNotice({ text, at: elapsed });

  /** Selects a Component and slides it into view. */
  function select(id: string, position = positions[id]!) {
    setSelectedId(id);
    view.slideTo(position);
  }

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

  /** Adds a part where there is room for it in view. */
  function addPart(part: Part) {
    place(part, view.freeSpot(placeNear(layout, part)));
  }

  /** Adds a part dropped at a point of the window. */
  function dropPart(part: Part, point: Point) {
    const position = view.spotUnder(point);
    if (!position) return;
    if (!fits(layout, position)) return notify(TOO_CLOSE);
    place(part, position);
  }

  function place(part: Part, position: Position) {
    const added = add(layout, part, position);
    edit(added.layout);
    select(added.id, position);
    notify(`Added ${inSentence(added.name)}.`);
  }

  function removeComponent(id: string) {
    if (componentOf(id).kind === "client") return notify("The clients have to stay, because they send the traffic.");
    edit(remove(layout, id));
    notify(`Removed ${nameOf(id)}.`);
  }

  function startConnecting(id: string) {
    pause();
    select(id);
    setConnectingId(id);
    notify(`Choose a component for ${nameOf(id)} to send requests to, or press Escape to cancel.`);
    document.getElementById(toyElementId(id))?.focus();
  }

  function cancelConnecting() {
    setConnectingId(undefined);
    setNotice(undefined);
  }

  /** Backs out of one thing at a time: first a connection being made, then the selection. */
  function dismiss() {
    if (connectingId !== undefined) cancelConnecting();
    else setSelectedId(undefined);
  }

  /** Selects a Component, or connects to it if a connection has been started. */
  function choose(id: string) {
    if (connectingId === undefined) return select(id);
    view.slideTo(positions[id]!);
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

  function changeTimeToLive(id: string, timeToLive: number) {
    edit(setTimeToLive(layout, id, timeToLive));
    notify(`Answers in ${nameOf(id)} now last ${seconds(timeToLive)}.`);
  }

  function moveTo(id: string, position: Position) {
    if (connectingId !== undefined) return;
    const { column, row } = positions[id]!;
    const free = fits(layout, position, id);
    select(id, free ? position : positions[id]);
    if (position.column === column && position.row === row) return;
    if (!free) return notify(TOO_CLOSE);
    edit(move(layout, id, position));
  }

  function step(id: string, direction: Position) {
    if (connectingId !== undefined) return;
    moveTo(id, nextFree(layout, id, direction));
  }

  function undoLast() {
    if (!previous) return;
    undo();
    showing(previous);
    notify("Undid the last change.");
  }

  function handleKeyDown(event: KeyboardEvent) {
    // The settings are open over the Simulator, so keys are meant for them.
    if (document.querySelector(":popover-open")) return;
    if (event.key === "Escape") {
      // The details are about to close, and focus may be in them.
      if (connectingId === undefined && selected) document.getElementById(toyElementId(selected.id))?.focus();
      dismiss();
    }
    if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undoLast();
    }
  }

  // Clicking plain text leaves nothing focused, so this listens to the whole page.
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  // Time stands still unless a run is playing, so only then does a notice run out.
  const lasts = status === "finished" ? 0 : NOTICE_SECONDS;
  return {
    layout,
    view,
    selected,
    connecting: connectingId !== undefined,
    /** What the last change did, or why it was refused. */
    notice: notice && elapsed - notice.at <= lasts ? notice.text : undefined,
    canUndo: previous !== undefined,
    addPart,
    dropPart,
    removeComponent,
    startConnecting,
    cancelConnecting,
    dismiss,
    choose,
    removeConnection,
    changeTimeToLive,
    moveTo,
    step,
    undoLast,
  };
}
