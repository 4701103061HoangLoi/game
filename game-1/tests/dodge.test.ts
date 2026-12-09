import { describe, expect, it } from 'vitest';
import { DodgeGame } from '../src/games/dodge';

function advance(game: DodgeGame, seconds: number) {
  for (let t = 0; t < seconds; t += 0.05) game.update(Math.min(0.05, seconds - t));
}

describe('đường chạy', () => {
  it('giãn vật cản ở mọi cấp độ, kể cả cấp cao nhất', () => {
    for (let level = 1; level <= 8; level++) {
      const game = new DodgeGame(() => 0);
      game.phase = 'running';
      game.elapsed = (level - 1) * 15;
      const spawns: number[] = [];
      let previous = game.obstacles.at(-1);
      for (let frame = 0; frame < 240; frame++) {
        game.update(0.05);
        const newest = game.obstacles.at(-1);
        if (newest && newest !== previous) {
          spawns.push(frame * 0.05);
          previous = newest;
        }
      }
      expect(game.phase).toBe('running');
      expect(spawns.length).toBeGreaterThan(4);
      expect(spawns.length).toBeLessThanOrEqual(9);
      for (let i = 1; i < spawns.length; i++) {
        expect(spawns[i] - spawns[i - 1]).toBeGreaterThanOrEqual(level === 1 ? 1.85 : 1.35);
      }
    }
  });
  it('sinh đủ ba loại vật cản', () => {
    for (const [random, kind] of [[0, 'block'], [0.5, 'hurdle'], [0.9, 'gate']] as const) {
      const game = new DodgeGame(() => random);
      game.start(); advance(game, 4.5);
      expect(game.obstacles[0].kind).toBe(kind);
    }
  });
  it('đếm ngược trước khi bắt đầu tính điểm', () => {
    const game = new DodgeGame(() => 0);
    game.start(); advance(game, 2);
    expect(game.phase).toBe('countdown'); expect(game.score).toBe(0);
    advance(game, 1.2);
    expect(game.phase).toBe('running'); expect(game.score).toBeGreaterThan(0);
  });
  it('chặn đổi làn ngoài đường chạy và khi chưa chơi', () => {
    const game = new DodgeGame();
    game.move(0); expect(game.lane).toBe(1);
    game.start(); game.move(-1); expect(game.lane).toBe(0);
    game.move(8); expect(game.lane).toBe(2);
  });
  it('va chạm kết thúc lượt và dừng điểm', () => {
    const game = new DodgeGame(() => 0.5);
    game.start(); advance(game, 12);
    expect(game.phase).toBe('over');
    const score = game.score; advance(game, 2); expect(game.score).toBe(score);
  });
  it('né vật cản ở làn khác và tăng độ khó', () => {
    const game = new DodgeGame(() => 0);
    game.start(); advance(game, 20);
    expect(game.phase).toBe('running'); expect(game.level).toBe(2);
    expect(game.score).toBeGreaterThan(160);
    expect(game.obstacles.length).toBeLessThan(10);
  });
  it('giữ nguyên đường chạy, điểm và đếm ngược khi tạm dừng', () => {
    const game = new DodgeGame(() => 0);
    game.start(); advance(game, 1); game.pause();
    const countdown = game.countdown; advance(game, 5);
    expect(game.countdown).toBe(countdown);
    game.resume(); advance(game, 5); game.pause();
    const snapshot = JSON.stringify(game); advance(game, 3);
    expect(JSON.stringify(game)).toBe(snapshot);
    game.resume(); expect(game.phase).toBe('running');
  });
  it('chơi lại xóa vật cản, điểm và đưa về làn giữa', () => {
    const game = new DodgeGame();
    game.start(); game.move(0); advance(game, 6); game.start();
    expect(game.lane).toBe(1); expect(game.score).toBe(0);
    expect(game.obstacles).toEqual([]); expect(game.countdown).toBe(3);
  });
  it('frame chậm không xuyên qua vật cản và bỏ qua thời gian không hợp lệ', () => {
    const game = new DodgeGame(); game.phase = 'running';
    game.obstacles = [{ lane: 1, distance: 0.95, kind: 'block' }]; game.update(10);
    expect(game.phase).toBe('over');
    const score = game.score; game.update(NaN); game.update(-1);
    expect(game.score).toBe(score);
  });
});

describe('nhảy và cúi', () => {
  it('khi nhảy trễ, hình kết thúc dừng đúng lúc chạm thay vì hiện tư thế đã vượt rào', () => {
    const game = new DodgeGame(() => 0);
    game.phase = 'running';
    game.jump(); advance(game, 0.05);
    game.obstacles = [{ lane: 1, distance: 0.9598, kind: 'hurdle' }];
    game.update(1 / 60);
    expect(game.phase).toBe('over');
    expect(game.jumpHeight).toBeLessThan(0.23);
    expect(game.obstacles[0].distance).toBeCloseTo(0.96);
  });
  it('không thua khi mép dưới nhân vật đã ở trên rào lúc vượt qua', () => {
    const game = new DodgeGame(() => 0);
    game.phase = 'running';
    game.jump(); advance(game, 0.72);
    // The feet clear the drawn hurdle, despite being below the old 0.35 threshold.
    expect(game.jumpHeight).toBeGreaterThan(0.3);
    expect(game.jumpHeight).toBeLessThan(0.35);
    game.obstacles = [{ lane: 1, distance: 0.9599, kind: 'hurdle' }];
    game.update(0.001);
    expect(game.phase).toBe('running');
  });
  it('không va chạm lại khi đã qua rào và tiếp đất phía sau', () => {
    const game = new DodgeGame(() => 0);
    game.phase = 'running';
    game.jump(); advance(game, 0.85);
    game.obstacles = [{ lane: 1, distance: 1, kind: 'hurdle' }];
    game.update(0.01);
    expect(game.phase).toBe('running');
  });
  it('frame dài vẫn dùng độ cao đúng lúc qua rào, không dùng độ cao khi đã tiếp đất', () => {
    const game = new DodgeGame(() => 0);
    game.phase = 'running';
    game.jump(); advance(game, 0.72);
    game.obstacles = [{ lane: 1, distance: 0.9599, kind: 'hurdle' }];
    game.update(0.15);
    expect(game.jumping).toBe(false);
    expect(game.phase).toBe('running');
  });
  it('nhảy nhanh qua trọn rào thấp rồi tiếp đất ở mọi cấp độ', () => {
    for (let level = 1; level <= 8; level++) {
      const game = new DodgeGame(() => 0);
      game.phase = 'running';
      game.elapsed = (level - 1) * 15;
      game.obstacles = [{ lane: 1, distance: 0.87, kind: 'hurdle' }];
      game.jump(); advance(game, 0.65);
      expect(game.phase).toBe('running'); expect(game.jumping).toBe(true);
      advance(game, 0.2);
      expect(game.phase).toBe('running');
      expect(game.jumping).toBe(false); expect(game.jumpHeight).toBe(0);
    }
  });
  it('nhảy trễ hoặc chưa nhảy vẫn va vào rào thấp', () => {
    for (const jump of [false, true]) {
      const game = new DodgeGame(); game.phase = 'running';
      game.obstacles = [{ lane: 1, distance: 0.955, kind: 'hurdle' }];
      if (jump) game.jump();
      game.update(0.05); expect(game.phase).toBe('over');
    }
  });
  it('cúi chui qua thanh trên cao, đứng dậy quá sớm vẫn va chạm', () => {
    const game = new DodgeGame(() => 0); game.phase = 'running';
    game.obstacles = [{ lane: 1, distance: 0.86, kind: 'gate' }];
    game.duck(true); advance(game, 0.4);
    expect(game.phase).toBe('running');
    game.duck(false); game.update(0.05);
    expect(game.phase).toBe('over');
    const safe = new DodgeGame(() => 0); safe.phase = 'running';
    safe.obstacles = [{ lane: 1, distance: 0.86, kind: 'gate' }];
    safe.duck(true); advance(safe, 0.9); safe.duck(false); safe.update(0.05);
    expect(safe.phase).toBe('running');
  });
  it('không thể nhảy hoặc cúi xuyên khối cao, cúi không tránh rào thấp', () => {
    for (const kind of ['block', 'hurdle'] as const) {
      const game = new DodgeGame(); game.phase = 'running';
      game.obstacles = [{ lane: 1, distance: 0.955, kind }];
      game.duck(true); game.update(0.05);
      expect(game.phase).toBe('over');
    }
    const game = new DodgeGame(); game.phase = 'running';
    game.jump(); advance(game, 0.3);
    game.obstacles = [{ lane: 1, distance: 0.955, kind: 'block' }];
    game.update(0.05); expect(game.phase).toBe('over');
  });
  it('không nhảy liên tiếp trên không hoặc đồng thời cúi và nhảy', () => {
    const game = new DodgeGame(() => 0); game.phase = 'running';
    game.duck(true); game.jump(); expect(game.jumping).toBe(false);
    game.duck(false); game.jump(); advance(game, 0.3);
    game.duck(true); expect(game.ducking).toBe(false);
    game.jump(); advance(game, 1);
    expect(game.jumping).toBe(false);
  });
  it('tạm dừng giữ độ cao nhảy, chơi lại xóa tư thế cũ', () => {
    const game = new DodgeGame(() => 0);
    game.jump(); game.duck(true); expect(game.jumping || game.ducking).toBe(false);
    game.phase = 'running'; game.jump(); advance(game, 0.3); game.pause();
    const height = game.jumpHeight; advance(game, 2);
    expect(game.jumpHeight).toBe(height);
    game.resume(); advance(game, 1); expect(game.jumping).toBe(false);
    game.duck(true); game.start(); expect(game.ducking).toBe(false);
    expect(game.jumpHeight).toBe(0);
  });
});
