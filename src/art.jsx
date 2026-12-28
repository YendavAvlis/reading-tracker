import { Picture } from "./Library";
import React from "react";
const palettes = [
  ["#193d40", "#edba65", "#82aa86", "#36665c", "#153936", "#092625"],
  ["#7e301b", "#fff0b0", "#ffad4b", "#db631f", "#942419", "#491828"],
  ["#092540", "#fff4bd", "#7092b9", "#35577c", "#142e51", "#081328"],
  ["#492347", "#fbe8c1", "#db9d95", "#925376", "#5f3257", "#291936"],
  ["#163d53", "#fce8ab", "#79b5ba", "#317485", "#183954", "#0c1c30"],
];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const noise = (i) => Math.abs(Math.sin(771 * i + 23) * 769) % 1;
function Pines({ x, y, h }) {
  return (
    <path
      transform={"translate(" + x + " " + y + ") scale(" + h / 100 + ")"}
      d="M0 -100L-9 -68 -5 -70 -16 -46 -10 -49 -21 -23 -14 -26 -26 0 26 0 14 -26 21 -23 10 -49 16 -46 5 -70 9 -68Z"
    />
  );
}
export function Panorama() {
  return (
    <svg
      className="panorama"
      viewBox="0 0 1080 320"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#825575" />
          <stop offset=".42" stopColor="#ef906d" />
          <stop offset=".76" stopColor="#ffc57e" />
        </linearGradient>
        <linearGradient id="shade">
          <stop stopColor="#201c35" />
          <stop offset=".37" stopColor="#29203b" stopOpacity=".94" />
          <stop offset=".69" stopColor="#44203d" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H1080V320H0Z" />
      {range(95).map((i) => (
        <circle
          key={i}
          cx={noise(i) * 1080}
          cy={noise(i + 45) * 105}
          r={noise(i + 66) * 1.4}
          fill="#fff2cd"
        />
      ))}
      <circle cx="840" cy="147" r="97" fill="#ffcc83" opacity=".28" />
      <circle cx="840" cy="147" r="77" fill="#ffe09c" />
      <path
        fill="#ffc897"
        opacity=".65"
        d="M550 108l145 -4 49 4 -81 4ZM868 93l98 -8 114 6ZM610 142l112 -10 70 9Z"
      />
      <path
        fill="#bf6370"
        d="M0 200L554 93 635 125 696 106 760 165 781 156 833 192 967 114 982 123 1080 42V320H0Z"
      />
      <path
        fill="#854463"
        d="M0 100L553 145 616 129 696 170 741 167 797 203 845 206 929 163 1005 154 1080 90V320H0Z"
      />
      <g fill="#4a2c4f">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g
            key={i}
            transform={
              "translate(" +
              (859 + i * 14) +
              " " +
              [150, 127, 137, 99, 118, 143][i] +
              ")"
            }
          >
            <path d="M-7 85V0H-10L0 -32 10 0H7V85Z" />
            <path fill="#ffc882" d="M-2 5h3v9h-3Z" />
          </g>
        ))}
        <path d="M0 100L535 128 649 184 790 247 845 205 857 176 928 163 959 190 1080 135V320H0Z" />
      </g>
      <path
        fill="#291e39"
        d="M0 105L504 123 645 208 763 267 890 251 971 207 1080 167V320H0Z"
      />
      {[0, 1].map((k) => (
        <g key={k} fill={k ? "#161528" : "#291e39"}>
          {range(118).map((i) => {
            let x = 486 + i * 5.2;
            return (
              <Pines
                key={i}
                x={x}
                y={285 - Math.abs(x - 805) * 0.42 + k * 54}
                h={
                  (15 + noise(i + 13 * k) * 65) *
                  (Math.abs(x - 814) / 178 + 0.12)
                }
              />
            );
          })}
          <path
            d={
              "M421 320V" +
              (110 + k * 62) +
              "Q820 " +
              (351 + k * 52) +
              " 1080 " +
              (170 + k * 42) +
              "V320Z"
            }
          />
        </g>
      ))}
      <path
        d="M743 100q6 -2 12 5q1 -9 11 -12m-40 -7q6 -1 9 4q1 -7 7 -8m30 40q6 -2 9 3q2 -7 9 -9"
        stroke="#542941"
        strokeWidth="2"
        fill="none"
      />
      <path fill="url(#shade)" d="M0 0H1080V320H0Z" />
    </svg>
  );
}
export function Cover({ b }) {
  return (
    <Picture b={b}>
      <Art b={b} />
    </Picture>
  );
}
function Art({ b }) {
  let [a, c, d, e, f, g] = palettes[b.art],
    desert = b.art === 1,
    space = b.art === 2;
  return (
    <div className="cover" style={{ background: a, color: c }}>
      <svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true">
        {range(42).map((i) => (
          <circle
            key={i}
            fill={c}
            cx={noise(i) * 200}
            cy={noise(71 + i) * 158}
            r={noise(i + 12) * 1.2}
          />
        ))}
        <circle cx={space ? 134 : 100} cy="158" r={desert ? 68 : 49} fill={c} />
        {space && (
          <>
            <circle fill={d} cx="143" cy="150" r="47" />
            <ellipse
              transform="rotate(-23 134 158)"
              fill="none"
              stroke={c}
              cx="134"
              cy="158"
              rx="95"
              ry="12"
            />
          </>
        )}
        <path
          fill={d}
          d={
            desert
              ? "M0 134Q90 214 200 157V300H0Z"
              : "M0 145L42 176 102 115 141 166 173 147 200 172V300H0Z"
          }
        />
        {!desert && (
          <path
            fill={c}
            d="M62 156L102 115 134 157 105 136 111 153 95 137 84 153 86 141Z"
          />
        )}
        <path fill={e} d="M0 165Q66 227 200 174V300H0Z" />
        <path fill={f} d="M0 229Q148 170 200 197V300H0Z" />
        <g fill={g}>
          {!desert &&
            range(28).map((i) => (
              <Pines
                key={i}
                x={i * 8}
                y={251}
                h={17 + noise(i) * Math.abs(100 - i * 8)}
              />
            ))}
          <path d="M0 214Q91 275 200 208V300H0Z" />
        </g>
        <rect
          x="9"
          y="8"
          width="182"
          height="284"
          fill="none"
          stroke={c}
          opacity=".56"
        />
      </svg>
      <div
        className="lettering"
        style={{
          fontSize:
            b.title.length > 21
              ? "11cqw"
              : b.title.length > 10
                ? "13cqw"
                : "17cqw",
        }}
      >
        {b.title}
      </div>
      <div className="author">{b.author}</div>
    </div>
  );
}
