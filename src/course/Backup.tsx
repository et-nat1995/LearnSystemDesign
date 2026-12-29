import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { hasProgress, readProgress, type Progress } from "./progress";

interface BackupProps {
  /** Reads what is saved, because this page can miss an update from another tab. */
  latestProgress: () => Progress;
  /** False while the browser refuses to save. */
  isSaved: boolean;
  onImport: (progress: Progress) => void;
  onReset: () => void;
}

/** Where the Learner exports their progress to a file, imports it again, or starts over. */
export function Backup({ latestProgress, isSaved, onImport, onReset }: BackupProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [asking, setAsking] = useState<{ toImport: Progress } | "reset">();
  const [result, setResult] = useState<{ text: string; isError?: boolean }>();

  function exportProgress() {
    setResult(undefined);
    const link = document.createElement("a");
    link.href = `data:application/json,${encodeURIComponent(JSON.stringify(latestProgress()))}`;
    link.download = "learn-system-design-progress.json";
    link.click();
  }

  async function chooseFile({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0];
    if (!file) return;
    setResult(undefined);
    const text = await file.text().catch(() => ""); // The file can't be opened.
    target.value = ""; // So that choosing the same file again counts as a change.
    const toImport = readProgress(text);
    if (!toImport) {
      const problem = "This file isn't a progress backup that the course can read. Your progress hasn't changed.";
      return setResult({ text: `${problem} Try a file you exported from here.`, isError: true });
    }
    if (hasProgress(latestProgress())) setAsking({ toImport });
    else importProgress(toImport);
  }

  function importProgress(toImport: Progress) {
    onImport(toImport);
    setResult({ text: "Your progress has been imported." });
  }

  function answer(confirmed: boolean) {
    setAsking(undefined);
    if (!confirmed || !asking) return;
    if (asking !== "reset") return importProgress(asking.toImport);
    onReset();
    setResult({ text: "Your progress has been reset." });
  }

  return (
    <section className="backup" aria-labelledby="backup-title">
      <h2 id="backup-title">Your progress</h2>
      <p>
        Progress is saved in this browser only. Export it to a file to keep a backup, or to carry on in another browser.
      </p>
      {!isSaved && (
        <p className="field-error" role="alert">
          Your browser can't save changes to your progress, so they will be lost when you close this page. Export your
          progress to keep a copy.
        </p>
      )}
      <div className="button-row">
        <button className="button" onClick={exportProgress}>
          Export progress
        </button>
        <button className="button" onClick={() => fileInput.current?.click()}>
          Import progress
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={chooseFile} />
        <button
          className="button button-danger"
          onClick={() => {
            setResult(undefined);
            setAsking("reset");
          }}
        >
          Reset progress
        </button>
      </div>
      <p role="status" className={result?.isError ? "field-error" : undefined}>
        {result?.text}
      </p>
      {asking && (
        <Confirmation
          {...(asking === "reset"
            ? {
                question: "Reset your progress?",
                warning: "This clears your finished steps, stars, designs and defences.",
                action: "Reset progress",
              }
            : {
                question: "Replace your progress?",
                warning: "The progress in this file will replace what is saved in this browser.",
                action: "Replace progress",
              })}
          onAnswer={answer}
        />
      )}
    </section>
  );
}

interface ConfirmationProps {
  question: string;
  warning: string;
  action: string;
  onAnswer: (confirmed: boolean) => void;
}

/** Asks before progress is lost. Escape counts as "Cancel". */
function Confirmation({ question, warning, action, onAnswer }: ConfirmationProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby="confirmation-title"
      aria-describedby="confirmation-warning"
      onClose={(event) => onAnswer(event.currentTarget.returnValue === "confirm")}
    >
      <form method="dialog">
        <h2 id="confirmation-title">{question}</h2>
        <p id="confirmation-warning">{warning} You can't undo this. To keep a copy, cancel and export it first.</p>
        <div className="button-row">
          <button className="button">Cancel</button>
          <button className="button button-danger" value="confirm">
            {action}
          </button>
        </div>
      </form>
    </dialog>
  );
}
