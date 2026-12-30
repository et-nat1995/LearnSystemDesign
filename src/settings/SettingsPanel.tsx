import { choices, useSettings, type Settings } from "./settings";
import "./settings.css";

const groups: { name: keyof Settings; label: string; labels?: Partial<Record<Settings[keyof Settings], string>> }[] = [
  { name: "mode", label: "Mode" },
  { name: "theme", label: "Accent colour" },
  { name: "textSize", label: "Text size", labels: { "x-large": "Extra large" } },
  { name: "font", label: "Reading font", labels: { sans: "Standard", dyslexic: "Dyslexia-friendly" } },
  { name: "width", label: "Line width" },
];

/** Opens a panel over any screen, so that the Learner sees each change on what they were doing. */
export function SettingsButton() {
  return (
    <button className="button-quiet" popoverTarget="settings">
      Settings
    </button>
  );
}

/** The panel itself. Shown once, outside the screens, so that moving between them keeps the settings. */
export function SettingsPanel() {
  const { settings, change } = useSettings();
  return (
    <div id="settings" className="settings" popover="auto" role="dialog" aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      {groups.map(({ name, label, labels }) => (
        <fieldset key={name} className="choices">
          <legend>{label}</legend>
          {choices[name].map((value) => (
            <label key={value} className="button choice">
              <input
                type="radio"
                name={name}
                checked={settings[name] === value}
                onChange={() => change({ [name]: value })}
              />
              {labels?.[value] ?? value[0]!.toUpperCase() + value.slice(1)}
            </label>
          ))}
        </fieldset>
      ))}
      <p className="settings-sample">Lessons and defences use this font, up to the line width you choose.</p>
      <button className="button" popoverTarget="settings" popoverTargetAction="hide">
        Close
      </button>
    </div>
  );
}
