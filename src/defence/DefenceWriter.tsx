import { useEffect, useRef } from "react";
import type { DefenceStep } from "../course/chapter";
import type { Defence } from "../course/progress";
import type { Layout } from "../simulator/layout";
import { DesignPicture } from "./DesignPicture";
import "./defence.css";

interface DefenceWriterProps {
  step: DefenceStep;
  design: Layout;
  defence: Defence;
  /** False while the browser refuses to save. */
  isSaved: boolean;
  /** Called with the whole Defence at every change, so that nothing the Learner writes is lost. */
  onChange: (defence: Defence) => void;
}

/** Where the Learner justifies their design. Submitting it reveals the model answer and the checklist. */
export function DefenceWriter({ step, design, defence, isSaved, onChange }: DefenceWriterProps) {
  const { question, prompts, ModelAnswer, checklist } = step;
  const { text, submitted, covered } = defence;
  const isEmpty = text.trim() === "";
  const answerHeading = useRef<HTMLHeadingElement>(null);
  const justSubmitted = useRef(false);

  // The button that was pressed is gone, so carry on from what it revealed.
  useEffect(() => {
    if (submitted && justSubmitted.current) answerHeading.current?.focus();
    justSubmitted.current = false;
  }, [submitted]);

  function submit() {
    if (isEmpty) return;
    justSubmitted.current = true;
    onChange({ ...defence, submitted: true });
  }

  return (
    <>
      <div className="defence-desk">
        <DesignPicture layout={design} />
        <div className="defence-writing">
          <p>{question}</p>
          <ul>
            {prompts.map((prompt) => (
              <li key={prompt}>{prompt}</li>
            ))}
          </ul>
          <div className="field">
            <label htmlFor="defence">Your defence</label>
            <textarea
              id="defence"
              rows={7}
              aria-describedby="defence-help"
              value={text}
              onChange={(event) => onChange({ ...defence, text: event.target.value })}
            />
            {isSaved ? (
              <p key="help" id="defence-help" className="field-help">
                {submitted
                  ? "Changes are saved as you type, so you can come back and improve it."
                  : "Saved as you type. Write something, then submit it to see a model answer."}
              </p>
            ) : (
              <p key="error" id="defence-help" className="field-error" role="alert">
                This can't be saved in your browser. Copy your text before you leave.
              </p>
            )}
          </div>
          {!submitted && (
            <button className="button button-main" aria-disabled={isEmpty} onClick={submit}>
              Submit defence
            </button>
          )}
        </div>
      </div>
      {submitted && (
        <>
          <section className="model-answer" aria-labelledby="model-answer">
            <h2 id="model-answer" ref={answerHeading} tabIndex={-1}>
              Model answer
            </h2>
            <ModelAnswer />
          </section>
          <fieldset className="checklist">
            <legend>Checklist</legend>
            <p>Read your defence again and tick what it covers. This is only for you, and doesn't change your stars.</p>
            {checklist.map((point) => (
              <label key={point.id}>
                <input
                  type="checkbox"
                  checked={covered.includes(point.id)}
                  onChange={(event) =>
                    onChange({
                      ...defence,
                      covered: event.target.checked
                        ? [...covered, point.id]
                        : covered.filter((id) => id !== point.id),
                    })
                  }
                />
                {point.text}
              </label>
            ))}
          </fieldset>
        </>
      )}
    </>
  );
}
