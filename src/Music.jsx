import {
  registerSounds,
  ambientPaused,
  useLayers,
  setLayers,
  currentLayers,
  ambientLevel,
  prime,
} from "./sound";
import { mixFor } from "./worlds.mjs";
import { Atmosphere } from "./Atmosphere";
import { journal, patch, useJournal } from "./journal";
import React, { useSyncExternalStore, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { openDB } from "idb";
import {
  Music2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  Shuffle,
  X,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  AudioLines,
} from "lucide-react";
import { enter, toast } from "./Rhythm";
import "./music.css";

// One playback element lives independently of the reader, notebook and sheets.
const key = "folio-music:" + new URL(".", location.href).pathname;
let audio = new Audio();
audio.preload = "metadata";
let prefs = {};
try {
  prefs = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
audio.volume = Number.isFinite(prefs.volume)
  ? Math.max(0, Math.min(1, prefs.volume))
  : 0.55;
let db,
  url,
  loading,
  history = [],
  generation = 0;
let state = {
  open: false,
  recordings: [],
  until: 0,
  list: "",
  book: null,
  tracks: [],
  current: null,
  playing: false,
  volume: audio.volume,
  time: 0,
  shuffle: !!prefs.shuffle,
  repeat: ["off", "all", "one"].includes(prefs.repeat) ? prefs.repeat : "off",
  message: "",
  busy: "",
  ready: false,
};
const listeners = new Set();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const snapshot = () => state;
function update(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}
export function useMusicOpen() {
  return useSyncExternalStore(subscribe, () => state.open);
}
let restoring = false;
window.addEventListener("folio-restored", () => {
  restoring = true;
});
function save() {
  if (restoring || !state.ready) return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        id: state.current?.id,
        volume: state.volume,
        shuffle: state.shuffle,
        repeat: state.repeat,
        time: audio.ended ? 0 : audio.currentTime,
      }),
    );
  } catch {}
}
const duration = (s) =>
  Number.isFinite(s) && s >= 0
    ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0")
    : "0:00";
function message(text) {
  update({ message: text });
  if (!state.open) toast(text);
}
function media() {
  if (!navigator.mediaSession) return;
  try {
    navigator.mediaSession.metadata = state.current
      ? new MediaMetadata({
          title: state.current.title,
          artist: "Folio • Reading music",
        })
      : null;
    navigator.mediaSession.playbackState = state.playing
      ? "playing"
      : state.current
        ? "paused"
        : "none";
  } catch {}
}
let outgoing,
  fadeTimer,
  fadeProgress = 1,
  soft = 1;
function setLevel() {
  audio.volume = state.volume * soft * fadeProgress;
  if (outgoing) outgoing.node.volume = state.volume * soft * (1 - fadeProgress);
}
function finishFade() {
  clearInterval(fadeTimer);
  if (outgoing) {
    outgoing.node.pause();
    URL.revokeObjectURL(outgoing.url);
    outgoing = null;
  }
  fadeProgress = 1;
  setLevel();
}
function soften(n) {
  soft = n;
  ambientLevel(journal().ambience, n);
  setLevel();
}
function fadeIn(seconds) {
  clearInterval(fadeTimer);
  const start = performance.now();
  fadeTimer = setInterval(() => {
    if (audio.paused || !seconds) return finishFade();
    fadeProgress = Math.min(1, (performance.now() - start) / (seconds * 1000));
    setLevel();
    if (fadeProgress >= 1) finishFade();
  }, 45);
}
export function pauseSongs() {
  finishFade();
  audio.pause();
}
function play() {
  if (!state.current) return;
  const id = generation;
  if (audio.ended) audio.currentTime = 0;
  if (!outgoing && audio.paused && journal().fadeSeconds !== 0) {
    fadeProgress = 0;
    setLevel();
  }
  audio
    .play()
    .then(() => {
      if (id === generation && fadeProgress < 1)
        fadeIn(outgoing?.seconds || 0.6);
    })
    .catch((e) => {
      if (id !== generation || e.name === "AbortError") return;
      finishFade();
      update({ playing: false });
      message(
        e.name === "NotAllowedError"
          ? "Tap Play to resume music."
          : "Unable to play this track. Try another audio file.",
      );
    });
}
function toggle() {
  if (audio.paused) play();
  else pauseSongs();
}
function choose(track, autoplay = true, offset = 0) {
  generation++;
  const seconds = Math.min(
    journal().fadeSeconds ?? 3,
    Math.max(0, audio.duration - audio.currentTime) || 0,
    track?.length / 2 || 0,
  );
  finishFade();
  if (autoplay && track && url && !audio.paused && seconds > 0.15) {
    const old = audio;
    old.onplay =
      old.onpause =
      old.onerror =
      old.onended =
      old.ontimeupdate =
        null;
    outgoing = { node: old, url, seconds };
    url = null;
    audio = new Audio();
    audio.preload = "metadata";
    fadeProgress = 0;
    setLevel();
    bind();
  }
  audio.pause();
  if (url) URL.revokeObjectURL(url);
  url = null;
  audio.removeAttribute("src");
  update({ current: track, playing: false, time: 0 });
  if (track) {
    url = URL.createObjectURL(track.blob);
    audio.src = url;
    if (offset > 0 && offset < track.length) audio.currentTime = offset;
    if (autoplay) play();
  } else audio.load();
  media();
  save();
}
function queue() {
  const list = journal().lists.find((l) => l.id === state.list);
  return list
    ? state.tracks.filter((t) => list.ids.includes(t.id))
    : state.tracks;
}
function activate(id) {
  history = [];
  update({ list: id });
  const tracks = queue();
  if (!tracks.includes(state.current)) choose(tracks[0] || null, false);
}
function step(direction, automatic = false) {
  const { current, shuffle, repeat } = state;
  const tracks = queue();
  if (!current || !tracks.length) return;
  const at = tracks.indexOf(current);
  if (automatic && repeat === "one") {
    audio.currentTime = 0;
    play();
    return;
  }
  let next = at + direction;
  if (shuffle && tracks.length > 1) {
    if (direction < 0 && history.length) {
      choose(tracks.find((x) => x.id === history.pop()) || tracks[0]);
      return;
    }
    let pool = tracks.filter((x) => x !== current && !history.includes(x.id));
    if (!pool.length) {
      if (automatic && repeat === "off") {
        history = [];
        return;
      }
      history = [];
      pool = tracks.filter((x) => x !== current);
    }
    history.push(current.id);
    choose(pool[Math.floor(Math.random() * pool.length)]);
    return;
  }
  if (automatic && next >= tracks.length && repeat === "off") return;
  choose(tracks[(next + tracks.length) % tracks.length]);
}
let lastSaved = 0;
function bind() {
  audio.onplay = () => {
    update({ playing: true });
    media();
  };
  audio.onpause = () => {
    if (!audio.paused) return;
    finishFade();
    update({ playing: false });
    save();
    media();
  };
  audio.onended = () => {
    save();
    step(1, true);
  };
  audio.onerror = () => {
    if (url) {
      finishFade();
      message("This song could not be played. Try an unprotected MP3.");
    }
  };

  audio.ontimeupdate = () => {
    const span = Math.min(journal().fadeSeconds ?? 3, audio.duration * 0.4);
    if (
      span > 0 &&
      !outgoing &&
      !audio.paused &&
      !audio.ended &&
      audio.duration - audio.currentTime <= span &&
      state.repeat !== "one"
    ) {
      const list = queue();
      const hasNext = state.shuffle
        ? list.some((t) => t !== state.current && !history.includes(t.id))
        : list.indexOf(state.current) < list.length - 1;
      if (hasNext || state.repeat === "all") {
        step(1, true);
        return;
      }
    }
    if (state.open) update({ time: audio.currentTime });
    if (Date.now() - lastSaved > 4000) {
      save();
      lastSaved = Date.now();
    }
  };
}
bind();
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});
if (navigator.mediaSession) {
  for (const [name, handler] of Object.entries({
    play,
    pause: () => audio.pause(),
    nexttrack: () => step(1),
    previoustrack: () => step(-1),
  })) {
    try {
      navigator.mediaSession.setActionHandler(name, handler);
    } catch {}
  }
}
function init() {
  if (state.ready) return Promise.resolve();
  if (!loading) loading = loadAudio().finally(() => (loading = null));
  return loading;
}
async function loadAudio() {
  try {
    db = await openDB(key, 1, {
      upgrade(database) {
        database.createObjectStore("songs", { keyPath: "id" });
      },
    });
    const all = (await db.getAll("songs")).sort((a, b) => a.order - b.order);
    const tracks = all.filter((t) => !t.ambient),
      recordings = all.filter((t) => t.ambient);
    registerSounds(recordings);
    update({ recordings });
    update({ tracks, ready: true });
    choose(
      tracks.find((x) => x.id === prefs.id) || tracks[0] || null,
      false,
      tracks.some((x) => x.id === prefs.id) ? prefs.time : 0,
    );
  } catch {
    message(
      "Music storage is unavailable. Check your browser storage settings.",
    );
  }
}
function inspect(file) {
  return new Promise((resolve, reject) => {
    const el = new Audio(),
      link = URL.createObjectURL(file);
    const timer = setTimeout(() => finish(false), 12000);
    function finish(ok) {
      clearTimeout(timer);
      const seconds = el.duration;
      el.onloadedmetadata = el.onerror = null;
      el.removeAttribute("src");
      el.load();
      URL.revokeObjectURL(link);
      if (ok && Number.isFinite(seconds) && seconds > 0) resolve(seconds);
      else reject(Error("Unplayable file"));
    }
    el.preload = "metadata";
    el.onloadedmetadata = () => finish(true);
    el.onerror = () => finish(false);
    el.src = link;
  });
}
async function add(files, ambient = false) {
  if (!files.length || state.busy || !db) return;
  const added = [];
  let duplicate = 0,
    failed = 0,
    full = false;
  update({ message: "" });
  for (const [i, file] of files.entries()) {
    update({ busy: "Adding " + (i + 1) + " of " + files.length + "…" });
    if (
      [...(ambient ? state.recordings : state.tracks), ...added].some(
        (x) => x.name === file.name && x.blob.size === file.size,
      )
    ) {
      duplicate++;
      continue;
    }
    try {
      if (
        !file.size ||
        !(
          /\.(mp3|m4a|wav|ogg|oga|opus|aac|flac|weba)$/i.test(file.name) ||
          file.type.startsWith("audio/")
        )
      )
        throw Error();
      const length = await inspect(file);
      const track = {
        id: crypto.randomUUID(),
        ambient,
        title: file.name.replace(/\.[^.]+$/, "") || file.name,
        name: file.name,
        length,
        blob: new Blob([await file.arrayBuffer()], { type: file.type }),
        order: (state.tracks.at(-1)?.order || 0) + i + 1,
      };
      await db.put("songs", track);
      added.push(track);
    } catch (e) {
      if (e.name === "QuotaExceededError") {
        full = true;
        break;
      }
      failed++;
    }
  }
  if (ambient) {
    const recordings = [...state.recordings, ...added];
    registerSounds(recordings);
    update({ busy: "", recordings });
    message(
      [
        added.length + " recordings added",
        failed ? "Some files could not be played" : "",
        duplicate ? "Duplicates skipped" : "",
        full ? "Storage full" : "",
      ]
        .filter(Boolean)
        .join(" · "),
    );
    return;
  }
  update({ busy: "", tracks: [...state.tracks, ...added] });
  if (added.length && state.list)
    patch({
      lists: journal().lists.map((l) =>
        l.id === state.list
          ? { ...l, ids: [...l.ids, ...added.map((t) => t.id)] }
          : l,
      ),
    });
  if (!state.current && added.length) choose(queue()[0] || null, false);
  message(
    [
      added.length
        ? added.length + " song" + (added.length === 1 ? "" : "s") + " added"
        : "",
      duplicate ? duplicate + " already in playlist" : "",
      failed ? failed + " unreadable. Try an unprotected MP3." : "",
      full ? "Storage full. Remaining songs were skipped." : "",
    ]
      .filter(Boolean)
      .join(" · "),
  );
}
async function remove(track) {
  if (
    state.busy ||
    !confirm(
      "Remove “" +
        track.title +
        "” from Folio? Your original file stays on your phone.",
    )
  )
    return;
  update({ busy: "Removing…" });
  try {
    await db.delete("songs", track.id);
    if (track.ambient) {
      const id = "file-" + track.id,
        recordings = state.recordings.filter((t) => t.id !== track.id);
      const strip = (layers) =>
        Object.fromEntries(Object.entries(layers).filter(([k]) => k !== id));
      setLayers(strip(currentLayers()));
      registerSounds(recordings);
      update({ recordings });
      patch({
        mixtures: (journal().mixtures || []).map((m) => ({
          ...m,
          layers: strip(m.layers),
        })),
      });
      message("Recording removed");
      return;
    }
    const index = state.tracks.indexOf(track);
    const tracks = state.tracks.filter((x) => x !== track);
    history = history.filter((id) => id !== track.id);
    update({ tracks });
    patch({
      lists: journal().lists.map((l) => ({
        ...l,
        ids: l.ids.filter((id) => id !== track.id),
      })),
    });
    if (state.current === track)
      choose(queue()[index] || queue()[0] || null, false);
    message("Song removed from Folio");
  } catch {
    message("Could not remove that song.");
  } finally {
    update({ busy: "" });
  }
}
function close() {
  update({ open: false });
  save();
}
export function MusicButton({ book }) {
  React.useEffect(() => {
    if (!book) return;
    let stale = false;
    const link =
      journal().environments?.[book.id]?.playlist || journal().links[book.id];
    if (link && journal().lists.some((l) => l.id === link))
      init().then(() => {
        if (!stale && state.ready) activate(link);
      });
    return () => {
      stale = true;
    };
  }, [book?.id]);
  const layers = useLayers();
  const playing = useSyncExternalStore(subscribe, () => state.playing);
  return (
    <button
      className={
        "musicButton" +
        (playing || Object.keys(layers).length ? " sounding" : "")
      }
      aria-label="Reading music"
      title="Reading music"
      onClick={() => {
        update({ open: true, book, time: audio.currentTime, message: "" });
        init();
      }}
    >
      {playing ? <AudioLines /> : <Music2 />}
    </button>
  );
}
export function Music() {
  const open = useMusicOpen();
  React.useEffect(() => {
    init();
  }, []);
  return open ? createPortal(<Player />, document.body) : null;
}
function Player() {
  const {
    tracks: all,
    list,
    book,
    current,
    playing,
    volume,
    time,
    shuffle,
    repeat,
    message: info,
    busy,
    ready,
  } = useSyncExternalStore(subscribe, snapshot);
  const { lists, links } = useJournal();
  const [editing, edit] = React.useState(false);
  const active = lists.find((l) => l.id === list);
  const tracks = queue();
  function membership(song) {
    const ids = active.ids.includes(song.id)
      ? active.ids.filter((id) => id !== song.id)
      : [...active.ids, song.id];
    if (patch({ lists: lists.map((l) => (l === active ? { ...l, ids } : l)) }))
      activate(list);
  }
  const sheet = useRef(),
    input = useRef();
  useLayoutEffect(() => {
    const el = sheet.current,
      previous = document.body.style.overflow;
    el.showModal();
    enter(el);
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  const Add = (
    <button
      className="primary"
      disabled={!!busy || !ready}
      onClick={() => input.current.click()}
    >
      <Plus />
      {busy || "Add songs"}
    </button>
  );
  return (
    <dialog
      ref={sheet}
      className="musicSheet"
      aria-label="Reading music"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section>
        <div className="row">
          <h2>Reading music</h2>
          <button aria-label="Close music" onClick={close}>
            <X />
          </button>
        </div>
        <input
          ref={input}
          hidden
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus"
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files);
            e.target.value = "";
            add(files);
          }}
        />
        <Atmosphere
          state={state}
          update={update}
          pause={pauseSongs}
          soften={soften}
          add={add}
          remove={remove}
        />
        <div className="mixes">
          <div className="row">
            <select
              aria-label="Playlist"
              value={list}
              onChange={(e) => {
                activate(e.target.value);
                edit(false);
              }}
            >
              <option value="">All songs</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <button
              disabled={!ready || !!busy}
              onClick={() => {
                const name = prompt("Name your playlist")?.trim().slice(0, 55);
                if (!name) return;
                const id = crypto.randomUUID();
                if (patch({ lists: [...lists, { id, name, ids: [] }] })) {
                  activate(id);
                  edit(true);
                }
              }}
            >
              <Plus />
              Playlist
            </button>
          </div>
          {active && (
            <>
              <div className="row">
                <button onClick={() => edit(!editing)}>
                  {editing ? "Done" : "Choose songs"}
                </button>
                <button
                  aria-label="Delete playlist"
                  onClick={() => {
                    if (
                      confirm("Delete this playlist? Your songs will stay.")
                    ) {
                      const next = Object.fromEntries(
                        Object.entries(links).filter(([, v]) => v !== list),
                      );
                      if (
                        patch({
                          lists: lists.filter((l) => l !== active),
                          links: next,
                        })
                      ) {
                        activate("");
                        edit(false);
                      }
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              {editing && (
                <div className="chooseSongs">
                  {all.length ? (
                    all.map((t) => (
                      <label key={t.id}>
                        <input
                          type="checkbox"
                          checked={active.ids.includes(t.id)}
                          onChange={() => membership(t)}
                        />
                        {t.title}
                      </label>
                    ))
                  ) : (
                    <small>Use Add songs to fill this playlist.</small>
                  )}
                </div>
              )}
              {book && (
                <button
                  className="subtle"
                  onClick={() =>
                    patch({
                      links: {
                        ...links,
                        [book.id]: links[book.id] === list ? "" : list,
                      },
                    })
                  }
                >
                  {links[book.id] === list ? "Unlink from " : "Use for "}
                  {book.title}
                </button>
              )}
            </>
          )}
        </div>
        {current ? (
          <>
            <div className="deck">
              <div className="songTitle">
                <div
                  className={"record" + (playing ? " spinning" : "")}
                  aria-hidden="true"
                />
                <div>
                  <small>{playing ? "Now playing" : "Ready to play"}</small>
                  <b>{current.title}</b>
                </div>
              </div>
              <input
                aria-label="Song position"
                type="range"
                min={0}
                max={current.length}
                step=".1"
                value={time}
                onChange={(e) => {
                  audio.currentTime = +e.target.value;
                  update({ time: +e.target.value });
                  save();
                }}
              />
              <div className="row times">
                <span>{duration(time)}</span>
                <span>{duration(current.length)}</span>
              </div>
              <div className="transport">
                <button
                  aria-label="Shuffle"
                  aria-pressed={shuffle}
                  onClick={() => {
                    history = [];
                    update({ shuffle: !shuffle });
                    save();
                  }}
                >
                  <Shuffle />
                </button>
                <button aria-label="Previous song" onClick={() => step(-1)}>
                  <SkipBack />
                </button>
                <button
                  className="playSong"
                  aria-label={playing ? "Pause" : "Play"}
                  onClick={toggle}
                >
                  {playing ? (
                    <Pause fill="currentColor" />
                  ) : (
                    <Play fill="currentColor" />
                  )}
                </button>
                <button aria-label="Next song" onClick={() => step(1)}>
                  <SkipForward />
                </button>
                <button
                  aria-label={"Repeat: " + repeat}
                  aria-pressed={repeat !== "off"}
                  onClick={() => {
                    const mode = { off: "all", all: "one", one: "off" }[repeat];
                    update({
                      repeat: mode,
                      message: {
                        off: "Repeat off",
                        all: "Repeat playlist",
                        one: "Repeat this song",
                      }[mode],
                    });
                    save();
                  }}
                >
                  {repeat === "one" ? <Repeat1 /> : <Repeat />}
                </button>
              </div>
            </div>
            <div className="levels">
              {volume ? <Volume2 /> : <VolumeX />}
              <input
                type="range"
                aria-label="Music volume"
                min="0"
                max="1"
                step=".01"
                value={volume}
                onChange={(e) => {
                  update({ volume: +e.target.value });
                  setLevel();
                  save();
                }}
              />
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <div className="row playlistTitle">
              <b>Playlist · {tracks.length}</b>
              {Add}
            </div>
          </>
        ) : (
          <div className="emptyMusic">
            <div className="record" />
            <h3>Music for your next chapter</h3>
            <p>
              Choose one or more audio files from your phone. Start with an MP3,
              then press Play and return to your book.
            </p>
            {Add}
          </div>
        )}
        {info && (
          <p role="status" className="musicInfo">
            {info}
          </p>
        )}
        <div className="trackList">
          {tracks.map((song) => (
            <div
              key={song.id}
              className={"song" + (song === current ? " chosen" : "")}
            >
              <button
                className="selectSong"
                aria-label={
                  (song === current && playing ? "Pause " : "Play ") +
                  song.title
                }
                onClick={() => {
                  if (song === current) toggle();
                  else {
                    history = [];
                    choose(song);
                  }
                }}
              >
                {song === current && playing ? <AudioLines /> : <Music2 />}
                <span>{song.title}</span>
                <small>{duration(song.length)}</small>
              </button>
              <button
                disabled={!!busy}
                aria-label={"Remove " + song.title}
                onClick={() => remove(song)}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </div>
        <small className="localMusic">
          Songs stay in this browser for offline listening. Keep your originals.
          Full ZIP backups include your songs and playlists.
        </small>
      </section>
    </dialog>
  );
}

export function useAudioLibrary() {
  const s = useSyncExternalStore(subscribe, snapshot);
  return {
    files: s.recordings,
    busy: !s.ready || !!s.busy,
    add,
    remove,
    songs: s.tracks,
    info: s.message,
  };
}
export function startSounds(cfg, page, playMusic = false, transition = false) {
  if (transition && ambientPaused()) return;
  if (cfg.turn || cfg.room || cfg.mix || cfg.mood || cfg.pins[page])
    try {
      prime();
    } catch {}
  const apply = () => {
    if (cfg.room || cfg.mix || cfg.mood || Object.keys(cfg.pins).length)
      setLayers(mixFor(cfg, page, journal()));
    if (playMusic && cfg.playlist) {
      const id = cfg.playlist === "all" ? "" : cfg.playlist;
      if (id && !journal().lists.some((l) => l.id === id))
        return toast("Choose an available playlist", "error");
      activate(id);
      if (state.current) play();
      else toast("This playlist is empty", "error");
    }
  };
  if (state.ready) apply();
  else
    init().then(() => {
      if (state.ready) apply();
    });
}
