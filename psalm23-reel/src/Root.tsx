import {Composition} from 'remotion';
import {Main} from './Main';
import {DURATION, groups} from './script';
import {Lion, LION_DURATION} from './Lion';
import {Sermon, SERMON_DURATION} from './Sermon';

const FPS = 30;
export const Root = () => (
  <>
    <Composition id="Psalm23" component={Main} durationInFrames={Math.round(DURATION * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{proof: false}} />
    <Composition id="Psalm23Proof" component={Main} durationInFrames={Math.round((groups[8].start - 0.1) * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{proof: true}} />
    <Composition id="LionPsalm23" component={Lion} durationInFrames={Math.round(LION_DURATION * FPS)} fps={FPS} width={1080} height={1920} />
    <Composition id="Sermon" component={Sermon} durationInFrames={Math.round(SERMON_DURATION * FPS)} fps={FPS} width={1080} height={1920} />
  </>
);
