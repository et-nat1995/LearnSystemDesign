import { warmUp } from "./content/scaling-and-load-balancing/warm-up";
import { Simulator } from "./simulator/Simulator";
import "./App.css";

export function App() {
  return (
    <main className="screen">
      <h1>{warmUp.title}</h1>
      <p className="wider-screen">The simulator needs a wider screen. Open it on a laptop to run this design.</p>
      <Simulator scenario={warmUp} />
    </main>
  );
}
