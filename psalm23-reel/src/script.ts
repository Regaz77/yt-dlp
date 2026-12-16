import data from '../public/words.json';

// Caption groups. "/" = line break, *word* = gold serif italic, _word_ = mint serif italic.
// Each token must match the next spoken word in order (punctuation ignored).
export const GROUPS: string[] = [
  'Psalm *23*',
  'A Psalm / of *David*',
  'The *Lord* / is my shepherd',
  'I shall / not *want*',
  'He maketh me / to lie down',
  'in _green pastures_',
  'he leadeth me / beside',
  'the _still waters_',
  'He *restoreth* / my soul',
  'he leadeth me / in the paths',
  'of *righteousness*',
  "for his / name's sake",
  'Yea though / I walk',
  'through the / *valley*',
  'of the shadow / of *death*',
  'I will / fear _no evil_',
  'for thou art / *with me*',
  'thy rod / and thy *staff*',
  'they *comfort* me',
  'Thou preparest / a *table*',
  'before me / in the presence',
  'of mine *enemies*',
  'thou *anointest* / my head',
  'with *oil*',
  'my cup / _runneth over_',
  'Surely goodness / and *mercy*',
  'shall follow me / all the days',
  'of my *life*',
  'and I will / _dwell_',
  'in the house / of the *Lord*',
  '*for ever*',
];

export type Word = {text: string; t: number; style: 'sans' | 'gold' | 'mint'};
export type Line = Word[];
export type Group = {lines: Line[]; start: number; end: number; exit: number; idx: number};

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
type Timing = {words: {w: string; t: number}[]; duration: number};
export const DURATION: number = (data as Timing).duration;

const DISPLAY: Record<string, string> = {twentythree: '23'};

export const buildGroups = (timing: Timing, list: string[] = GROUPS): Group[] => {
  const spoken = timing.words;
  const DURATION = timing.duration;
  let wi = 0;
  const out: Group[] = [];
  list.forEach((g, idx) => {
    const lines: Line[] = [];
    // keep multi-word emphasis spans together
    const raw = g.split('/').map((l) => l.trim());
    for (const l of raw) {
      const line: Line = [];
      const re = /(\*[^*]+\*|_[^_]+_|\S+)/g;
      for (const m of l.match(re) ?? []) {
        const style = m.startsWith('*') ? 'gold' : m.startsWith('_') ? 'mint' : 'sans';
        const inner = m.replace(/^[*_]|[*_]$/g, '');
        for (const part of inner.split(' ')) {
          const sw = spoken[wi];
          const key = clean(sw.w);
          const want = clean(part) === '23' ? 'twentythree' : clean(part);
          if (key.replace(/-/g, '') !== want) throw new Error(`Mismatch at ${wi}: ${sw.w} vs ${part}`);
          line.push({text: DISPLAY[key] ?? part, t: sw.t, style});
          wi++;
        }
      }
      lines.push(line);
    }
    out.push({lines, start: lines[0][0].t, end: 0, exit: 0.4, idx});
  });
  // a group holds until the next starts; if a real pause follows, fade early
  out.forEach((g, i) => {
    const last = g.lines[g.lines.length - 1];
    const lastT = last[last.length - 1].t;
    const next = out[i + 1]?.start ?? DURATION - 1.5;
    // leave before the next phrase arrives, but never before the last word has landed
    g.end = Math.max(Math.min(next - 0.42, lastT + 1.6), lastT + 0.3);
    g.exit = Math.max(0.14, Math.min(0.4, next - g.end - 0.02));
  });
  return out;
};

export const groups: Group[] = buildGroups(data as Timing);
