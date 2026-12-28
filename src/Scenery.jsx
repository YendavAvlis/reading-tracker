import React, { useId, useRef, useEffect } from "react";
import { moodAt, roomFor } from "./worlds.mjs";

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export function Landscape({ room: r }) {
  const id = useId().replace(/:/g, "");
  const { ink, sky, light, effect } = r;
  const space = ["warp", "stars"].includes(effect),
    woods = ["snow", "flies"].includes(effect);
  return (
    <svg
      className="landscape"
      aria-hidden="true"
      viewBox="0 0 300 145"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".25" y2="1">
          <stop stopColor={ink} />
          <stop offset=".67" stopColor={sky} />
          <stop offset="1" stopColor={light} />
        </linearGradient>
      </defs>
      <path fill={"url(#" + id + ")"} d="M0 0H300V145H0z" />
      <g fill={light}>
        {repeat(43, (i) => (
          <circle
            key={i}
            cx={11 + ((i * 61) % 289)}
            cy={9 + ((i * 49) % 81)}
            r={i % 4 === 1 ? 1.1 : 0.55}
          />
        ))}
        <circle cx="216" cy="54" r="43" opacity=".12" />
        <circle cx="216" cy="54" r="32" opacity=".18" />
        <circle cx="216" cy="54" r="25" />
      </g>
      {space && (
        <g>
          <circle cx="208" cy="49" r="20" fill={sky} />
          <ellipse
            cx="216"
            cy="54"
            rx="60"
            ry="9"
            transform="rotate(-19 216 54)"
            stroke={light}
            strokeWidth="3"
            fill="none"
          />
          <circle cx="112" cy="34" r="9" fill={light} />
        </g>
      )}
      <g fill={ink}>
        <path
          opacity=".38"
          d="M0 72L30 84L73 52L105 73L118 68L170 95L218 78L236 83L275 59L300 72V145H0Z"
        />
        <path
          opacity=".68"
          d="M0 93L62 67L99 93L134 83L202 113L267 85L300 91V145H0Z"
        />
        <path d="M0 93Q76 126 131 113T229 110L300 91V145H0Z" />
        {woods &&
          repeat(17, (i) => (
            <path
              key={i}
              transform={
                "translate(" +
                (i < 10 ? i * 13 : 95 + i * 13) +
                " " +
                (107 + (i % 4) * 4) +
                ") scale(" +
                (0.46 + ((i * 7) % 11) / 15) +
                ")"
              }
              d="M0 0L-17 0L-8 -16H-14L-6 -34H-10L0 -62L10 -34H6L14 -16H8L17 0z"
            />
          ))}
        {r.id === "winter" && (
          <g>
            <path d="M137 113V84L169 62L200 84V117Z" />
            <path d="M130 87L169 60L207 87" stroke="#f4f7ff" strokeWidth="4" />
            <path fill={light} d="M149 90h10v11h-10zm28 0h10v11h-10Z" />
          </g>
        )}
        {["kingdom", "tower", "gothic"].includes(r.id) &&
          repeat(5, (i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (63 + 22 * i) +
                " " +
                (11 + Math.abs(2 - i) * 15) +
                ")"
              }
            >
              <path d="M0 108V38H-4L10 6L24 38H20V108Z" />
              <path d="M8 45h4v13H8zm0 20h4v7H8z" fill={light} />
            </g>
          ))}
        {["library", "archive", "writer", "cafe", "gothic"].includes(r.id) && (
          <g>
            <path
              fillRule="evenodd"
              d="M0 0H300V145H0ZM144 123H275V69Q275 15 209 9Q144 15 144 69Z"
              opacity=".86"
            />
            <path d="M208 9V123M144 72H275" stroke={ink} strokeWidth="4" />
            {r.id !== "cafe" &&
              repeat(3, (k) => (
                <g key={k} transform={"translate(5 " + (8 + k * 38) + ")"}>
                  {repeat(14, (i) => (
                    <rect
                      key={i}
                      x={i * 8}
                      y={(i * 17) % 12}
                      width={6}
                      height={30 - ((i * 17) % 12)}
                      fill={i % 4 === 0 ? light : sky}
                      opacity={0.35 + (i % 4) * 0.12}
                    />
                  ))}
                  <path d="M0 32H120" stroke={sky} strokeWidth="3" />
                </g>
              ))}
            {r.id === "cafe" ? (
              <g fill={light}>
                <path d="M67 0V36L43 55H91L69 36V0ZM117 0V20L100 35H134L119 20V0Z" />
                <path d="M101 98h32q0 27-16 27t-16-27" />
                <circle
                  cx="134"
                  cy="108"
                  r="7"
                  stroke={light}
                  strokeWidth="3"
                  fill="none"
                />
              </g>
            ) : (
              <g fill={light}>
                <path d="M151 124V87H161V124ZM156 85q-9-4 0-17q8 13 0 17" />
                <circle cx="156" cy="79" r="17" opacity=".2" />
                <path d="M179 117q19-6 32 2q12-8 33-3l-5 8h-58Z" />
              </g>
            )}
          </g>
        )}
        {effect === "current" && (
          <g>
            <path d="M0 0H160L117 14H0ZM0 124H300V145H0ZM37 0H48V110H37ZM251 0H259V101H251Z" />
            {repeat(4, (i) => (
              <g
                key={i}
                transform={
                  "translate(" + (53 + i * 39) + " " + (i % 2) * 25 + ")"
                }
              >
                <path
                  d="M19 25V55L4 81Q1 86 8 86H40Q46 86 42 81L27 55V25Z"
                  stroke={light}
                  strokeWidth="2"
                />
                <path d="M15 68H31L38 82H8Z" fill={light} />
              </g>
            ))}
            <path
              d="M42 16L92 36L112 21L142 45L171 20L210 41L253 22"
              stroke={light}
              fill="none"
              strokeWidth="2"
            />
          </g>
        )}
        {space && r.id !== "ship" && (
          <g>
            <path d="M42 126V90H139V126ZM46 90a44 44 0 0 1 88 0Z" />
            <path d="M90 56l47-31l7 12l-47 30Z" />
            <path d="M52 102h72M90 52V89" stroke={sky} strokeWidth="4" />
          </g>
        )}
        {r.id === "ship" && (
          <g>
            <path d="M0 0H300L273 11H198L156 123H143L186 11H41L73 123H63L30 12H0ZM0 115L81 108H143L300 119V145H0Z" />
            <path d="M80 120h50m12 0h12" stroke={light} strokeWidth="4" />
          </g>
        )}
        {r.id === "sea" && (
          <g>
            {repeat(10, (i) => (
              <path
                key={i}
                transform={
                  "translate(" +
                  (20 + 23 * i) +
                  " " +
                  (30 + ((i * 23) % 61)) +
                  ")"
                }
                d="M0 0q9 -8 20 0q-11 8-20 0l-6 5v-10Z"
              />
            ))}
            {repeat(12, (i) => (
              <path
                key={i}
                transform={"translate(" + i * 29 + " 145)"}
                d="M0 0Q-20 -20 2 -60Q-5 -28 9 -23L17 -39L12 0Z"
              />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
// A transparent overlay leaves text selection and page gestures untouched.
export function Weather({ cfg, page, quiet, preview = false }) {
  const ref = useRef(),
    m = moodAt(cfg, page),
    room = roomFor(cfg.room);
  const effect = m?.effect || room?.effect;
  const mode = quiet ? "Reduced motion" : cfg.mode;
  const color = preview
    ? room?.light || "#ffeac1"
    : m?.tint || room?.sky || "#817dc5";
  useEffect(() => {
    if (!effect || !cfg.intensity) return;
    const el = ref.current,
      c = el.getContext("2d"),
      cin = mode === "Cinematic";
    if (!c) return;
    let id,
      last = -1e3,
      w,
      h;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const amount = preview ? 27 : cin ? 68 : 36;
    function resize() {
      w = el.width = el.clientWidth;
      h = el.height = el.clientHeight;
      restart();
    }
    function paint(ts) {
      const still =
        media.matches || mode === "Reduced motion" || mode === "Battery saver";
      if (!still && !document.hidden) id = requestAnimationFrame(paint);
      if (!still && ts - last < 1000 / (cin ? 60 : 30) - 0.6) return;
      last = ts;
      const t = still ? 0 : ts / 1000;
      c.clearRect(0, 0, w, h);
      const rain = ["rain", "storm"].includes(effect);
      const gold = ["candle", "dust", "flies"].includes(effect);
      const flash =
        effect === "storm" && !still
          ? Math.pow(Math.max(0, Math.sin(0.46 * t)), 132)
          : 0;
      if (flash > 0.015) {
        c.beginPath();
        c.moveTo(w - 12, 0);
        c.lineTo(w - 41, h * 0.13);
        c.lineTo(w - 27, h * 0.125);
        c.lineTo(w - 58, h * 0.24);
        c.strokeStyle = "#ddcbff";
        c.globalAlpha = flash * 0.24;
        c.stroke();
      }
      const light = gold
        ? 0.21 + 0.032 * Math.sin(4 * t) + 0.022 * Math.sin(7 * t)
        : 0.11 + flash * 0.17;
      for (const x of [0, w]) {
        const g = c.createRadialGradient(
          x,
          h * 0.63,
          0,
          x,
          h * 0.63,
          Math.max(w * 0.5, h * 0.62),
        );
        g.addColorStop(0, color);
        g.addColorStop(1, "transparent");
        c.globalAlpha = light;
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      c.fillStyle = c.strokeStyle = el.closest('.reader[data-scene="dark"]')
        ? room?.light || "#ffeac1"
        : color;
      for (let i = 1; i <= amount; i++) {
        const seed = ((i * 137.03) % 83) / 83,
          speed = 8 + seed * 26;
        const x = preview
          ? (i * 151 + t * 4) % w
          : (i % 2 ? w : 0) +
            (i % 2 ? -1 : 1) *
              (3 + seed * Math.min(w * 0.12, 84) + Math.sin(t * 0.47 + i) * 6);
        const fall = rain || effect === "petals" || effect === "snow";
        let y =
          (((i * 97 + t * (fall ? 1 : -1) * speed * (rain ? 3 : 0.47)) % h) +
            h) %
          h;
        c.globalAlpha =
          (preview ? 0.74 : 0.7) * (0.68 + 0.29 * Math.cos(t * (1 + seed) + i));
        c.beginPath();
        if (rain) {
          c.ellipse(x, y, 1 + seed, 2 + seed, 0, 0, Math.PI * 2);
          c.fill();
          c.moveTo(x, y);
          c.lineTo(x + 1, y - 6 - seed * 14);
          c.stroke();
        } else if (effect === "warp") {
          c.moveTo(x, y);
          c.lineTo(x + (x - w / 2) * 0.035, y + (y - h / 2) * 0.045);
          c.stroke();
        } else if (effect === "stars" && i % 4 === 0) {
          c.moveTo(x - 3, y);
          c.lineTo(x + 3, y);
          c.moveTo(x, y - 4);
          c.lineTo(x, y + 4);
          c.stroke();
        } else if (effect === "flies") {
          c.arc(x, y, 1.5, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha *= 0.22;
          c.beginPath();
          c.arc(x, y, 5, 0, Math.PI * 2);
          c.fill();
        } else if (effect === "current") {
          c.moveTo(x, y);
          c.lineTo(x + 4, y - 7);
          c.lineTo(x - 3, y - 8);
          c.lineTo(x + 1, y - 17);
          c.stroke();
        } else if (effect === "water") {
          c.arc(x, y, seed * 6 + 0.8, 0, Math.PI * 2);
          c.stroke();
        } else {
          c.ellipse(
            x,
            y,
            (effect === "petals" ? 4 : 1.8) * seed + 1,
            1 + seed,
            t + i,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
    }
    function restart() {
      cancelAnimationFrame(id);
      last = -1e3;
      paint(performance.now());
    }
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    media.addEventListener("change", restart);
    document.addEventListener("visibilitychange", restart);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      media.removeEventListener("change", restart);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [effect, color, mode, preview, cfg.intensity]);
  if (!effect || !cfg.intensity) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="weather"
      style={{ opacity: cfg.intensity / 100 }}
    />
  );
}
