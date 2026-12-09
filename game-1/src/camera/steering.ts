import type { Lane } from '../games/dodge';

export interface HeadPose { yaw: number; pitch: number }
interface FaceTransform { rows: number; columns: number; data: number[] }

export function headPose(matrix: FaceTransform | undefined): HeadPose | null {
  if (!matrix || matrix.rows !== 4 || matrix.columns !== 4
    || matrix.data.length !== 16 || !matrix.data.every(Number.isFinite)) return null;
  const m = matrix.data;
  if ([0, 4, 8].some(i => Math.hypot(m[i], m[i + 1], m[i + 2]) < 0.0001)) return null;
  // Column-major matrix: invert raw yaw for the mirrored preview; positive pitch nods down.
  const degrees = 180 / Math.PI;
  const roll = Math.atan2(m[1], m[0]) * degrees;
  const pitch = Math.atan2(m[6], m[10]) * degrees;
  const yaw = Math.atan2(m[2], Math.hypot(m[0], m[1])) * degrees;
  if (Math.abs(yaw) > 50 || Math.abs(roll) > 65 || Math.abs(pitch) > 55) return null;
  return { yaw, pitch };
}

export class Steering {
  center: HeadPose | null = null;
  lane: Lane = 1;
  action: 'standing' | 'jump' | 'duck' = 'standing';
  private filtered: HeadPose = { yaw: 0, pitch: 0 };
  private jumpArmed = true;
  private duckHeld = false;
  private turn: -1 | 0 | 1 = 0;
  private samples: HeadPose[] = [];

  get progress() { return Math.min(1, this.samples.length / 30); }

  reset() {
    this.center = null;
    this.samples = [];
    this.filtered = { yaw: 0, pitch: 0 };
    this.lane = 1;
    this.action = 'standing';
    this.jumpArmed = true;
    this.duckHeld = false;
    this.turn = 0;
  }

  calibrate(pose: HeadPose | null): boolean {
    if (!pose) { this.samples = []; return false; }
    this.samples.push(pose);
    if (this.samples.length > 30) this.samples.shift();
    const average = {
      yaw: this.samples.reduce((sum, point) => sum + point.yaw, 0) / this.samples.length,
      pitch: this.samples.reduce((sum, point) => sum + point.pitch, 0) / this.samples.length,
    };
    if (this.samples.some(point => Math.abs(point.yaw - average.yaw) > 3 || Math.abs(point.pitch - average.pitch) > 3)) {
      this.samples = [pose];
      return false;
    }
    if (this.samples.length < 30) return false;
    this.center = average;
    this.filtered = { ...average };
    return true;
  }

  update(pose: HeadPose): Lane {
    if (!this.center) return 1;
    this.filtered.yaw += (pose.yaw - this.filtered.yaw) * 0.35;
    this.filtered.pitch += (pose.pitch - this.filtered.pitch) * 0.8;
    const yaw = this.filtered.yaw - this.center.yaw;
    const pitch = this.filtered.pitch - this.center.pitch;
    // A held turn moves once; returning to neutral rearms it without changing lanes.
    if (Math.abs(yaw) < 7) this.turn = 0;
    const turn = yaw < -12 ? -1 : yaw > 12 ? 1 : 0;
    if (turn !== 0 && turn !== this.turn) {
      this.lane = Math.max(0, Math.min(2, this.lane + turn)) as Lane;
      this.turn = turn;
    }
    this.action = 'standing';
    if (pitch > 12 || (pitch > 7 && this.duckHeld)) this.action = 'duck';
    this.duckHeld = this.action === 'duck';
    if (pitch > -5) this.jumpArmed = true;
    if (pitch < -10 && this.jumpArmed) {
      this.action = 'jump';
      this.jumpArmed = false;
    }
    return this.lane;
  }
}
