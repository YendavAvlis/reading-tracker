import { available } from "./journeyPlus.mjs";
import { Waves, Wind } from "lucide-react";
import React, { useState, useEffect } from "react";
import { CloudRain, Flame, Trees, Library, Timer } from "lucide-react";
import { journal, useJournal, patch } from "./journal";

// Non-musical ambience generated locally. A looping, filtered noise bed
// under short independent transients keeps the audio thread inexpensive.
let ctx, source, gain;
function sound(scene) {
  source?.stop();
  source = null;
  if (!scene) return;
  ctx ??= new AudioContext();
  ctx.resume();
  const rate = ctx.sampleRate,
    buf = ctx.createBuffer(2, rate * 14, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let low = 0,
      mid = 0;
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1,
        t = i / rate;
      low += 0.013 * (noise - low);
      mid += 0.2 * (noise - mid);
      const swell =
        1 +
        0.35 * Math.sin((t * Math.PI * 2) / 7) +
        0.15 * Math.cos((t * Math.PI * 2) / 14);
      if (scene === "Waves" || scene === "Wind") {
        const phase = (t * Math.PI) / 7;
        const surf = Math.pow(
          (1 + Math.sin(2 * phase + 0.35 * Math.sin(phase))) / 2,
          2,
        );
        const gust =
          0.78 +
          0.28 * Math.sin(phase) +
          0.18 * Math.sin(phase * 3) +
          0.09 * Math.cos(phase * 7);
        data[i] =
          scene === "Waves"
            ? low * 0.62 + (0.05 + 0.24 * surf) * mid + noise * 0.025 * surf
            : gust * (low * 0.94 + mid * 0.035);
        continue;
      }
      data[i] =
        scene === "Rain"
          ? mid * 0.22 + noise * 0.046
          : scene === "Forest"
            ? (low * 0.77 + mid * 0.04) * swell
            : scene === "Fireplace"
              ? low * 0.92
              : low * 0.38;
    }
    const count = {
      Waves: 0,
      Wind: 0,
      Rain: 1850,
      Fireplace: 105,
      Forest: 16,
      Library: 10,
    }[scene];
    for (let j = 0; j < count; j++) {
      const start = Math.floor(Math.random() * data.length),
        dur =
          rate *
          { Rain: 0.012, Fireplace: 0.037, Forest: 0.19, Library: 0.47 }[
            scene
          ] *
          (0.45 + Math.random());
      let phase = 0,
        y = 0;
      const freq = 1800 + Math.random() * 1800;
      for (let i = 0; i < dur; i++) {
        const t = i / dur,
          noise = Math.random() * 2 - 1;
        phase += (2 * Math.PI * freq * (1 + 0.21 * Math.sin(5 * t))) / rate;
        y += 0.32 * (noise - y);
        const v =
          scene === "Forest"
            ? 0.048 * Math.sin(phase) * Math.sin(t * Math.PI) ** 3
            : scene === "Library"
              ? y *
                0.24 *
                Math.sin(t * Math.PI) ** 2 *
                (0.5 + 0.5 * Math.cos(t * 12))
              : scene === "Rain"
                ? 0.16 * y * Math.exp(-t * 6)
                : 0.45 * noise * Math.exp(-t * 9);
        data[(start + i) % data.length] += v;
      }
    }
  }
  source = ctx.createBufferSource();
  gain = ctx.createGain();
  gain.gain.value = journal().ambience;
  source.buffer = buf;
  source.loop = true;
  source.connect(gain).connect(ctx.destination);
  source.start();
}
let alarm;
export function Atmosphere({ state, update, pause }) {
  const { ambience, growth } = useJournal();
  const [time, now] = useState(Date.now());
  const { scene, until } = state;
  useEffect(() => {
    if (until) {
      const t = setInterval(() => now(Date.now()), 1000);
      return () => clearInterval(t);
    }
  }, [until]);
  function sleep(n) {
    clearInterval(alarm);
    const deadline = n ? Date.now() + 60000 * n : 0;
    now(Date.now());
    update({ until: deadline });
    if (n)
      alarm = setInterval(() => {
        if (Date.now() < deadline) return;
        clearInterval(alarm);
        pause();
        sound("");
        update({ scene: "", until: 0, message: "Sleep timer finished" });
      }, 1000);
  }
  return (
    <div className="atmos">
      <div className="row">
        <b>Soundscapes</b>
        <small>{scene ? "Tap again to stop" : "Available offline"}</small>
      </div>
      <div className="sounds">
        {[
          ["Rain", CloudRain],
          ["Fireplace", Flame],
          ["Forest", Trees],
          ["Library", Library],
          ...available(growth, "sound").map((k) => [
            k,
            k === "Waves" ? Waves : Wind,
          ]),
        ].map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={scene === name}
            onClick={() => {
              try {
                const next = name === scene ? "" : name;
                sound(next);
                update({ scene: next, message: "" });
              } catch {
                update({
                  scene: "",
                  message: "Ambience unavailable on this device.",
                });
              }
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div className="levels">
        <small>Ambience</small>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={ambience}
          aria-label="Ambience volume"
          onChange={(e) => {
            const v = +e.target.value;
            if (gain) gain.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
            patch({ ambience: v });
          }}
        />
        <span>{Math.round(100 * ambience)}%</span>
      </div>
      <label className="row">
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
    </div>
  );
}
