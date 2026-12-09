import { describe, expect, it } from 'vitest';
import { DodgeGame } from '../src/games/dodge';
import { Tutorial } from '../src/ui/tutorial';

describe('tập chơi lần đầu', () => {
  it('dùng điều khiển thật, không tạo vật cản, điểm hoặc tăng độ khó', () => {
    const game = new DodgeGame(); game.startPractice();
    game.move(0); expect(game.lane).toBe(0);
    game.jump(); expect(game.jumping).toBe(true);
    for (let i = 0; i < 400; i++) game.update(0.1);
    expect(game.jumping).toBe(false);
    game.duck(true); expect(game.ducking).toBe(true);
    expect(game.score).toBe(0); expect(game.level).toBe(1);
    expect(game.obstacles).toEqual([]); expect(game.phase).toBe('running');
    game.start(); expect(game.practice).toBe(false); expect(game.phase).toBe('countdown');
  });
  it('chỉ tiến bước khi làm đúng, giữ cúi đủ lâu mới hoàn thành', () => {
    const game = new DodgeGame(); game.startPractice();
    const tutorial = new Tutorial();
    game.move(2); tutorial.update(game, 0.1); expect(tutorial.step).toBe(0);
    game.move(0); tutorial.update(game, 0.1); expect(tutorial.step).toBe(1);
    tutorial.update(game, 0.1); expect(tutorial.step).toBe(1);
    game.move(2); tutorial.update(game, 0.1); expect(tutorial.step).toBe(2);
    game.jump(); tutorial.update(game, 0.1); expect(tutorial.step).toBe(3);
    game.update(0.25); game.update(0.25); game.update(0.25); game.update(0.1);
    game.duck(true); tutorial.update(game, 0.2); expect(tutorial.current).not.toBeNull();
    game.duck(false); tutorial.update(game, 0.1);
    game.duck(true); tutorial.update(game, 0.3); expect(tutorial.current).not.toBeNull();
    tutorial.update(game, 0.11); expect(tutorial.current).toBeNull();
    expect(tutorial.step).toBe(tutorial.total);
  });
  it('tạm dừng không tiến bước, lượt tính điểm không tự chạy bài tập', () => {
    const game = new DodgeGame(); game.startPractice();
    const tutorial = new Tutorial(); game.move(0); game.pause();
    tutorial.update(game, 1); expect(tutorial.step).toBe(0);
    game.resume(); tutorial.update(game, 0.1); expect(tutorial.step).toBe(1);
    game.start(); game.phase = 'running'; game.move(2);
    tutorial.update(game, 1); expect(tutorial.step).toBe(1);
    expect(new Tutorial().step).toBe(0);
  });
});
