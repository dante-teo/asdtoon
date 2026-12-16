import { createCharacter, createScene, frames, linear } from 'asdtoon';

const actor = createCharacter({ bones: { lamp: {} }, parts: {
  spark: { bone: 'lamp', art: () => '<circle r="2"/>' },
} });
actor.track.to(0, { 'lamp.x': 8 }, { duration: 1, ease: linear });
const scene = createScene({ width: 16, height: 16, fps: 4 }).add(actor);
const svg = scene.renderSVG(frames(2));
if ('document' in globalThis || 'window' in globalThis ||
    svg !== scene.renderSVG(0.5) || svg === scene.renderSVG(0) || !svg.includes('<circle r="2"/>')) {
  throw Error('Expected frame-addressed SVG without a browser');
}
