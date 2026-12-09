import { describe, expect, it } from 'vitest';
import { projectTrack } from '../src/games/geometry';

describe('phối cảnh đường chạy', () => {
  it('mép đường và vạch phân làn luôn thẳng, khớp mặt đường ở mọi độ sâu', () => {
    for (const boundary of [-1, -1 / 3, 1 / 3, 1]) {
      const [nearX, nearY] = projectTrack(boundary, 1.15);
      const [farX, farY] = projectTrack(boundary, 0);
      for (const distance of [0.1, 0.3, 0.6, 0.87, 0.96, 1.03]) {
        const [x, y] = projectTrack(boundary, distance);
        const pointOnStraightEdge = farX + (nearX - farX) * (y - farY) / (nearY - farY);
        expect(x).toBeCloseTo(pointOnStraightEdge);
      }
    }
  });
  it('nhân vật và vật cản nằm giữa ba làn bằng nhau, kể cả khi đi tới gần', () => {
    for (const distance of [0, 0.1, 0.4, 0.8, 0.96, 1.15]) {
      const boundaries = [-1, -1 / 3, 1 / 3, 1].map(x => projectTrack(x, distance)[0]);
      const laneWidth = boundaries[1] - boundaries[0];
      for (let lane = 0; lane < 3; lane++) {
        const [center, y] = projectTrack((lane - 1) * 2 / 3, distance);
        expect(center).toBeCloseTo((boundaries[lane] + boundaries[lane + 1]) / 2);
        expect(boundaries[lane + 1] - boundaries[lane]).toBeCloseTo(laneWidth);
        expect(y).toBeCloseTo(projectTrack(-1, distance)[1]);
      }
    }
  });
});
