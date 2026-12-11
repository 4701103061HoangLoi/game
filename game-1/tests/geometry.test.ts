import { describe, expect, it } from 'vitest';
import { hitsObstacle, obstacleGeometry, playerDistance, jumpRise, playerFoot } from '../src/games/geometry';

describe('hitbox khớp hình vẽ', () => {
  it('không giữ hitbox thanh ngang cũ dưới đôi chân mới', () => {
    expect(hitsObstacle('hurdle', 0.25)).toBe(false);
  });
  it('rào thấp chỉ chạm khi mép dưới nhân vật còn thấp hơn đỉnh rào', () => {
    const { height } = obstacleGeometry('hurdle', playerDistance);
    expect(0.31 * jumpRise - playerFoot).toBeGreaterThan(height);
    expect(hitsObstacle('hurdle', 0.31)).toBe(false);
    expect(hitsObstacle('hurdle', 0.2)).toBe(true);
    expect(hitsObstacle('hurdle', 0)).toBe(true);
  });
  it('khối cao vẫn chặn nhảy, chỉ đổi làn mới né được', () => {
    expect(hitsObstacle('block', 1)).toBe(true);
    expect(hitsObstacle('block', 0)).toBe(true);
  });
});
