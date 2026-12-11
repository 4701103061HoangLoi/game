import { describe, expect, it } from 'vitest';
import { boundingBox, emptyFrame, FaceCalibration, readExpression, readHand } from '../src/camera/interpret';
import type { FaceSample } from '../src/camera/interpret';
const sample = (at: number, smile = 0.1, mouth = 0.05): FaceSample => ({ ...emptyFrame().face, present: true, at, smile, mouth });
const calibrated = () => { const calibration = new FaceCalibration(); for (let at = 1; at <= 12; at++) calibration.observe(sample(at)); return calibration; };

describe('hand interpretation', () => {
  it.each([['Open_Palm', 'palm'], ['Closed_Fist', 'fist'], ['Thumb_Up', 'thumb'], ['Victory', 'victory'], ['Pointing_Up', 'point'], ['Thumb_Down', 'thumbDown'], ['ILoveYou', 'love']])('maps %s to %s', (categoryName, gesture) => {
    expect(readHand([{ categoryName, score: 0.9 }]).gesture).toBe(gesture);
  });
  it('rejects uncertain, unknown and invalid classifications', () => {
    for (const [categoryName, score] of [['Open_Palm', 0.69], ['Unknown', 0.99], ['Open_Palm', NaN], ['Open_Palm', 1.1], ['Open_Palm', -0.1]] as const) expect(readHand([{ categoryName, score }]).gesture).toBeNull();
    expect(readHand([]).gesture).toBeNull();
    expect(readHand([{ categoryName: '__proto__', score: 0.99 }]).gesture).toBeNull();
    expect(readHand([{ categoryName: 'Open_Palm', score: 0.8 }, { categoryName: 'None', score: 0.9 }]).gesture).toBeNull();
  });
});
describe('face interpretation and calibration', () => {
  it('requires all face scores and uses both smile corners', () => {
    const categories = [{ categoryName: 'mouthSmileLeft', score: 0.9 }, { categoryName: 'mouthSmileRight', score: 0.6 }, { categoryName: 'jawOpen', score: 0.1 }, ...['eyeBlinkLeft', 'eyeBlinkRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'mouthPucker', 'browDownLeft', 'browDownRight', 'mouthPressLeft', 'mouthPressRight'].map(categoryName => ({ categoryName, score: 0.05 }))];
    expect(readExpression(categories)).toEqual({ smile: 0.6, mouth: 0.1, blinkLeft: 0.05, blinkRight: 0.05, brows: 0.05, pucker: 0.05, frown: 0.05, press: 0.05 });
    expect(readExpression(categories.slice(1))).toBeNull();
    expect(readExpression([...categories.slice(0, 2), { categoryName: 'jawOpen', score: NaN }])).toBeNull();
  });
  it('needs twelve distinct neutral face frames', () => {
    const calibration = new FaceCalibration();
    for (let i = 0; i < 20; i++) calibration.observe(sample(1));
    expect(calibration.progress).toBe(1 / 12); expect(calibration.baseline).toBeNull();
    for (let at = 2; at <= 12; at++) calibration.observe(sample(at));
    expect(calibration.baseline?.smile).toBeCloseTo(0.1); expect(calibration.progress).toBe(1);
  });
  it('resets calibration if face disappears or is not neutral', () => {
    for (const face of [{ ...sample(2), present: false }, sample(2, 0.7), sample(2, 0.1, 0.6)]) {
      const calibration = new FaceCalibration(); calibration.observe(sample(1)); calibration.observe(face);
      expect(calibration.progress).toBe(0);
    }
  });
  it('recognizes smile and mouth opening independently of neutral face', () => {
    const calibration = calibrated();
    expect(calibration.gesture(sample(13))).toBeNull();
    expect(calibration.gesture(sample(13, 0.8))).toBe('smile');
    expect(calibration.gesture(sample(14, 0.1, 0.8))).toBe('mouth');
    expect(calibration.gesture(sample(14, 0.8, 0.8))).toBe('mouth');
    expect(calibration.gesture(sample(14, 0.8, 0.4))).toBeNull();
    expect(calibration.gesture({ ...sample(14, 0.8), present: false })).toBeNull();
    calibration.reset(); expect(calibration.gesture(sample(15, 0.8))).toBeNull();
  });
  it('adapts thresholds to the player neutral baseline', () => {
    const calibration = new FaceCalibration(); for (let at = 1; at <= 12; at++) calibration.observe(sample(at, 0.39, 0.29));
    expect(calibration.gesture(sample(13, 0.6, 0.29))).toBeNull();
    expect(calibration.gesture(sample(14, 0.7, 0.29))).toBe('smile');
    expect(calibration.gesture(sample(15, 0.39, 0.57))).toBeNull();
    expect(calibration.gesture(sample(16, 0.39, 0.7))).toBe('mouth');
  });
});
it('clamps tracking boxes and rejects invalid points', () => {
  expect(boundingBox([{ x: -0.1, y: 0.1 }, { x: 1.1, y: 0.9 }])).toEqual({ x: 0, y: 0.1, width: 1, height: 0.8 });
  expect(boundingBox([])).toBeNull(); expect(boundingBox([{ x: NaN, y: 1 }])).toBeNull();
  expect(boundingBox([{ x: 0.2, y: 0.2 }])).toBeNull();
  expect(emptyFrame().face.present).toBe(false);
});

describe('additional face gestures', () => {
  it('recognizes surprise only when both the mouth and eyebrows pass their thresholds', () => {
    const calibration = calibrated();
    expect(calibration.gesture({ ...sample(13, 0.1, 0.85), brows: 0.85 })).toBe('surprise');
    expect(calibration.gesture({ ...sample(14, 0.1, 0.85), brows: 0.4 })).toBe('mouth');
    expect(calibration.gesture({ ...sample(15), brows: 0.85 })).toBe('brows');
    calibration.baseline!.mouth = 0.29;
    calibration.baseline!.brows = 0.39;
    expect(calibration.gesture({ ...sample(16, 0.1, 0.57), brows: 0.65 })).toBeNull();
    expect(calibration.gesture({ ...sample(17, 0.1, 0.85), brows: 0.85 })).toBe('surprise');
  });
  it.each(['frown', 'press'] as const)('recognizes %s with a calibrated threshold and requires release', field => {
    const calibration = calibrated();
    expect(calibration.gesture({ ...sample(13), [field]: 0.85 })).toBe(field);
    expect(calibration.gesture(sample(14))).toBeNull();
    expect(calibration.gesture({ ...sample(15), [field]: 0.4 })).toBeNull();
    expect(calibration.gesture({ ...sample(16, 0.8), [field]: 0.85 })).toBe('smile');
    expect(calibration.gesture({ ...sample(17, 0.1, 0.8), [field]: 0.85 })).toBe('mouth');
    expect(calibration.gesture({ ...sample(18), [field]: 0.85, present: false })).toBeNull();
    calibration.reset();
    for (let at = 20; at < 32; at++) calibration.observe({ ...sample(at), [field]: 0.34 });
    expect(calibration.baseline?.[field]).toBeCloseTo(0.34);
    expect(calibration.gesture({ ...sample(32), [field]: 0.61 })).toBeNull();
    expect(calibration.gesture({ ...sample(33), [field]: 0.85 })).toBe(field);
  });
  it('requires both sides of a frown or lip press', () => {
    const names = ['mouthSmileLeft', 'mouthSmileRight', 'jawOpen', 'eyeBlinkLeft', 'eyeBlinkRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'mouthPucker', 'browDownLeft', 'browDownRight', 'mouthPressLeft', 'mouthPressRight'];
    const calibration = calibrated();
    for (const pair of [['browDownLeft', 'browDownRight'], ['mouthPressLeft', 'mouthPressRight']]) {
      for (const active of pair) {
        const expression = readExpression(names.map(categoryName => ({ categoryName, score: categoryName === active ? 0.9 : 0.05 })))!;
        expect(calibration.gesture({ ...sample(13), ...expression })).toBeNull();
      }
    }
  });
  it.each(['blinkLeft', 'blinkRight'] as const)('recognizes a held %s eye but not both eyes closed', eye => {
    const calibration = calibrated();
    expect(calibration.gesture({ ...sample(13), [eye]: 0.85 })).toBe('wink');
    expect(calibration.gesture({ ...sample(14), blinkLeft: 0.85, blinkRight: 0.85 })).toBeNull();
    expect(calibration.gesture({ ...sample(15), [eye]: 0.4 })).toBeNull();
  });
  it('recognizes raised eyebrows and puckered lips without treating a weak signal as a gesture', () => {
    const calibration = calibrated();
    expect(calibration.gesture({ ...sample(13), brows: 0.85 })).toBe('brows');
    expect(calibration.gesture({ ...sample(14), pucker: 0.85 })).toBe('pucker');
    expect(calibration.gesture({ ...sample(15), brows: 0.4, pucker: 0.4 })).toBeNull();
    expect(calibration.gesture({ ...sample(16, 0.8), pucker: 0.85 })).toBe('smile');
    expect(calibration.gesture({ ...sample(17, 0.1, 0.8), pucker: 0.85 })).toBe('mouth');
  });
  it.each(['blinkLeft', 'blinkRight', 'brows', 'pucker', 'frown', 'press'] as const)('does not calibrate while %s is active', field => {
    const calibration = new FaceCalibration();
    for (let at = 1; at <= 20; at++) calibration.observe({ ...sample(at), [field]: 0.8 });
    expect(calibration.baseline).toBeNull(); expect(calibration.progress).toBe(0);
    for (let at = 21; at <= 32; at++) calibration.observe(sample(at));
    expect(calibration.baseline).not.toBeNull();
  });
  it('uses the new resting face scores in recognition thresholds', () => {
    const calibration = new FaceCalibration();
    for (let at = 1; at <= 12; at++) calibration.observe({ ...sample(at), brows: 0.39, pucker: 0.34, blinkLeft: 0.34 });
    expect(calibration.gesture({ ...sample(13), brows: 0.65 })).toBeNull();
    expect(calibration.gesture({ ...sample(14), pucker: 0.61 })).toBeNull();
    expect(calibration.gesture({ ...sample(15), blinkLeft: 0.7 })).toBeNull();
    expect(calibration.gesture({ ...sample(16), brows: 0.85 })).toBe('brows');
    expect(calibration.gesture({ ...sample(17), pucker: 0.85 })).toBe('pucker');
    expect(calibration.gesture({ ...sample(18), blinkLeft: 0.85 })).toBe('wink');
  });
  it('rejects invalid or missing new blendshape scores', () => {
    const names = ['mouthSmileLeft', 'mouthSmileRight', 'jawOpen', 'eyeBlinkLeft', 'eyeBlinkRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'mouthPucker', 'browDownLeft', 'browDownRight', 'mouthPressLeft', 'mouthPressRight'];
    const categories = names.map(categoryName => ({ categoryName, score: 0.1 }));
    for (const name of names) {
      expect(readExpression(categories.filter(category => category.categoryName !== name))).toBeNull();
      for (const score of [NaN, -0.1, 1.1]) expect(readExpression(categories.map(category => category.categoryName === name ? { ...category, score } : category))).toBeNull();
    }
  });
});
