import {Composition} from 'remotion';
import {Main} from './Main';
import {DURATION, groups} from './script';

const FPS = 30;
export const Root = () => (
  <>
    <Composition id="Psalm23" component={Main} durationInFrames={Math.round(DURATION * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{proof: false}} />
    <Composition id="Psalm23Proof" component={Main} durationInFrames={Math.round((groups[8].start - 0.1) * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{proof: true}} />
  </>
);
