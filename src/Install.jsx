import React, { useSyncExternalStore, useState } from "react";
import { Download, Copy, Check } from "lucide-react";

const standalone = matchMedia("(display-mode: standalone)");
const events = new EventTarget();
let pending;
let installed = standalone.matches || !!navigator.standalone;
const changed = () => events.dispatchEvent(new Event("change"));
function subscribe(fn) {
  events.addEventListener("change", fn);
  return () => events.removeEventListener("change", fn);
}
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  pending = event;
  changed();
});
window.addEventListener("appinstalled", () => {
  installed = true;
  pending = null;
  changed();
});
standalone.addEventListener("change", () => {
  if (standalone.matches) {
    installed = true;
    changed();
  }
});

export default function Install({ openSettings }) {
  const state = useSyncExternalStore(subscribe, () =>
    installed ? "installed" : pending ? "ready" : "manual",
  );
  const [feedback, setFeedback] = useState("");
  const [copied, setCopied] = useState(false);
  const url = new URL(".", location.href).href;
  async function promptInstall() {
    if (!pending) return openSettings?.();
    const event = pending;
    pending = null;
    changed();
    try {
      const result = await event.prompt();
      const choice = result || (await event.userChoice);
      if (choice.outcome === "accepted") {
        setFeedback("Installation requested. Look for Folio in your apps.");
      } else {
        setFeedback(
          "Installation cancelled. You can try again from Chrome’s menu.",
        );
        openSettings?.();
      }
    } catch {
      setFeedback(
        "Chrome couldn’t open the installation prompt. Try the menu below.",
      );
      openSettings?.();
    }
  }
  if (openSettings)
    return state === "installed" ? null : (
      <button className="install-link" onClick={promptInstall}>
        <Download />
        Install Folio
      </button>
    );
  if (state === "installed")
    return (
      <b className="install-done">
        <Check />
        Folio is installed
      </b>
    );
  return (
    <div className="install-panel">
      <strong>Install Folio</strong>
      {state === "ready" && (
        <button className="primary" onClick={promptInstall}>
          <Download />
          Install Folio
        </button>
      )}
      {feedback && <p role="status">{feedback}</p>}
      {state === "manual" && (
        <p>Your browser hasn’t offered a direct install prompt.</p>
      )}
      <p>
        On Android, open a regular Chrome tab. Tap <b>⋮</b> beside the address
        bar. Choose <b>Install and create shortcut</b> or <b>Add to Home screen</b>, then{" "}
        <b>Install</b>.
      </p>
      <details>
        <summary>Can’t find the option?</summary>
        <p>
          Check your app drawer for Folio. If it’s missing, open Chrome from
          your phone’s app list, paste the address below into a new tab outside
          Incognito, and try again.
        </p>
        <input
          aria-label="Folio address"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {
              setFeedback("Press and hold the address to copy it.");
            }
          }}
        >
          <Copy />
          {copied ? "Address copied" : "Copy address"}
        </button>
        <p>
          Keep your site data. Clearing it removes locally saved books and
          notes.
        </p>
      </details>
    </div>
  );
}
