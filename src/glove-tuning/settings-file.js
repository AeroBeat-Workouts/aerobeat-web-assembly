// @ts-check
import { equipmentConfigDefaults } from '../equipment-config-defaults.js';

/** @typedef {{x:number,y:number,z:number}} Euler */
/** @typedef {{type:string,durationMs:number}} GloveEase */
/** @typedef {{states:Record<string,Euler>,base:Record<string,Euler>,ease:GloveEase,pairs:Record<string,GloveEase>,upcomingBeatWindowMs:number}} GloveValues */

/** @param {string} hand @param {string} from @param {string} to */
export function pairKey(hand, from, to) {
  return `${hand}:${from}:${to}`;
}

// Idle and directional overrides belong to the tuner export, not shared equipment v4.
/** @param {typeof equipmentConfigDefaults.boxing} [boxing] @returns {GloveValues} */
export function defaultGloveValues(boxing = equipmentConfigDefaults.boxing) {
  const { glove, perHand } = boxing;
  return {
    states: {
      idleL: { x: 90, y: -90, z: 0 }, idleR: { x: 90, y: 90, z: 0 },
      ...Object.fromEntries(Object.entries(glove.states).map(([key, pose]) => [key, { ...pose.rotationEulerDeg }]))
    },
    base: { left: { ...perHand.left.rotationEulerDeg }, right: { ...perHand.right.rotationEulerDeg } },
    ease: { ...glove.ease },
    pairs: {},
    upcomingBeatWindowMs: glove.upcomingBeatWindowMs
  };
}
