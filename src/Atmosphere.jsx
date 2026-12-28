import React, { useState, useEffect, useRef } from "react";
import {
  Timer,
  Plus,
  Check,
  Pause,
  Play,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import { available } from "./journeyPlus.mjs";
import { useJournal, patch } from "./journal";
import { setLayers, useLayers, lastMix, ambientLevel, common } from "./sound";
import { toast } from "./Rhythm";
export function Levels({ title, value, change }) {
  return (
    <label className="mixLine">
      <span>{title}</span>
      <input
        aria-label={title + " volume"}
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
      <span>{value}%</span>
    </label>
  );
}
export function Mixer({ files, add, remove, busy, onSave, onEdit }) {
  const j = useJournal(),
    mix = useLayers(),
    saved = j.mixtures || [],
    input = useRef();
  const [name, write] = useState(""),
    [more, expand] = useState(false);
  const custom = files.map((f) => ["file-" + f.id, f.title]);
  const options = [...common, ...available(j.growth, "sound")]
    .map((k) => [k, k])
    .concat(custom);
  const entries = Object.entries(mix);
  function adjust(next) {
    setLayers(next);
    onEdit?.(next);
  }
  function toggle(k) {
    let next = { ...mix };
    if (k in next) delete next[k];
    else next[k] = 55;
    adjust(next);
  }
  function save() {
    const label = name.trim();
    const old = saved.find((m) => m.name.toLowerCase() === label.toLowerCase());
    if (old && !confirm("Replace the saved mix “" + label + "”?")) return;
    const id = old?.id || crypto.randomUUID();
    if (
      patch({
        mixtures: [
          { id, name: label, layers: { ...mix } },
          ...saved.filter((m) => m !== old),
        ],
      })
    ) {
      write("");
      onSave?.(id);
      toast("Mix saved");
    }
  }
  const title = (k) => options.find(([id]) => k === id)?.[1] || k;
  return (
    <div className="mixer">
      <div className="mixHead">
        <b>Soundscapes</b>
        <button
          disabled={!entries.length && !Object.keys(lastMix()).length}
          onClick={() =>
            setLayers(entries.length ? {} : lastMix(), !!entries.length)
          }
        >
          {entries.length ? (
            <>
              <Pause />
              Pause mix
            </>
          ) : (
            <>
              <Play />
              Resume mix
            </>
          )}
        </button>
      </div>
      <small>Layer sounds below. Adjust each one separately.</small>
      <div className="sounds">
        {options
          .filter(
            ([id], i) => more || i < 4 || id in mix || id.startsWith("file-"),
          )
          .map(([k, t]) => (
            <button key={k} aria-pressed={k in mix} onClick={() => toggle(k)}>
              {k in mix ? <Check /> : <Plus />}
              {t}
            </button>
          ))}
      </div>
      <div className="mixHead">
        <button onClick={() => expand(!more)}>
          {more ? "Fewer sounds" : "All sounds"}
        </button>
        <input
          type="file"
          ref={input}
          hidden
          multiple
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
          aria-label="Ambient files"
          onChange={(e) => {
            add(Array.from(e.target.files), true);
            e.target.value = "";
          }}
        />
        <button disabled={busy} onClick={() => input.current.click()}>
          <Plus />
          Add ambience
        </button>
      </div>
      {custom.length > 0 && (
        <details>
          <summary>Manage recordings</summary>
          {files.map((f) => (
            <div key={f.id} className="mixHead">
              <span>{f.title}</span>
              <button
                aria-label={"Remove " + f.title}
                onClick={() => remove(f)}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </details>
      )}
      {entries.map(([k, v]) => (
        <Levels
          key={k}
          title={title(k)}
          value={v}
          change={(n) => adjust({ ...mix, [k]: n })}
        />
      ))}
      <Levels
        title="Ambience"
        value={Math.round(j.ambience * 100)}
        change={(v) => {
          ambientLevel(v / 100);
          patch({ ambience: v / 100 });
        }}
      />
      {entries.length > 0 && (
        <div className="mixHead">
          <input
            type="text"
            maxLength="48"
            placeholder="Name this mix"
            value={name}
            onChange={(e) => write(e.target.value)}
          />
          <button disabled={!name.trim()} onClick={save}>
            Save mix
          </button>
        </div>
      )}
      {saved.map((m) => (
        <div key={m.id} className="mixHead mixSaved">
          <button
            onClick={() => {
              setLayers(m.layers);
              onSave?.(m.id);
            }}
          >
            <Play />
            {m.name}
          </button>
          <button
            aria-label={"Delete " + m.name}
            onClick={() => {
              if (confirm("Delete this saved mix?")) {
                const environments = Object.fromEntries(
                  Object.entries(j.environments || {}).map(([k, v]) => [
                    k,
                    v.mix === m.id ? { ...v, mix: "" } : v,
                  ]),
                );
                patch({ environments, mixtures: saved.filter((x) => x !== m) });
                onSave?.("", m.id);
              }
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </div>
  );
}
let alarm;
export function Atmosphere({ state, update, pause, soften, add, remove }) {
  const j = useJournal();
  const [time, now] = useState(Date.now());
  const { until } = state;
  useEffect(() => {
    if (until) {
      const t = setInterval(() => now(Date.now()), 1000);
      return () => clearInterval(t);
    }
  }, [until]);
  function sleep(n) {
    clearInterval(alarm);
    soften(1);
    const deadline = n ? Date.now() + 60000 * n : 0;
    now(Date.now());
    update({ until: deadline });
    if (n)
      alarm = setInterval(() => {
        const left = deadline - Date.now();
        if (left > 0) {
          if (left <= 20000) soften(left / 20000);
          return;
        }
        clearInterval(alarm);
        pause();
        setLayers({}, true);
        soften(1);
        update({ until: 0, message: "Sleep timer finished" });
      }, 300);
  }
  return (
    <div className="atmos">
      <Mixer
        files={state.recordings}
        add={add}
        remove={remove}
        busy={!!state.busy || !state.ready}
      />
      <label className="mixHead">
        <SlidersHorizontal />
        Song crossfade
        <select
          aria-label="Song crossfade"
          value={j.fadeSeconds ?? 3}
          onChange={(e) => patch({ fadeSeconds: +e.target.value })}
        >
          {[0, 1, 3, 5, 8, 10].map((n) => (
            <option key={n} value={n}>
              {n ? n + " seconds" : "Off"}
            </option>
          ))}
        </select>
      </label>
      <label className="mixHead">
        <Timer />
        Sleep timer
        <select
          aria-label="Sleep timer"
          value={until ? "timed" : ""}
          onChange={(e) => sleep(+e.target.value)}
        >
          <option value="">Off</option>
          {until ? (
            <option value="timed" disabled>
              {Math.max(0, Math.ceil((until - time) / 60000))} min left
            </option>
          ) : null}
          {[1, 10, 15, 30, 45, 60, 90].map((m) => (
            <option key={m} value={m}>
              {m} min
            </option>
          ))}
        </select>
      </label>
      {until > 0 && <small>All audio fades during the final 20 seconds.</small>}
    </div>
  );
}
