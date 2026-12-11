import type { FaceGesture, HandGesture } from '../games/gesture';

export interface Category { categoryName: string; score: number }
export interface Box { x: number; y: number; width: number; height: number }
export interface Expression { smile: number; mouth: number; blinkLeft: number; blinkRight: number; brows: number; pucker: number; frown: number; press: number }
export interface FaceSample extends Expression { present: boolean; at: number; box: Box | null }
export interface HandSample { present: boolean; gesture: HandGesture | null; confidence: number; at: number; box: Box | null }
export interface CameraFrame { hand: HandSample; face: FaceSample }

export function emptyFrame(): CameraFrame {
  return {
    hand: { present: false, gesture: null, confidence: 0, at: 0, box: null },
    face: { present: false, smile: 0, mouth: 0, blinkLeft: 0, blinkRight: 0, brows: 0, pucker: 0, frown: 0, press: 0, at: 0, box: null },
  };
}

export function readHand(categories: Category[]): { gesture: HandGesture | null; confidence: number } {
  const valid = categories.filter(category => Number.isFinite(category.score) && category.score >= 0 && category.score <= 1);
  const best = valid.reduce<Category | null>((top, category) => !top || category.score > top.score ? category : top, null);
  const names: Record<string, HandGesture> = { Open_Palm: 'palm', Closed_Fist: 'fist', Thumb_Up: 'thumb', Victory: 'victory', Pointing_Up: 'point', Thumb_Down: 'thumbDown', ILoveYou: 'love' };
  return { gesture: best && best.score >= 0.7 && Object.hasOwn(names, best.categoryName) ? names[best.categoryName] : null, confidence: best?.score ?? 0 };
}

export function readExpression(categories: Category[]): Expression | null {
  const scores = ['mouthSmileLeft', 'mouthSmileRight', 'jawOpen', 'eyeBlinkLeft', 'eyeBlinkRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'mouthPucker', 'browDownLeft', 'browDownRight', 'mouthPressLeft', 'mouthPressRight'].map(name => categories.find(category => category.categoryName === name)?.score);
  if (scores.some(score => score === undefined || !Number.isFinite(score) || score < 0 || score > 1)) return null;
  return { smile: Math.min(scores[0]!, scores[1]!), mouth: scores[2]!, blinkLeft: scores[3]!, blinkRight: scores[4]!, brows: Math.max(scores[5]!, Math.min(scores[6]!, scores[7]!)), pucker: scores[8]!, frown: Math.min(scores[9]!, scores[10]!), press: Math.min(scores[11]!, scores[12]!) };
}

export function boundingBox(points: { x: number; y: number }[]): Box | null {
  if (!points.length || points.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.y))) return null;
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const x = Math.max(0, Math.min(...xs)), y = Math.max(0, Math.min(...ys));
  const right = Math.min(1, Math.max(...xs)), bottom = Math.min(1, Math.max(...ys));
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
}

export class FaceCalibration {
  baseline: Expression | null = null;
  private samples: Expression[] = [];
  private lastSampleAt = -1;
  get progress() { return this.samples.length / 12; }

  reset() { this.baseline = null; this.samples = []; this.lastSampleAt = -1; }

  observe(face: FaceSample) {
    if (this.baseline) return;
    if (!face.present || face.smile > 0.4 || face.mouth > 0.3 || face.blinkLeft > 0.35 || face.blinkRight > 0.35 || face.brows > 0.4 || face.pucker > 0.35 || face.frown > 0.4 || face.press > 0.35) { this.samples = []; return; }
    if (face.at === this.lastSampleAt) return;
    this.lastSampleAt = face.at;
    const { smile, mouth, blinkLeft, blinkRight, brows, pucker, frown, press } = face;
    this.samples.push({ smile, mouth, blinkLeft, blinkRight, brows, pucker, frown, press });
    if (this.samples.length === 12) {
      this.baseline = {
        smile: this.samples.reduce((sum, sample) => sum + sample.smile, 0) / 12,
        mouth: this.samples.reduce((sum, sample) => sum + sample.mouth, 0) / 12,
        blinkLeft: this.samples.reduce((sum, sample) => sum + sample.blinkLeft, 0) / 12,
        blinkRight: this.samples.reduce((sum, sample) => sum + sample.blinkRight, 0) / 12,
        brows: this.samples.reduce((sum, sample) => sum + sample.brows, 0) / 12,
        pucker: this.samples.reduce((sum, sample) => sum + sample.pucker, 0) / 12,
        frown: this.samples.reduce((sum, sample) => sum + sample.frown, 0) / 12,
        press: this.samples.reduce((sum, sample) => sum + sample.press, 0) / 12,
      };
    }
  }

  gesture(face: FaceSample): FaceGesture | null {
    if (!face.present || !this.baseline) return null;
    // Check the combined expression before either of its individual gestures.
    if (face.mouth >= Math.max(0.55, this.baseline.mouth + 0.3) && face.brows >= Math.max(0.6, this.baseline.brows + 0.3)) return 'surprise';
    if (face.mouth >= Math.max(0.55, this.baseline.mouth + 0.3)) return 'mouth';
    if (face.pucker >= Math.max(0.6, this.baseline.pucker + 0.3) && face.mouth < 0.35 && face.smile < 0.4) return 'pucker';
    const leftClosed = face.blinkLeft >= Math.max(0.65, this.baseline.blinkLeft + 0.4);
    const rightClosed = face.blinkRight >= Math.max(0.65, this.baseline.blinkRight + 0.4);
    const leftOpen = face.blinkLeft <= Math.max(0.25, this.baseline.blinkLeft + 0.1);
    const rightOpen = face.blinkRight <= Math.max(0.25, this.baseline.blinkRight + 0.1);
    if ((leftClosed && rightOpen) || (rightClosed && leftOpen)) return 'wink';
    if (leftClosed || rightClosed) return null;
    if (face.frown >= Math.max(0.6, this.baseline.frown + 0.3) && face.mouth < 0.35 && face.smile < 0.4 && face.brows < 0.4) return 'frown';
    if (face.press >= Math.max(0.6, this.baseline.press + 0.3) && face.mouth < 0.35 && face.smile < 0.4 && face.pucker < 0.4) return 'press';
    if (face.brows >= Math.max(0.6, this.baseline.brows + 0.3) && face.mouth < 0.35) return 'brows';
    if (face.smile >= Math.max(0.55, this.baseline.smile + 0.25) && face.mouth < 0.35) return 'smile';
    return null;
  }
}
