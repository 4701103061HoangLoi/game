import { describe, expect, it } from 'vitest';
import { challenges, GestureGame, type ObservedGestures } from '../src/games/gesture';
const empty: ObservedGestures = { hand: null, face: null };
function advance(game: GestureGame, seconds: number, observed = empty) {
  for (let remaining = seconds; remaining > 0.00001; remaining -= 0.05) game.update(Math.min(remaining, 0.05), observed);
}
function running() { const game = new GestureGame(() => 0); game.start(false); advance(game, 3); return game; }

describe('GestureGame', () => {
  it('counts down before accepting gestures', () => {
    const game = new GestureGame(() => 0); game.start(false);
    advance(game, 2.9, { hand: 'palm', face: null });
    expect(game.phase).toBe('countdown'); expect(game.score).toBe(0); expect(game.remaining).toBe(60);
    advance(game, 0.1); expect(game.phase).toBe('running');
  });
  it('requires a continuous correct hold and resets on a wrong gesture', () => {
    const game = running(); advance(game, 0.4, { hand: 'palm', face: null });
    advance(game, 0.05, { hand: 'fist', face: null }); expect(game.held).toBe(0);
    advance(game, 0.55, { hand: 'palm', face: null }); expect(game.score).toBe(0);
    advance(game, 0.05, { hand: 'palm', face: null }); expect(game.score).toBe(10); expect(game.successes).toBe(1);
  });
  it('cannot farm a held gesture; requires release then alternates hand and face', () => {
    const game = running(); const palm = { hand: 'palm', face: 'smile' } as const;
    advance(game, 4, palm); expect(game.score).toBe(10); expect(game.waitingForRelease).toBe(true);
    advance(game, 0.2); expect(game.target.id).toBe('palm');
    advance(game, 0.1); expect(game.target.id).toBe('smile');
    advance(game, 0.6, { hand: null, face: 'smile' }); expect(game.score).toBe(20);
    advance(game, 1, { hand: 'palm', face: 'smile' }); expect(game.score).toBe(20);
    advance(game, 0.3); expect(game.target.id).toBe('palm');
  });
  it('changes challenge after 8 seconds without success', () => {
    const game = running(); advance(game, 8); expect(game.misses).toBe(1);
    expect(game.target.kind).toBe('face'); expect(game.taskRemaining).toBe(8); expect(game.score).toBe(0);
  });
  it('pause freezes both timers and resets partial holds', () => {
    const game = running(); advance(game, 0.4, { hand: 'palm', face: null }); game.pause();
    const remaining = game.remaining, taskRemaining = game.taskRemaining;
    advance(game, 8); expect(game.remaining).toBe(remaining); expect(game.taskRemaining).toBe(taskRemaining); expect(game.held).toBe(0);
    game.resume(); advance(game, 0.2, { hand: 'palm', face: null }); expect(game.score).toBe(0);
  });
  it('resumes a paused countdown without skipping it', () => {
    const game = new GestureGame(); game.start(false); advance(game, 1); game.pause(); advance(game, 10); game.resume();
    expect(game.phase).toBe('countdown'); expect(game.countdown).toBeCloseTo(2);
  });
  it('ends after 60 seconds including release time and never scores after ending', () => {
    const game = running(); advance(game, 0.6, { hand: 'palm', face: null }); advance(game, 59.4, { hand: 'palm', face: null });
    expect(game.phase).toBe('over'); expect(game.remaining).toBe(0); expect(game.score).toBe(10);
    advance(game, 5); expect(game.score).toBe(10);
  });
  it('resets all round state when starting a practice round', () => {
    const game = running(); advance(game, 0.6, { hand: 'palm', face: null }); game.start(true);
    expect(game.score).toBe(0); expect(game.successes).toBe(0); expect(game.practice).toBe(true); expect(game.waitingForRelease).toBe(false); expect(game.remaining).toBe(60);
  });
  it('ignores invalid deltas and caps a stalled frame', () => {
    const game = running(); game.update(NaN, empty); game.update(-1, empty); expect(game.remaining).toBe(60);
    game.update(5, { hand: 'palm', face: null }); expect(game.held).toBe(0.25); expect(game.score).toBe(0);
  });
  it('selects and scores every supported gesture within its family', () => {
    for (const kind of ['hand', 'face'] as const) {
      const pool = challenges.filter(item => item.kind === kind);
      for (const [index, target] of pool.entries()) {
        const game = new GestureGame(() => (index + 0.5) / pool.length);
        game.start(false); advance(game, 3);
        if (kind === 'face') advance(game, 8);
        expect(game.target).toEqual(target);
        advance(game, 0.6, { ...empty, [kind]: target.id }); expect(game.score).toBe(10);
        advance(game, 1, { ...empty, [kind]: target.id }); expect(game.score).toBe(10);
      }
    }
  });
  it('assigns a distinct practice key to all fifteen gestures without conflicting with pause', () => {
    expect(challenges).toHaveLength(15);
    expect(new Set(challenges.map(item => item.key)).size).toBe(challenges.length);
    expect(challenges.some(item => item.key === 'p')).toBe(false);
  });
});
