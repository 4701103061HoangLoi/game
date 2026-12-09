import type { ObstacleKind } from './dodge';

export const playerDistance = 0.96;
export const jumpRise = 130;
export const playerHeight = 94;
export const playerFoot = 0;
export const duckScale = 0.48;

export function projectTrack(x: number, distance: number): [number, number] {
  const depth = distance * distance;
  return [500 + x * (24 + depth * 410), 244 + depth * 430];
}

export function obstacleGeometry(kind: ObstacleKind, distance: number) {
  const size = (projectTrack(1 / 3, distance)[0] - projectTrack(-1 / 3, distance)[0]) / 3;
  const height = size * (kind === 'hurdle' ? 0.35 : kind === 'gate' ? 1.5 : 2.2);
  const barThickness = size * (kind === 'gate' ? 0.75 : 0.2);
  return { size, height, barThickness };
}

export function hitsObstacle(kind: ObstacleKind, jumpHeight: number, ducking: boolean) {
  const { height, barThickness } = obstacleGeometry(kind, playerDistance);
  const scale = ducking ? duckScale : 1;
  const feet = jumpHeight * jumpRise - playerFoot * scale;
  const head = jumpHeight * jumpRise + playerHeight * scale;
  const bottom = kind === 'gate' ? height - barThickness : 0;
  // Ignore the two-pixel outlines so visibly clear edges count as a clean pass.
  return feet < height - 2 && head > bottom + 2;
}
