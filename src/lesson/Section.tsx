import { useId, type ReactNode } from "react";

/** One short part of a lesson, under its own heading. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="lesson-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

/** Something the Learner can open to check a claim or read further. */
export interface Source {
  publisher: string;
  title: string;
  url: string;
}

interface PassageProps {
  children: ReactNode;
  /** What each new term means. Mark the same words with <dfn> where the text introduces them. */
  terms?: Record<string, string>;
  /** What backs up the claims in this passage. */
  sources?: Source[];
}

/** A few paragraphs, with the definitions and sources that support them alongside. */
export function Passage({ children, terms, sources }: PassageProps) {
  return (
    <div className="passage">
      <div className="passage-text">{children}</div>
      {(terms || sources) && (
        <div className="passage-notes">
          {terms && (
            <dl>
              {Object.entries(terms).map(([term, meaning]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          )}
          {sources && (
            <div>
              <p>{sources.length > 1 ? "Sources" : "Source"}</p>
              <ul>
                {sources.map(({ publisher, title, url }) => (
                  <li key={url}>
                    {publisher}, <a href={url}>{title}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
