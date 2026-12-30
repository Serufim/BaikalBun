// Compact event score builder for offline track compositions.
import { noteToMidi as n, notes as ch } from './render_track.mjs';

export { n, ch };

export function makeScore() {
  const events = [];
  const add = (bar, beat, inst, o = {}) => events.push({ bar, beat, inst, ...o });
  const dr = (bar, beat, drum, vel = 0.8, o = {}) => events.push({ bar, beat, inst: 'drum', drum, vel, ...o });
  return { events, add, dr };
}
