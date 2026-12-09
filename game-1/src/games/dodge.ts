import { hitsObstacle, playerDistance } from './geometry';

export type Lane = 0 | 1 | 2;
export type Phase = 'ready' | 'countdown' | 'running' | 'paused' | 'over';
export type ObstacleKind = 'block' | 'hurdle' | 'gate';
export interface Obstacle { lane: Lane; distance: number; kind: ObstacleKind }
const jumpDuration = 0.8;

function heightForJump(remaining: number) {
  return remaining > 0 ? Math.sin(Math.PI * (1 - remaining / jumpDuration)) : 0;
}

export class DodgeGame {
  phase: Phase = 'ready';
  lane: Lane = 1;
  obstacles: Obstacle[] = [];
  elapsed = 0;
  countdown = 3;
  ducking = false;
  practice = false;
  private jumpRemaining = 0;
  private spawnIn = 1.2;
  private beforePause: 'running' | 'countdown' = 'running';

  constructor(private random: () => number = Math.random) {}

  get score() { return Math.floor(this.elapsed * 10); }
  get level() { return Math.min(8, 1 + Math.floor(this.elapsed / 15)); }
  get jumping() { return this.jumpRemaining > 0; }
  get jumpHeight() { return heightForJump(this.jumpRemaining); }

  start() {
    this.practice = false;
    this.phase = 'countdown';
    this.lane = 1;
    this.obstacles = [];
    this.elapsed = 0;
    this.countdown = 3;
    this.ducking = false;
    this.jumpRemaining = 0;
    this.spawnIn = 1.2;
  }

  jump() {
    if (this.phase === 'running' && !this.jumping && !this.ducking) this.jumpRemaining = jumpDuration;
  }

  startPractice() {
    this.start();
    this.practice = true;
    this.phase = 'running';
  }

  duck(active: boolean) {
    this.ducking = active && this.phase === 'running' && !this.jumping;
  }

  move(lane: number) {
    if (this.phase === 'running' || this.phase === 'countdown') {
      this.lane = Math.max(0, Math.min(2, lane)) as Lane;
    }
  }

  pause() {
    if (this.phase !== 'running' && this.phase !== 'countdown') return;
    this.beforePause = this.phase;
    this.phase = 'paused';
  }

  resume() {
    if (this.phase === 'paused') this.phase = this.beforePause;
  }

  update(seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    // Bound simulation steps so collisions cannot be skipped after a slow frame.
    let remaining = Math.min(seconds, 0.25);
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 60);
      remaining -= dt;
      if (this.phase === 'countdown') {
        this.countdown = Math.max(0, this.countdown - dt);
        if (this.countdown <= 0.0001) this.phase = 'running';
      } else if (this.phase === 'running') {
        if (!this.practice) this.elapsed += dt;
        const jumpBeforeStep = this.jumpRemaining;
        this.jumpRemaining = Math.max(0, this.jumpRemaining - dt);
        if (this.practice) continue;
        this.spawnIn -= dt;
        if (this.spawnIn <= 0) {
          const kinds: ObstacleKind[] = ['block', 'hurdle', 'gate'];
          this.obstacles.push({ lane: Math.floor(this.random() * 3) as Lane, distance: 0, kind: kinds[Math.floor(this.random() * 3)] });
          this.spawnIn += Math.max(1.4, 2 - this.level * 0.075);
        }
        for (const obstacle of this.obstacles) {
          const before = obstacle.distance;
          const movement = dt * (0.22 + this.level * 0.014);
          obstacle.distance += movement;
          if (before >= playerDistance || obstacle.distance < playerDistance || obstacle.lane !== this.lane) continue;
          // Sample at the exact crossing, never after landing behind an already cleared obstacle.
          const crossing = (playerDistance - before) / movement;
          const heightAtCrossing = heightForJump(jumpBeforeStep - dt * crossing);
          if (hitsObstacle(obstacle.kind, heightAtCrossing, this.ducking)) {
            this.jumpRemaining = Math.max(0, jumpBeforeStep - dt * crossing);
            obstacle.distance = playerDistance;
            this.elapsed -= dt * (1 - crossing);
            this.phase = 'over';
            break;
          }
        }
        this.obstacles = this.obstacles.filter(obstacle => obstacle.distance < 1.15);
      }
    }
  }
}

