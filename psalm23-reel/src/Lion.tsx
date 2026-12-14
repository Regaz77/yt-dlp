import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/fonts';
import lionTiming from '../public/words_lion.json';
import {buildGroups, Group, Word} from './script';

// Psalm 23 over a single plate (Lion of Judah). One image, many "shots":
// every shot is a crop of the plate, framed on a focal point, with push-through cuts.

const SANS = 'Inter Tight';
const SERIF = 'Instrument Serif';
loadFont({family: SANS, url: staticFile('fonts/inter-tight-latin-700-normal.woff2'), weight: '700'});
loadFont({family: SERIF, url: staticFile('fonts/instrument-serif-latin-400-italic.woff2'), style: 'italic', weight: '400'});

export const LION_DURATION = lionTiming.duration;
const groups = buildGroups(lionTiming);
const W = 1080;
const H = 1920;
const GOLD = '#F7DE9C';
const EMBER = '#FFB067';

// ---------- shots ----------
// focus/anchor in % (image / screen); z = zoom of the plate
type Frame = {z: number; f: [number, number]};
type Shot = {start: number; from: Frame; to: Frame; anchor: [number, number]; grade?: number};
const g = (i: number) => groups[i].start;
const SHOTS: Shot[] = [
  {start: 0, from: {z: 1.0, f: [50, 42]}, to: {z: 1.14, f: [55, 30]}, anchor: [50, 40]}, // reveal
  {start: g(2) - 0.45, from: {z: 2.15, f: [57, 15]}, to: {z: 1.9, f: [56, 17]}, anchor: [50, 30]}, // the eyes: "The Lord"
  {start: g(4) - 0.45, from: {z: 1.3, f: [44, 30]}, to: {z: 1.42, f: [54, 33]}, anchor: [50, 38]}, // burning mane
  {start: g(8) - 0.45, from: {z: 1.75, f: [86, 44]}, to: {z: 1.6, f: [78, 22]}, anchor: [50, 42]}, // light over the far city
  {start: g(12) - 0.5, from: {z: 1.75, f: [46, 52]}, to: {z: 1.5, f: [50, 46]}, anchor: [50, 40], grade: 0.72}, // dark rocks, paws: the valley
  {start: g(15) - 0.12, from: {z: 2.45, f: [55, 21]}, to: {z: 2.2, f: [55, 20]}, anchor: [50, 32]}, // the roar: "fear no evil"
  {start: g(19) - 0.45, from: {z: 1.3, f: [55, 28]}, to: {z: 1.48, f: [55, 25]}, anchor: [50, 35]}, // table: lion standing guard
  {start: g(25) - 0.45, from: {z: 1.55, f: [76, 16]}, to: {z: 1.35, f: [70, 20]}, anchor: [50, 34]}, // goodness & mercy: rays
  {start: g(28) - 0.45, from: {z: 2.0, f: [90, 45]}, to: {z: 1.75, f: [88, 44]}, anchor: [55, 40]}, // house of the Lord: the city
  {start: g(30) - 0.35, from: {z: 1.3, f: [52, 32]}, to: {z: 1.0, f: [50, 40]}, anchor: [50, 40]}, // for ever: pull back
];
const T_IN = 0.55;

const place = (fr: Frame, a: [number, number]) => {
  const tx = Math.min(0, Math.max(W - fr.z * W, (a[0] / 100) * W - fr.z * (fr.f[0] / 100) * W));
  const ty = Math.min(0, Math.max(H - fr.z * H, (a[1] / 100) * H - fr.z * (fr.f[1] / 100) * H));
  return {tx, ty};
};

// impacts: shake + flash on the strongest words
const word = (gi: number, text: string) => groups[gi].lines.flat().find((w) => w.text.toLowerCase().startsWith(text))!.t;
const IMPACTS = [word(2, 'lord'), word(15, 'no'), word(21, 'enemies'), word(30, 'for')];
const emphasisTimes = groups.flatMap((gr) => gr.lines.flat().filter((w) => w.style !== 'sans').map((w) => w.t));

const ShotLayer: React.FC<{s: Shot; next?: Shot; t: number}> = ({s, next, t}) => {
  const end = next ? next.start + T_IN : LION_DURATION;
  if (t < s.start || t > end) return null;
  const k = Easing.bezier(0.33, 0, 0.2, 1)(Math.min(1, Math.max(0, (t - s.start) / (end - s.start))));
  const z = s.from.z + (s.to.z - s.from.z) * k;
  const fr: Frame = {z, f: [s.from.f[0] + (s.to.f[0] - s.from.f[0]) * k, s.from.f[1] + (s.to.f[1] - s.from.f[1]) * k]};
  const inP = s.start === 0 ? 1 : interpolate(t - s.start, [0, T_IN], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const outP = next ? interpolate(t - next.start, [0, T_IN], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)}) : 0;
  const push = (1 + 0.22 * (1 - inP)) * (1 + 0.3 * outP);
  const {tx, ty} = place(fr, s.anchor);
  const blur = 20 * (1 - inP) + 24 * outP;
  return (
    <AbsoluteFill style={{opacity: s.start === 0 ? 1 : inP, transform: `scale(${push})`, filter: `blur(${blur}px) brightness(${s.grade ?? 1})`}}>
      <div style={{position: 'absolute', width: W, height: H, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${z})`}}>
        <Img src={staticFile('lion.png')} style={{width: W, height: H}} />
      </div>
    </AbsoluteFill>
  );
};

const Camera: React.FC<{t: number; children: React.ReactNode}> = ({t, children}) => {
  let punch = 0;
  for (const et of emphasisTimes) {
    const d = t - et;
    if (d >= 0 && d < 1.6) punch += 0.03 * Math.sin(Math.min(1, d / 0.35) * Math.PI / 2) * Math.exp(-d * 1.4);
  }
  let sx = 0, sy = 0;
  for (const it of IMPACTS) {
    const d = t - it;
    if (d >= 0 && d < 0.9) {
      const a = 16 * Math.exp(-d * 5.5);
      sx += Math.sin(d * 63) * a;
      sy += Math.cos(d * 51) * a * 0.8;
      punch += 0.05 * Math.exp(-d * 3);
    }
  }
  const bx = Math.sin(t * 0.7) * 4 + Math.sin(t * 1.9) * 1.5 + sx;
  const by = Math.cos(t * 0.55) * 5 + sy;
  return <AbsoluteFill style={{transform: `translate(${bx}px, ${by}px) scale(${1.02 + punch})`}}>{children}</AbsoluteFill>;
};

// ---------- atmosphere ----------
const rand = (seed: number) => {
  let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const EMBERS = Array.from({length: 85}, (_, i) => ({
  x: rand(i) * W,
  speed: 70 + rand(i + 100) * 170,
  size: 2 + rand(i + 200) ** 2 * 9,
  off: rand(i + 300) * (H + 300),
  sway: 20 + rand(i + 400) * 60,
  freq: 0.4 + rand(i + 500) * 1.3,
  ph: rand(i + 600) * 6.28,
  depth: rand(i + 700),
}));
const Embers: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
    {EMBERS.map((e, i) => {
      const y = H + 150 - ((t * e.speed + e.off) % (H + 300));
      const x = e.x + Math.sin(t * e.freq + e.ph) * e.sway + t * 14 * (e.depth - 0.3);
      const flick = 0.55 + 0.45 * Math.sin(t * (3 + e.freq * 4) + e.ph);
      const s = e.size * (0.6 + e.depth);
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: ((x % W) + W) % W,
            top: y,
            width: s,
            height: s,
            borderRadius: '50%',
            background: `rgba(255,${150 + Math.round(e.depth * 70)},70,${0.85 * flick})`,
            boxShadow: `0 0 ${s * 3}px ${s}px rgba(255,120,40,${0.45 * flick})`,
            filter: e.depth < 0.25 ? 'blur(3px)' : undefined,
          }}
        />
      );
    })}
  </AbsoluteFill>
);

const Light: React.FC<{t: number}> = ({t}) => {
  // fire flicker + slow god-ray sweep from the upper right
  const flick = 0.1 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 12.9 + 1.3) + 0.03 * Math.sin(t * 3.1);
  const rot = -28 + Math.sin(t * 0.18) * 6;
  return (
    <>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 40% at 50% 22%, rgba(255,150,60,${flick}) 0%, rgba(0,0,0,0) 70%)`, mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.22, overflow: 'hidden'}}>
        <div
          style={{
            position: 'absolute',
            left: '20%',
            top: '-40%',
            width: '160%',
            height: '160%',
            transformOrigin: '70% 0%',
            transform: `rotate(${rot}deg)`,
            background: 'repeating-linear-gradient(90deg, rgba(255,220,150,0) 0px, rgba(255,220,150,.55) 40px, rgba(255,220,150,0) 110px, rgba(255,220,150,0) 190px)',
            filter: 'blur(28px)',
            maskImage: 'linear-gradient(180deg, #000 0%, rgba(0,0,0,.4) 45%, transparent 75%)',
            WebkitMaskImage: 'linear-gradient(180deg, #000 0%, rgba(0,0,0,.4) 45%, transparent 75%)',
          }}
        />
      </AbsoluteFill>
    </>
  );
};

// ---------- captions ----------
const wordBase = (w: Word): React.CSSProperties =>
  w.style === 'sans'
    ? {fontFamily: SANS, fontWeight: 700, fontSize: 94, letterSpacing: '-0.055em', color: '#FFF8EC'}
    : {fontFamily: SERIF, fontStyle: 'italic', fontSize: 166, letterSpacing: '-0.035em', color: w.style === 'gold' ? GOLD : EMBER, lineHeight: 0.8};

const WordEl: React.FC<{w: Word; fps: number; frame: number}> = ({w, fps, frame}) => {
  const f = frame - Math.round((w.t - 0.06) * fps);
  if (f < 0) return <span style={{opacity: 0, display: 'inline-block', ...wordBase(w)}}>{w.text}</span>;
  const isEm = w.style !== 'sans';
  const p = interpolate(f, [0, isEm ? 16 : 12], [0, 1], {extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)});
  const op = interpolate(f, [0, isEm ? 8 : 6], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const glowCol = w.style === 'gold' ? '255,205,110' : '255,140,60';
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: op,
        filter: `blur(${(isEm ? 14 : 10) * (1 - p)}px)`,
        transform: `translate3d(0, ${(isEm ? 6 : 18) * (1 - p)}px, 0) scale(${isEm ? 1.12 - 0.12 * p : 0.97 + 0.03 * p})`,
        willChange: 'transform, opacity, filter',
        backfaceVisibility: 'hidden',
        transformOrigin: '50% 70%',
        textShadow: isEm ? `0 0 38px rgba(${glowCol},.5), 0 6px 26px rgba(0,0,0,.7)` : '0 4px 22px rgba(0,0,0,.75), 0 1px 3px rgba(0,0,0,.6)',
        ...wordBase(w),
      }}
    >
      {w.text}
    </span>
  );
};

// captions live in the dark lower half of the plate
const LAYOUTS = [
  {top: 60, offsets: [-70, 60]},
  {top: 57, offsets: [50, -40]},
  {top: 62, offsets: [-30, 80]},
  {top: 58, offsets: [70, -60]},
];

const GroupEl: React.FC<{gr: Group; t: number; fps: number; frame: number}> = ({gr, t, fps, frame}) => {
  if (t < gr.start - 0.1 || t > gr.end + gr.exit) return null;
  const out = interpolate(t, [gr.end, gr.end + gr.exit], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const L = LAYOUTS[gr.idx % LAYOUTS.length];
  const single = gr.lines.length === 1;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          top: `${L.top}%`,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translate3d(0, ${-out * 24}px, 0) scale(${(gr.idx === 0 ? 1.45 : 1) + out * 0.04})`,
          willChange: 'transform, opacity, filter',
          filter: `blur(${out * 12}px)`,
          opacity: 1 - out,
        }}
      >
        {gr.lines.map((line, li) => (
          <div key={li} style={{display: 'flex', alignItems: 'baseline', gap: 18, marginTop: li === 0 ? 0 : -26, transform: `translateX(${single ? 0 : L.offsets[li] ?? 0}px)`, whiteSpace: 'nowrap'}}>
            {line.map((w, wi) => (
              <WordEl key={wi} w={w} fps={fps} frame={frame} />
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Grain: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.3, pointerEvents: 'none'}}>
    <svg width="100%" height="100%">
      <filter id={`ln${frame % 6}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 6} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#ln${frame % 6})`} />
    </svg>
  </AbsoluteFill>
);

export const Lion: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const end = durationInFrames / fps;
  const fadeIn = interpolate(t, [0, 0.8], [1, 0], {extrapolateRight: 'clamp'});
  const fadeOut = interpolate(t, [end - 1.4, end], [0, 1], {extrapolateLeft: 'clamp'});
  let flash = 0;
  for (const it of IMPACTS) {
    const d = t - it;
    if (d >= -0.03 && d < 0.6) flash = Math.max(flash, interpolate(d, [-0.03, 0.04, 0.6], [0, 0.42, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  }
  const musicVol = (f: number) => {
    const s = f / fps;
    return Math.min(1, s / 2.5) * Math.min(1, Math.max(0, (end - s) / 3));
  };
  return (
    <AbsoluteFill style={{backgroundColor: '#0a0705'}}>
      <Camera t={t}>
        {SHOTS.map((s, i) => (
          <ShotLayer key={i} s={s} next={SHOTS[i + 1]} t={t} />
        ))}
      </Camera>
      <Light t={t} />
      <Embers t={t} />
      {/* caption pocket in the lower half */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 95% 28% at 50% 64%, rgba(6,4,2,.74) 0%, rgba(6,4,2,.32) 60%, rgba(6,4,2,0) 100%)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.62) 100%)'}} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 28%, rgba(255,214,140,${flash}) 0%, rgba(255,160,70,${flash * 0.5}) 35%, rgba(0,0,0,0) 75%)`, mixBlendMode: 'screen'}} />
      <Grain frame={frame} />
      {groups.map((gr) => (
        <GroupEl key={gr.idx} gr={gr} t={t} fps={fps} frame={frame} />
      ))}
      <AbsoluteFill style={{backgroundColor: '#000', opacity: Math.max(fadeIn, fadeOut)}} />
      <Audio src={staticFile('voice_lion_final.wav')} />
      <Audio src={staticFile('music_final.wav')} volume={musicVol} />
    </AbsoluteFill>
  );
};
