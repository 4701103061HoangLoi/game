import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('neon-dodge-tutorial-seen', '1'));
});

test('nhảy, giữ/thả cúi bằng bàn phím và nút chạm', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('/');
  await page.locator('#start').click();
  await expect(page.locator('#game-status')).toHaveText('ĐANG CHẠY', { timeout: 6000 });
  await page.keyboard.press('Space');
  await expect(page.locator('#action-status')).toHaveText('ĐANG NHẢY');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  await expect(page.locator('#action-status')).toHaveText('ĐANG NHẢY');
  await page.locator('#start').click();
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#action-status')).toHaveText('ĐANG CÚI');
  await page.keyboard.up('ArrowDown');
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.keyboard.down('s');
  await expect(page.locator('#duck')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.up('s');
  await expect(page.locator('#duck')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#jump').click();
  await expect(page.locator('#action-status')).toHaveText('ĐANG NHẢY');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/neon-jump.png', fullPage: true });
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.locator('#duck').hover();
  await page.mouse.down();
  await expect(page.locator('#action-status')).toHaveText('ĐANG CÚI');
  await page.screenshot({ path: 'test-results/neon-duck.png', fullPage: true });
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await expect(page.locator('#game-status')).toHaveText('ĐANG CHẠY');
});

test('bàn phím: đếm ngược, tạm dừng, kết thúc và chơi lại', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Chơi bằng bàn phím' }).click();
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  await expect(page.locator('#game-status')).toHaveText('ĐANG CHẠY', { timeout: 6000 });
  await page.keyboard.press('a');
  await page.keyboard.press('Escape');
  await expect(page.locator('#game-status')).toHaveText('TẠM DỪNG');
  const score = await page.locator('#score').textContent();
  await page.waitForTimeout(350);
  await expect(page.locator('#score')).toHaveText(score!);
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.locator('#game-status')).toHaveText('KẾT THÚC LƯỢT', { timeout: 30000 });
  await expect(page.locator('#best')).not.toHaveText('0000');
  await page.getByRole('button', { name: 'Chạy thêm lượt nữa' }).click();
  await expect(page.locator('#score')).toHaveText('0000');
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  expect(errors).toEqual([]);
});

for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
  test(`camera xử lý ${name} và còn chơi được bằng bàn phím`, async ({ page }) => {
    await page.addInitScript(errorName => {
      navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Camera test', errorName); };
    }, name);
    await page.goto('/');
    await page.getByRole('button', { name: 'Bật camera để chơi' }).click();
    await expect(page.locator('#camera-message')).toHaveClass(/error/);
    await expect(page.locator('#camera-badge')).toHaveText('ĐANG TẮT');
    await page.getByRole('button', { name: 'Chơi bằng bàn phím' }).click();
    await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  });
}

test('hủy quyền đang chờ sẽ dừng stream được trả về muộn', async ({ page }) => {
  await page.addInitScript(() => {
    let resolve: (stream: MediaStream) => void;
    const state = window as unknown as { resolveCamera: () => void; streamStopped: boolean };
    state.streamStopped = false;
    navigator.mediaDevices.getUserMedia = () => new Promise(done => { resolve = done; });
    state.resolveCamera = () => resolve({ getTracks: () => [{ stop: () => { state.streamStopped = true; } }] } as unknown as MediaStream);
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bật camera để chơi' }).click();
  await page.getByRole('button', { name: 'Hủy / Tắt camera' }).click();
  await page.evaluate(() => (window as unknown as { resolveCamera: () => void }).resolveCamera());
  await expect.poll(() => page.evaluate(() => (window as unknown as { streamStopped: boolean }).streamStopped)).toBe(true);
  await expect(page.locator('#camera-badge')).toHaveText('ĐANG TẮT');
});

test('giao diện desktop và điện thoại không tràn ngang', async ({ page }) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1050 : 844 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('#start')).toBeVisible();
    await page.screenshot({ path: `test-results/neon-${width}.png`, fullPage: true });
  }
});
