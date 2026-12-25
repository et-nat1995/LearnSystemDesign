import { useState } from "react";

/** Holds a value and the ones before it, so that changes can be undone. */
export function useHistory<T>(initial: T) {
  const [values, setValues] = useState([initial]);
  return {
    value: values.at(-1)!,
    previous: values.at(-2),
    change: (next: T) => setValues([...values, next]),
    undo: () => setValues(values.slice(0, -1)),
  };
}
