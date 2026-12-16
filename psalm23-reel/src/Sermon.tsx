import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/fonts';
import timing from '../public/words_sermon.json';
import {buildGroups, Group, Word} from './script';

// Same caption style as the Psalm 23 reel, burned over the sermon clip.
const SANS = 'Inter Tight';
const SERIF = 'Instrument Serif';
loadFont({family: SANS, url: staticFile('fonts/inter-tight-latin-700-normal.woff2'), weight: '700'});
loadFont({family: SERIF, url: staticFile('fonts/instrument-serif-latin-400-italic.woff2'), style: 'italic', weight: '400'});

const GOLD = '#F5E3A6';
const MINT = '#A8F2C4';

// "/" = line break, *word* = gold serif italic, _word_ = mint serif italic
const SERMON: string[] = [
  'In *Nagaland*',
  'we are / so concerned',
  'about *sorom*',
  "because I've heard / some leaders say",
  'that the / *foundation*',
  'of our community / is *taboo*',
  'Shame fear / and *taboo*',
  'So it has been / *rooted*',
  'in our / thinking',
  "The *kingdom's* / roots",
  'foundations / are *not*',
  'shame fear / *taboo*',
  'Our roots / are _love_',
  'and grace and faith / and _truth_',
  'And we must / *break*',
  'shame fear / *taboo*',
  'in our / *culture*',
  'That is / *corrupting*',
  'the *influence* / of Christianity',
  'the traditional / *mindset*',
  'Of shame fear / and *taboo*',
  "In *Jesus'* name",
  'may it / come *down*',
  'Shame fear / and *taboo*',
  'has *no place* / in our society',
  "In *Jesus'* name",
  "Let's pray / for the *kingdom*",
  'of *God*',
  'like *leaven*',
  'to *increase* / in the churches',
  'of *Nagaland*',
  "Let's pray that / the *revelation*",
  'of the kingdom / will *fill*',
  'the churches / in *Nagaland*',
  'and the / *strongholds*',
  'of religion / and _tradition_',
  'and the roots / of *shame*',
  'fear and taboo / will be *uprooted*',
  'in the *mighty* / name of Jesus',
  'Come on everyone / begin to *pray*',
  'Come on / begin to *pray*',
  'Oh from your / own _heart_',
  'from your / own _life_',
  'I want you / to pray *right now*',
  'Say in the name / of *Jesus*',
  'I *reject*',
  "the enemy's / *foundations*",
  'of *shame*',
  'and *fear*',
  'and *taboo* / in my life',
  'I *reject* it / say it',
  "I reject it / in *Jesus'* name",
  'I *uproot* it',
  'from my _heart_',
  'from my _mind_',
  'in the *mighty* / name of Jesus',
  'And I *declare*',
  'that my / *foundations*',
  'are the *cross*',
  'Jesus is / _love_',
  'and _mercy_',
  'and _grace_',
  'and _truth_',
  "in *Jesus'* name",
];

export const SERMON_DURATION = timing.duration;
const groups = buildGroups(timing, SERMON);

const wordBase = (w: Word): React.CSSProperties =>
  w.style === 'sans'
    ? {fontFamily: SANS, fontWeight: 700, fontSize: 88, letterSpacing: '-0.055em', color: '#FFFDF6'}
    : {fontFamily: SERIF, fontStyle: 'italic', fontSize: 150, letterSpacing: '-0.035em', color: w.style === 'gold' ? GOLD : MINT, lineHeight: 0.8};

const WordEl: React.FC<{w: Word; fps: number; frame: number}> = ({w, fps, frame}) => {
  const f = frame - Math.round((w.t - 0.06) * fps);
  if (f < 0) return <span style={{opacity: 0, display: 'inline-block', ...wordBase(w)}}>{w.text}</span>;
  const isEm = w.style !== 'sans';
  const p = interpolate(f, [0, isEm ? 16 : 12], [0, 1], {extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)});
  const op = interpolate(f, [0, isEm ? 8 : 6], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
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
        textShadow: isEm
          ? `0 0 34px rgba(${w.style === 'gold' ? '245,210,120' : '120,240,170'},.4), 0 6px 26px rgba(0,0,0,.7), 0 2px 4px rgba(0,0,0,.5)`
          : '0 4px 22px rgba(0,0,0,.75), 0 2px 4px rgba(0,0,0,.6)',
        ...wordBase(w),
      }}
    >
      {w.text}
    </span>
  );
};

// below the speaker's face, above the SK logo
const LAYOUTS = [
  {top: 60, offsets: [-70, 60]},
  {top: 58, offsets: [50, -40]},
  {top: 61, offsets: [-30, 80]},
  {top: 59, offsets: [70, -60]},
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
          transform: `translate3d(0, ${-out * 24}px, 0) scale(${1 + out * 0.04})`,
          willChange: 'transform, opacity, filter',
          filter: `blur(${out * 12}px)`,
          opacity: 1 - out,
        }}
      >
        {gr.lines.map((line, li) => (
          <div key={li} style={{display: 'flex', alignItems: 'baseline', gap: 16, marginTop: li === 0 ? 0 : -24, transform: `translateX(${single ? 0 : L.offsets[li] ?? 0}px)`, whiteSpace: 'nowrap'}}>
            {line.map((w, wi) => (
              <WordEl key={wi} w={w} fps={fps} frame={frame} />
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- sound design ----------
// each cue: file, the moment it should land (s), where that moment sits inside the file (s), volume
type Cue = {file: string; at: number; hitInFile: number; vol: number; punch?: number};
const CUT = 9.58; // jump cut where the Sekrenyi sentence was removed
const SFX: Cue[] = [
  // whooshes on the cut and on section changes
  {file: 'whoosh', at: CUT, hitInFile: 0.38, vol: 0.5},
  {file: 'whoosh', at: 35.62, hitInFile: 0.38, vol: 0.4},
  {file: 'whoosh', at: 53.6, hitInFile: 0.38, vol: 0.4},
  // deep booms under the strongest words
  ...[6.34, 19.02, 30.02, 50.46, 66.9, 78.36, 87.22].map((at) => ({file: 'boom', at, hitInFile: 0.0, vol: 0.6, punch: 1})),
  // risers into the two declarations
  {file: 'riser', at: 64.74, hitInFile: 3.0, vol: 0.35},
  {file: 'riser', at: 83.44, hitInFile: 3.0, vol: 0.35},
  // shimmer on love / God / truth
  ...[16.16, 37.04, 89.54, 92.44].map((at) => ({file: 'shimmer', at, hitInFile: 0.39, vol: 0.9})),
];

const SfxTrack: React.FC<{fps: number}> = ({fps}) => (
  <>
    {SFX.map((c, i) => {
      const from = Math.max(0, Math.round((c.at - c.hitInFile - 0.02) * fps));
      return (
        <Sequence key={i} from={from} layout="none">
          <Audio src={staticFile(`sfx/${c.file}.mp3`)} volume={c.vol} />
        </Sequence>
      );
    })}
  </>
);

// camera punch on every boom, and a zoom-settle over the jump cut so it reads as an edit
const camera = (t: number) => {
  let s = 1;
  for (const c of SFX) {
    if (!c.punch) continue;
    const d = t - c.at;
    if (d >= 0 && d < 1.2) s += 0.045 * Math.exp(-d * 4) * Math.min(1, d / 0.05);
  }
  const dc = t - CUT;
  if (dc >= 0 && dc < 0.6) s += 0.08 * (1 - Easing.out(Easing.cubic)(dc / 0.6));
  return s;
};

export const Sermon: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const dc = t - CUT;
  const cutBlur = dc >= 0 && dc < 0.25 ? 6 * (1 - dc / 0.25) : 0;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${camera(t)})`, filter: cutBlur ? `blur(${cutBlur}px)` : undefined}}>
        <OffthreadVideo src={staticFile('sermon_cut.mp4')} />
      </AbsoluteFill>
      <SfxTrack fps={fps} />
      {/* soft shade behind the caption band so white text always reads */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 48%, rgba(0,0,0,.38) 60%, rgba(0,0,0,.38) 70%, rgba(0,0,0,0) 82%)'}} />
      {groups.map((gr) => (
        <GroupEl key={gr.idx} gr={gr} t={t} fps={fps} frame={frame} />
      ))}
    </AbsoluteFill>
  );
};
