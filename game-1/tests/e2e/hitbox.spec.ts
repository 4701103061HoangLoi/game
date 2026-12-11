import { expect, test } from '@playwright/test';

test('vượt rào sát mép và va khối cao khớp với hình vẽ', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/');
  const jump = await page.evaluate(async () => {
    const { DodgeGame } = await import('/src/games/dodge.ts');
    const { TrackRenderer } = await import('/src/games/renderer.ts');
    document.querySelector<HTMLElement>('#app')!.hidden = true;
    const canvas = document.createElement('canvas');
    canvas.id = 'hitbox-canvas';
    canvas.style.cssText = 'width:1000px;height:650px;display:block';
    document.body.append(canvas);
    const renderer = new TrackRenderer(canvas);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const game = new DodgeGame(() => 0);
    game.phase = 'running'; game.jump();
    for (let frame = 0; frame < 72; frame++) game.update(0.01);
    game.obstacles = [{ lane: 1, distance: 0.9599, kind: 'hurdle' }];
    game.update(0.001);
    renderer.draw(game, 0, 1 / 60);
    return { phase: game.phase, height: game.jumpHeight };
  });
  expect(jump.phase).toBe('running');
  expect(jump.height).toBeGreaterThan(0.3);
  expect(jump.height).toBeLessThan(0.35);
  await page.locator('#hitbox-canvas').screenshot({ path: 'test-results/hitbox-clear-hurdle.png' });
  const block = await page.evaluate(async () => {
    const { DodgeGame } = await import('/src/games/dodge.ts');
    const { TrackRenderer } = await import('/src/games/renderer.ts');
    const game = new DodgeGame(() => 0);
    game.phase = 'running'; game.jump();
    game.update(0.25); game.update(0.15);
    game.obstacles = [{ lane: 1, distance: 0.9599, kind: 'block' }];
    game.update(0.001);
    const renderer = new TrackRenderer(document.querySelector<HTMLCanvasElement>('#hitbox-canvas')!);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    renderer.draw(game, 0, 1 / 60);
    return game.phase;
  });
  expect(block).toBe('over');
  await page.locator('#hitbox-canvas').screenshot({ path: 'test-results/hitbox-block.png' });
});
