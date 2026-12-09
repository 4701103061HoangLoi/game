import { describe, expect, it } from 'vitest';
import { hitsObstacle, obstacleGeometry, playerDistance, jumpRise, playerFoot } from '../src/games/geometry';

describe('hitbox khớp hình vẽ', () => {
  it('không giữ hitbox thanh ngang cũ dưới đôi chân mới', () => {
    expect(hitsObstacle('hurdle', 0.25, false)).toBe(false);
  });
  it('rào thấp chỉ chạm khi mép dưới nhân vật còn thấp hơn đỉnh rào', () => {
    const { height } = obstacleGeometry('hurdle', playerDistance);
    expect(0.31 * jumpRise - playerFoot).toBeGreaterThan(height);
    expect(hitsObstacle('hurdle', 0.31, false)).toBe(false);
    expect(hitsObstacle('hurdle', 0.2, false)).toBe(true);
    expect(hitsObstacle('hurdle', 0, false)).toBe(true);
    expect(hitsObstacle('hurdle', 0, true)).toBe(true);
  });
  it('khe thanh cao vừa người cúi, chặn người đứng và người đang nhảy', () => {
    expect(hitsObstacle('gate', 0, true)).toBe(false);
    expect(hitsObstacle('gate', 0, false)).toBe(true);
    expect(hitsObstacle('gate', 1, false)).toBe(true);
  });
  it('khối cao vẫn chặn nhảy/cúi, chỉ đổi làn mới né được', () => {
    expect(hitsObstacle('block', 1, false)).toBe(true);
    expect(hitsObstacle('block', 0, true)).toBe(true);
  });
});
