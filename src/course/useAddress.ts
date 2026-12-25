import { useSyncExternalStore } from "react";

/*
 * The open step is kept after the # in the address. The browser's back button
 * and reload then work without a server that knows about each step.
 */

/** The ids in the address, both missing on the Course Map. */
export function useAddress(): { chapterId?: string; stepId?: string } {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const [chapterId, stepId] = hash.replace(/^#\/?/, "").split("/");
  return { chapterId, stepId };
}

export const MAP_ADDRESS = "#/";
export const addressOf = (chapterId: string, stepId: string) => `#/${chapterId}/${stepId}`;

export function goTo(address: string) {
  window.location.hash = address;
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
