import { inSentence, sendsRequests } from "../engine/rules";
import type { Component, Connection, Design, Snapshot } from "../engine/simulate";
import { dollars, percent, whole } from "./format";

/** The times to live to choose from, in seconds. */
const TIMES_TO_LIVE = [1, 5, 10, 30, 60];

interface InspectorProps {
  design: Design;
  component: Component;
  now: Snapshot | undefined;
  connecting: boolean;
  onConnect: (id: string) => void;
  onCancelConnect: () => void;
  onDisconnect: (connection: Connection) => void;
  onRemove: (id: string) => void;
  onSetTimeToLive: (id: string, seconds: number) => void;
}

/** The selected Component's figures, its connections and what can be done with it. */
export function Inspector({
  design,
  component,
  now,
  connecting,
  onConnect,
  onCancelConnect,
  onDisconnect,
  onRemove,
  onSetTimeToLive,
}: InspectorProps) {
  const nameOf = (id: string) => design.components.find((c) => c.id === id)!.name;
  const connections = design.connections.filter((c) => c.from === component.id || c.to === component.id);

  return (
    <section className="panel inspector" aria-label="Details">
      <h2>{component.name}</h2>
      <Figures component={component} now={now} />
      {component.kind === "cache" && (
        <>
          <fieldset className="choices">
            <legend>Time to live</legend>
            {TIMES_TO_LIVE.map((seconds) => (
              <label key={seconds} className="button choice">
                <input
                  type="radio"
                  name="time-to-live"
                  checked={component.timeToLive === seconds}
                  onChange={() => onSetTimeToLive(component.id, seconds)}
                />
                {seconds} s
              </label>
            ))}
          </fieldset>
          <p className="inspector-hint">How long the cache keeps an answer before it has to come from the database again.</p>
        </>
      )}
      <div className="inspector-actions">
        {sendsRequests(component.kind) && (
          <button className="button" onClick={() => (connecting ? onCancelConnect() : onConnect(component.id))}>
            {connecting ? "Cancel" : "Connect to…"}
          </button>
        )}
        {component.kind !== "client" && (
          <button className="button" onClick={() => onRemove(component.id)}>
            Remove
          </button>
        )}
      </div>
      <h3>Connections</h3>
      {connections.length === 0 && <p className="inspector-hint">None yet.</p>}
      <ul>
        {connections.map((connection) => (
          <li key={`${connection.from}-${connection.to}`}>
            <span>
              {nameOf(connection.from)} to {nameOf(connection.to).toLowerCase()}
            </span>
            <button
              className="button-quiet"
              aria-label={`Disconnect ${inSentence(nameOf(connection.from))} from ${inSentence(nameOf(connection.to))}`}
              onClick={() => onDisconnect(connection)}
            >
              Disconnect
            </button>
          </li>
        ))}
      </ul>
      <p className="inspector-hint">
        Drag it to move it. On the keyboard, use the arrow keys to move it
        {sendsRequests(component.kind) && ", C to connect it"}
        {component.kind !== "client" && ", Delete to remove it"}.
      </p>
    </section>
  );
}

function Figures({ component, now }: { component: Component; now: Snapshot | undefined }) {
  if (component.kind === "client") {
    return (
      <>
        <p>Clients send all the traffic. They cost nothing and have no limit.</p>
        <dl>
          <Figure label="Sending now" value={now && `${whole(now.requestsPerSecond)} per second`} />
        </dl>
      </>
    );
  }
  const measured = now?.components[component.id];
  return (
    <dl>
      {component.kind !== "queue" && <Figure label="Capacity" value={`${whole(component.capacity)} per second`} />}
      <Figure label="Delay" value={`${whole(component.delayMs)} ms`} />
      <Figure label="Cost" value={dollars(component.cost)} />
      {component.kind === "queue" ? (
        <Figure label="Room used" value={measured && percent(measured.load)} />
      ) : (
        <Figure label="Load now" value={measured && `${whole(measured.load * 100)}% of capacity`} />
      )}
      <Figure label="Waiting" value={measured && `${whole(measured.waiting)} of ${whole(component.queueLimit)}`} />
      {component.kind === "cache" && (
        <Figure label="Hit rate" value={measured?.hitRate === undefined ? undefined : percent(measured.hitRate)} />
      )}
    </dl>
  );
}

function Figure({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "–"}</dd>
    </div>
  );
}
