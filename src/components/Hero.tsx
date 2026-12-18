import { useTrip } from "../state/TripContext";
import { useMediaQuery } from "../lib/hooks";
import { daysBetween, fmtDay, parseDay, today } from "../lib/utils";
import s from "./Hero.module.css";

function Pine({ x, y, scale, color }: { x: number; y: number; scale: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-4" y="-4" width="8" height="12" fill="#5a4030" />
      <path d="M0 -100 L22 -58 L12 -60 L30 -24 L16 -26 L36 4 L-36 4 L-16 -26 L-30 -24 L-12 -60 L-22 -58Z" fill={color} />
      <path d="M0 -100 L10 -80 L0 -84 L-10 -80Z M-18 -36 L0 -44 L18 -36 L0 -32Z M-26 0 L0 -8 L26 0Z" fill="#fff" opacity=".9" />
    </g>
  );
}

function Birch({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-3" y="-90" width="6" height="94" rx="3" fill="#f4f1ea" />
      <path d="M-3 -70h4M0 -50h3M-3 -30h4M0 -14h3" stroke="#3b3a36" strokeWidth="2" />
      <path d="M0 -84 l-14 -12 M0 -64 l12 -12 M0 -44 l-12 -8" stroke="#8a7a6a" strokeWidth="1.5" />
      <circle cx="-10" cy="-92" r="8" fill="#e9eee9" />
      <circle cx="9" cy="-74" r="7" fill="#e9eee9" />
    </g>
  );
}

const FAR: [number, number][] = [[40, 312], [95, 318], [150, 308], [470, 300], [520, 306], [600, 298], [1120, 300], [1170, 306]];
const NEAR_PINES: [number, number, number][] = [[60, 380, 1.25], [170, 395, 1.05], [640, 372, 0.9], [1110, 388, 1.3]];
const BIRCHES: [number, number, number][] = [[260, 378, 1.1], [700, 370, 0.95], [1180, 372, 0.85]];

function Scene() {
  // On phones, anchor the picture to the right so the cabin stays in view.
  const phone = useMediaQuery("(max-width: 720px)");
  return (
    <svg className={s.scene} viewBox="0 0 1200 440" preserveAspectRatio={phone ? "xMaxYMax slice" : "xMidYMax slice"} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9ddd8" />
          <stop offset="1" stopColor="#f1f4ee" />
        </linearGradient>
        <radialGradient id="warm">
          <stop offset="0" stopColor="#ffcf73" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffcf73" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="440" fill="url(#sky)" />
      <circle cx="250" cy="150" r="64" fill="#fff8e8" opacity=".8" />
      <path d="M0 250 L120 170 L210 220 L330 130 L450 215 L560 165 L700 240 L820 150 L960 230 L1080 175 L1200 220 V440 H0Z" fill="#aac4bd" />
      <path d="M330 130 L362 152 L346 150 L330 162 L314 150 L300 152Z M820 150 L850 170 L835 168 L820 178 L806 168 L792 170Z M1080 175 L1104 192 L1090 190 L1080 198 L1068 190 L1056 192Z" fill="#fff" />
      <path d="M0 300 C180 270 360 290 560 280 S940 255 1200 285 V440 H0Z" fill="#e6eeea" />
      {FAR.map(([x, y], i) => (
        <Pine key={i} x={x} y={y} scale={0.55 + (i % 3) * 0.08} color="#4b6b5c" />
      ))}
      <path d="M0 350 C220 330 470 345 700 338 S1020 325 1200 342 V440 H0Z" fill="#fbfcfa" />
      <g transform="translate(760 222)">
        <ellipse cx="120" cy="150" rx="190" ry="40" fill="url(#warm)" />
        <rect x="170" y="10" width="22" height="44" rx="3" fill="#7b7f7a" />
        <rect x="166" y="6" width="30" height="10" rx="5" fill="#fff" />
        <g className={s.smoke} fill="#fff">
          <circle cx="181" cy="-6" r="9" />
          <circle cx="190" cy="-22" r="12" />
          <circle cx="182" cy="-42" r="14" />
        </g>
        <path d="M10 70 H230 V146 H10Z" fill="#8a5a3b" />
        <path d="M10 82 H230 M10 95 H230 M10 108 H230 M10 121 H230 M10 134 H230" stroke="#6e4429" strokeWidth="2.5" />
        <path d="M-14 78 L120 14 L254 78 L244 86 L120 28 L-4 86Z" fill="#5d7a4f" />
        <path d="M-20 76 Q120 -6 260 76 Q262 88 250 86 Q120 24 -10 86 Q-24 88 -20 76Z" fill="#fff" />
        <path d="M10 70 L120 22 L230 70Z" fill="#6e4429" />
        <g fill="#ffcf73" stroke="#fff" strokeWidth="5">
          <rect x="36" y="92" width="38" height="34" rx="2" />
          <rect x="166" y="92" width="38" height="34" rx="2" />
        </g>
        <path d="M55 92 V126 M36 109 H74 M185 92 V126 M166 109 H204" stroke="#fff" strokeWidth="3.5" />
        <rect x="102" y="96" width="36" height="50" rx="3" fill="#2e4a3d" stroke="#fff" strokeWidth="4" />
        <circle cx="130" cy="122" r="2.5" fill="#ffcf73" />
        <path d="M0 146 Q120 132 240 146" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
      {NEAR_PINES.map(([x, y, sc], i) => (
        <Pine key={i} x={x} y={y} scale={sc} color="#2e4a3d" />
      ))}
      {BIRCHES.map(([x, y, sc], i) => (
        <Birch key={i} x={x} y={y} scale={sc} />
      ))}
    </svg>
  );
}

function Countdown({ start, end }: { start: Date; end: Date }) {
  const t = today();
  const d = daysBetween(t, start);
  if (d > 1) return <span className={`${s.chip} ${s.hot}`}>{d} days to go</span>;
  if (d === 1) return <span className={`${s.chip} ${s.hot}`}>Tomorrow!</span>;
  if (d === 0) return <span className={`${s.chip} ${s.hot}`}>Today!</span>;
  if (t <= end) return <span className={`${s.chip} ${s.hot}`}>Day {daysBetween(start, t) + 1}</span>;
  return <span className={s.chip}>Post your photos!</span>;
}

export function Hero() {
  const { data } = useTrip();
  const info = data.info;
  const start = parseDay(info.start_date);
  const end = parseDay(info.end_date) || start;
  const going = data.members.filter((m) => m.status === "going").length;
  const meta = [
    start ? fmtDay(start) + (end && end.getTime() !== start.getTime() ? " – " + fmtDay(end) : "") : "",
    info.place || "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <header className={s.hero}>
        <Scene />
        <div className={s.cardWrap}>
          <div className={s.titleCard}>
            <h1>{info.name || "Cabin trip"}</h1>
            <p className={s.meta}>{meta || "Add dates and place under Info"}</p>
            <div className={s.chips}>
              {start && end && <Countdown start={start} end={end} />}
              <span className={s.chip}>{going} going</span>
              {data.plan.length > 0 && <span className={s.chip}>{data.plan.length} plans</span>}
            </div>
          </div>
        </div>
      </header>
      <div className={s.knit} aria-hidden="true" />
    </>
  );
}
