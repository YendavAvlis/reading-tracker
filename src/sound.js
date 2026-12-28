import { useSyncExternalStore } from "react";
import { journal } from "./journal";
import { toast } from "./Rhythm";
// Offline effects only. Each layer has a private gain and a slow, independent swell.
let ctx,
  master,
  limiter,
  nap = 1,
  files = [],
  layers = {},
  last = {},
  voices = new Map();
let muted = false;
export const ambientPaused = () => muted;
const listeners = new Set();
const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useLayers = () => useSyncExternalStore(subscribe, () => layers);
export const currentLayers = () => layers;
export const lastMix = () => last;
export const registerSounds = (tracks) => {
  files = tracks;
};
export function prime() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -15;
    master.connect(limiter).connect(ctx.destination);
    master.gain.value = journal().ambience * nap;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}
export function ambientLevel(value = journal().ambience, soft = nap) {
  nap = soft;
  if (master) master.gain.setTargetAtTime(value * nap, ctx.currentTime, 0.06);
}
const params = {
  Rain: [0.42, 0.14, 0.2, 360],
  Fireplace: [0.03, 0.03, 0.9, 14],
  Forest: [0.01, 0.05, 0.83, 2],
  Library: [0.005, 0.01, 0.55, 1.1],
  Waves: [0.29, 0.14, 0.55, 0],
  Wind: [0.025, 0.02, 1, 0],
  Breeze: [0.017, 0.035, 0.9, 0],
  Stream: [0.18, 0.17, 0.2, 35],
  Space: [0.004, 0.01, 0.95, 0],
  Engines: [0.025, 0.005, 1.1, 0],
  Electricity: [0.18, 0.09, 0.15, 15],
  Thunder: [0.009, 0.005, 0.42, 0.18],
  Café: [0.055, 0.05, 0.5, 5],
  Clock: [0.01, 0.005, 0.2, 1],
  Depths: [0.005, 0.005, 1.2, 2],
  Bells: [0.015, 0.02, 0.28, 0.25],
};
export const common = [
  "Rain",
  "Fireplace",
  "Forest",
  "Library",
  "Breeze",
  "Stream",
  "Thunder",
  "Space",
  "Café",
  "Clock",
  "Engines",
  "Electricity",
  "Depths",
  "Bells",
];
function bed(name) {
  const [cut, hiss, bass, rate] = params[name];
  const hz = 22050,
    length = hz * (name === "Thunder" ? 19 : 11),
    buf = ctx.createBuffer(1, length, hz),
    a = buf.getChannelData(0);
  let low = 0,
    mid = 0;
  for (let i = 0; i < length; i++) {
    const noise = Math.random() * 2 - 1,
      t = i / hz;
    low += cut * (noise - low);
    mid += 0.25 * (noise - mid);
    let v = low * bass + mid * hiss;
    if (name === "Rain") v += noise * 0.055;
    if (name === "Space")
      v +=
        0.055 * Math.sin(330 * t + 0.5 * Math.sin(t)) +
        0.019 * Math.sin(706 * t);
    if (name === "Depths")
      v += 0.04 * Math.sin(290 * t + 2 * Math.cos(t * 1.25));
    if (name === "Engines")
      v += 0.031 * (Math.sin(510 * t) + Math.sin(516 * t));
    if (name === "Electricity")
      v += 0.035 * Math.sin(630 * t + 0.36 * Math.sin(1900 * t));
    if (name === "Waves")
      v = (v + noise * 0.023) * (0.8 + 0.55 * Math.sin(t * 1.1));
    if (name === "Breeze" || name === "Wind")
      v *= 0.8 + 0.28 * Math.cos(t * 1.3) + 0.21 * Math.sin(0.8 * t);
    a[i] = v;
  }
  for (let n = 0; n < Math.round((rate * length) / hz); n++) {
    const start = Math.floor(
      (name === "Clock" ? n : (Math.random() * length) / hz) * hz,
    );
    const dur =
      {
        Rain: 0.012,
        Forest: 0.3,
        Library: 0.55,
        Stream: 0.055,
        Thunder: 3.8,
        Bells: 3,
        Café: 0.82,
        Depths: 0.22,
        Clock: 0.048,
      }[name] || 0.032;
    const span = Math.round(hz * dur * (0.64 + 0.58 * Math.random())),
      pitch = 125 + 75 * Math.random();
    let y = 0,
      z = 0;
    for (let k = 0; k < span; k++) {
      const t = k / span,
        sec = k / hz,
        q = Math.sin(Math.PI * t),
        noise = Math.random() * 2 - 1;
      y += 0.21 * (noise - y);
      z += 0.012 * (noise - z);
      let v;
      switch (name) {
        case "Forest":
          v =
            0.055 *
            Math.sin(2 * Math.PI * (pitch * 11 * sec + 22 * Math.sin(t * 5))) *
            q ** 4;
          break;
        case "Library":
          v = 0.29 * y * q * q * (0.6 + 0.4 * Math.cos(t * 12));
          break;
        case "Café":
          v =
            0.024 *
            (Math.sin(6.28 * pitch * sec + Math.sin(t * 12) * 3) +
              Math.sin(18.85 * pitch * sec)) *
            q *
            q *
            (0.55 + 0.45 * Math.sin(23 * t));
          break;
        case "Bells":
          v =
            0.07 *
            (Math.sin(2873 * sec) + 0.4 * Math.sin(5820 * sec)) *
            Math.exp(-4 * t) *
            Math.min(1, t * 65);
          break;
        case "Thunder":
          v = 2.4 * z * q * (0.85 + 0.25 * Math.cos(t * 26));
          break;
        case "Depths":
        case "Stream":
          v =
            0.026 *
            Math.sin(
              (name === "Depths" ? 7 : 28) * pitch * sec * (1 + 0.5 * t),
            ) *
            q *
            q;
          break;
        case "Clock":
          v =
            (y * 0.55 + 0.13 * Math.sin((n % 2 ? 9700 : 8400) * sec)) *
            Math.exp(-6 * t);
          break;
        default:
          v =
            (name === "Fireplace"
              ? 0.41 * noise
              : name === "Electricity"
                ? 0.16 * noise
                : 0.19 * y) * Math.exp(-8 * t);
      }
      a[(start + k) % length] += v;
    }
  }
  for (let i = 0; i < 256; i++) {
    a[i] *= i / 256;
    a[length - 1 - i] *= i / 256;
  }
  return buf;
}
function create(name) {
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    lfo = ctx.createOscillator(),
    amount = ctx.createGain();
  let node = source,
    el,
    url;
  const file = files.find((f) => name === "file-" + f.id);
  if (file) {
    el = new Audio();
    url = URL.createObjectURL(file.blob);
    el.src = url;
    el.loop = true;
    node = ctx.createMediaElementSource(el);
  } else if (Object.hasOwn(params, name)) {
    source.buffer = bed(name);
    source.loop = true;
  } else return null;
  const sway = ctx.createGain();
  sway.gain.value = 0.85;
  lfo.frequency.value = 0.032 + Math.random() * 0.14;
  amount.gain.value = file || name === "Clock" ? 0 : 0.15;
  lfo.connect(amount).connect(sway.gain);
  lfo.start();
  gain.gain.value = 0;
  node.connect(sway).connect(gain).connect(master);
  if (el)
    el.play().catch(() => {
      if (voices.get(name)?.gain === gain) {
        const copy = { ...layers };
        delete copy[name];
        setLayers(copy);
        toast("Could not play this recording", "error");
      }
    });
  else source.start();
  return {
    gain,
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      setTimeout(() => {
        lfo.stop();
        if (el) {
          el.pause();
          el.removeAttribute("src");
          URL.revokeObjectURL(url);
        } else source.stop();
        node.disconnect();
        sway.disconnect();
        gain.disconnect();
        amount.disconnect();
      }, 850);
    },
  };
}
export function setLayers(mix, paused = false) {
  muted = paused;
  const next = {};
  try {
    if (Object.keys(mix).length) prime();
    for (const [key, voice] of voices)
      if (!Object.hasOwn(mix, key)) {
        voice.stop();
        voices.delete(key);
      }
    for (const [name, level] of Object.entries(mix)) {
      if (!voices.has(name)) {
        const v = create(name);
        if (!v) continue;
        voices.set(name, v);
      }
      const v = voices.get(name);
      v.gain.gain.setTargetAtTime(
        Math.max(0, Math.min(100, level)) / 100,
        ctx.currentTime,
        layers[name] == null ? 0.23 : 0.045,
      );
      next[name] = level;
    }
  } catch {
    toast("Tap again to start ambience on this device.", "error");
  }
  if (Object.keys(next).length) last = next;
  layers = next;
  listeners.forEach((f) => f());
}
export function pageRustle() {
  try {
    prime();
    const rate = 22050,
      b = ctx.createBuffer(1, 6000, rate),
      d = b.getChannelData(0);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      low += 0.43 * (Math.random() * 2 - 1 - low);
      d[i] =
        0.17 *
        low *
        Math.sin(t * Math.PI) ** 2 *
        (0.6 + 0.38 * Math.cos(17 * t));
    }
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(master);
    s.start();
  } catch {}
}
