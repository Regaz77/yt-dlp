import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {groups, Group, Word, DURATION} from './script';

const SANS = 'Inter Tight';
const SERIF = 'Instrument Serif';
loadFont({family: SANS, url: staticFile('fonts/inter-tight-latin-700-normal.woff2'), weight: '700'});
loadFont({family: SERIF, url: staticFile('fonts/instrument-serif-latin-400-italic.woff2'), style: 'italic', weight: '400'});

const GOLD = '#F5E3A6';
const MINT = '#A8F2C4';

// ---------- scenes ----------
type Move = {from: [number, number, number]; to: [number, number, number]}; // scale, x%, y%
type Scene = {img: string; start: number; move: Move; focusY: number};
const g = (i: number) => groups[i].start;
const SCENES: Scene[] = [
  {img: 's1.jpg', start: 0, move: {from: [1.18, 0, 4], to: [1.06, 0, -2]}, focusY: 45},
  {img: 's2.jpg', start: g(2) - 0.55, move: {from: [1.08, 2, 2], to: [1.2, -1, -3]}, focusY: 42},
  {img: 's3.jpg', start: g(4) - 0.55, move: {from: [1.22, -2, -4], to: [1.08, 1, 2]}, focusY: 50},
  {img: 's4.jpg', start: g(8) - 0.55, move: {from: [1.06, 0, 3], to: [1.22, 0, -2]}, focusY: 45},
  {img: 's5.jpg', start: g(12) - 0.6, move: {from: [1.25, 1, -3], to: [1.08, -1, 3]}, focusY: 45},
  {img: 's6.jpg', start: g(19) - 0.55, move: {from: [1.08, -2, 0], to: [1.2, 2, 2]}, focusY: 40},
  {img: 's7.jpg', start: g(25) - 0.6, move: {from: [1.2, 0, 3], to: [1.05, 0, -1]}, focusY: 45},
];
const T_IN = 0.7; // seconds of push-through

const emphasisTimes: number[] = groups.flatMap((gr) => gr.lines.flat().filter((w) => w.style !== 'sans').map((w) => w.t));

const Camera: React.FC<{t: number; children: React.ReactNode}> = ({t, children}) => {
  // small punch-in on every emphasised word, like a cut to a closer shot
  let punch = 0;
  for (const et of emphasisTimes) {
    const d = t - et;
    if (d >= 0 && d < 1.6) punch += 0.035 * Math.sin(Math.min(1, d / 0.35) * Math.PI / 2) * Math.exp(-d * 1.4);
  }
  // gentle handheld breathing (deterministic)
  const bx = Math.sin(t * 0.7) * 4 + Math.sin(t * 1.9) * 1.5;
  const by = Math.cos(t * 0.55) * 5;
  return <AbsoluteFill style={{transform: `translate(${bx}px, ${by}px) scale(${1 + punch})`}}>{children}</AbsoluteFill>;
};

const SceneLayer: React.FC<{s: Scene; next?: Scene; t: number}> = ({s, next, t}) => {
  const end = next ? next.start + T_IN : DURATION;
  if (t < s.start || t > end) return null;
  const life = (t - s.start) / (end - s.start);
  const ease = Easing.bezier(0.33, 0, 0.2, 1);
  const k = ease(Math.min(1, Math.max(0, life)));
  const sc = s.move.from[0] + (s.move.to[0] - s.move.from[0]) * k;
  const x = s.move.from[1] + (s.move.to[1] - s.move.from[1]) * k;
  const y = s.move.from[2] + (s.move.to[2] - s.move.from[2]) * k;
  // push-through in: arrive from a bigger, blurred frame
  const inP = s.start === 0 ? 1 : interpolate(t - s.start, [0, T_IN], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  // outgoing: keep pushing forward into blur while the next scene lands
  const outP = next ? interpolate(t - next.start, [0, T_IN], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)}) : 0;
  const zoom = sc * (1 + 0.28 * (1 - inP)) * (1 + 0.35 * outP);
  const blur = 22 * (1 - inP) + 26 * outP;
  const opacity = s.start === 0 ? 1 : inP;
  const fogX = Math.sin(t * 0.15) * 6 + t * 1.2;
  return (
    <AbsoluteFill style={{opacity}}>
      <AbsoluteFill style={{transform: `scale(${zoom}) translate(${x}%, ${y}%)`, filter: `blur(${blur}px)`}}>
        <Img src={staticFile(s.img)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      {/* drifting mist: blurred copy, screen blend, moves slower than the plate (parallax) */}
      <AbsoluteFill style={{transform: `scale(${zoom * 1.15}) translate(${x * 0.4 + (fogX % 40) - 20}px, ${y * 0.3}%)`, filter: 'blur(40px) brightness(1.3)', mixBlendMode: 'screen', opacity: 0.22}}>
        <Img src={staticFile(s.img)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- captions ----------
const WordEl: React.FC<{w: Word; t: number; fps: number; frame: number}> = ({w, t, fps, frame}) => {
  const f = frame - Math.round((w.t - 0.06) * fps);
  if (f < 0) return <span style={{opacity: 0, display: 'inline-block', ...wordBase(w)}}>{w.text}</span>;
  const isEm = w.style !== 'sans';
  // smooth, no-overshoot ease (no spring bounce)
  const dur = isEm ? 16 : 12;
  const p = interpolate(f, [0, dur], [0, 1], {extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)});
  const blur = (isEm ? 14 : 10) * (1 - p);
  const y = (isEm ? 6 : 18) * (1 - p);
  const scale = isEm ? 1.12 - 0.12 * p : 0.97 + 0.03 * p;
  const rot = 0;
  const op = interpolate(f, [0, isEm ? 8 : 6], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const glow = isEm ? 0.4 : 0;
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: op,
        filter: `blur(${blur}px)`,
        transform: `translate3d(0, ${y}px, 0) scale(${scale}) rotate(${rot}deg)`,
        willChange: 'transform, opacity, filter',
        backfaceVisibility: 'hidden',
        transformOrigin: '50% 70%',
        textShadow: isEm
          ? `0 0 34px rgba(${w.style === 'gold' ? '245,210,120' : '120,240,170'},${glow}), 0 6px 26px rgba(0,0,0,.55)`
          : '0 4px 22px rgba(0,0,0,.6), 0 1px 3px rgba(0,0,0,.5)',
        ...wordBase(w),
      }}
    >
      {w.text}
    </span>
  );
};
const wordBase = (w: Word): React.CSSProperties =>
  w.style === 'sans'
    ? {fontFamily: SANS, fontWeight: 700, fontSize: 96, letterSpacing: '-0.055em', color: '#FFFDF6'}
    : {fontFamily: SERIF, fontStyle: 'italic', fontSize: 164, letterSpacing: '-0.035em', color: w.style === 'gold' ? GOLD : MINT, lineHeight: 0.8};

// layout variants so consecutive groups never sit the same way
const LAYOUTS = [
  {top: 44, offsets: [-70, 60]},
  {top: 40, offsets: [50, -40]},
  {top: 47, offsets: [-30, 80]},
  {top: 42, offsets: [70, -60]},
];

const GroupEl: React.FC<{gr: Group; t: number; fps: number; frame: number}> = ({gr, t, fps, frame}) => {
  const exitDur = gr.exit;
  if (t < gr.start - 0.1 || t > gr.end + exitDur) return null;
  const out = interpolate(t, [gr.end, gr.end + exitDur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
  const L = LAYOUTS[gr.idx % LAYOUTS.length];
  // slow upward float while on screen
  const float = 0;
  const single = gr.lines.length === 1;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-start'}}>
      <div
        style={{
          position: 'absolute',
          top: `${L.top}%`,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translate3d(0, ${float - out * 24}px, 0) scale(${(gr.idx === 0 ? 1.45 : 1) + out * 0.04})`,
          willChange: 'transform, opacity, filter',
          filter: `blur(${out * 12}px)`,
          opacity: 1 - out,
        }}
      >
        {gr.lines.map((line, li) => (
          <div
            key={li}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 18,
              marginTop: li === 0 ? 0 : -26,
              transform: `translateX(${single ? 0 : L.offsets[li] ?? 0}px)`,
              whiteSpace: 'nowrap',
            }}
          >
            {line.map((w, wi) => (
              <WordEl key={wi} w={w} t={t} fps={fps} frame={frame} />
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- finishing ----------
const Grain: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.32, pointerEvents: 'none'}}>
    <svg width="100%" height="100%">
      <filter id={`n${frame % 6}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 6} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#n${frame % 6})`} />
    </svg>
  </AbsoluteFill>
);

export const Main: React.FC<{proof: boolean}> = ({proof}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const end = durationInFrames / fps;
  const fadeIn = interpolate(t, [0, 0.8], [1, 0], {extrapolateRight: 'clamp'});
  const fadeOut = interpolate(t, [end - 1.2, end], [0, 1], {extrapolateLeft: 'clamp'});
  // sun flare that sweeps across on every scene change
  const lastCut = [...SCENES].reverse().find((s) => s.start <= t)!;
  const sinceCut = t - lastCut.start;
  const leak = lastCut.start === 0 ? 0 : interpolate(sinceCut, [0, 0.35, 1.4], [0, 0.55, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const leakX = interpolate(sinceCut, [0, 1.4], [-20, 120], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const musicVol = (f: number) => {
    const s = f / fps;
    return 1.0 * Math.min(1, s / 2.5) * Math.min(1, Math.max(0, (end - s) / 3));
  };
  return (
    <AbsoluteFill style={{backgroundColor: '#0d0b09'}}>
      <Camera t={t}>
        {SCENES.map((s, i) => (
          <SceneLayer key={i} s={s} next={SCENES[i + 1]} t={t} />
        ))}
      </Camera>
      {/* text pocket: calm the middle so captions always read */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 30% at 50% 47%, rgba(8,6,4,.5) 0%, rgba(8,6,4,.18) 60%, rgba(8,6,4,0) 100%)'}} />
      <AbsoluteFill style={{background: `radial-gradient(circle at ${leakX}% 30%, rgba(255,190,110,${leak}) 0%, rgba(255,150,80,${leak * 0.4}) 25%, rgba(0,0,0,0) 55%)`, mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)'}} />
      <Grain frame={frame} />
      {groups.map((gr) => (
        <GroupEl key={gr.idx} gr={gr} t={t} fps={fps} frame={frame} />
      ))}
      <AbsoluteFill style={{backgroundColor: '#000', opacity: Math.max(fadeIn, fadeOut)}} />
      <Audio src={staticFile('voice_final.wav')} />
      <Audio src={staticFile('music_final.wav')} volume={musicVol} />
    </AbsoluteFill>
  );
};
