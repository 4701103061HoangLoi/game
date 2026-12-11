import { expect, test } from '@playwright/test';
import { installHeadCamera } from './helpers/camera';

test('lần đầu tập đủ động tác, ghi nhớ, và có thể tập lại', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('#overlay-title')).toHaveText('Làm quen đường chạy.');
  expect(await page.locator('#camera-video').evaluate((video: HTMLVideoElement) => video.srcObject)).toBeNull();
  await page.locator('#start').click();
  await expect(page.locator('#game-status')).toHaveText('TẬP CHƠI');
  await expect(page.locator('#tutorial-title')).toHaveText('Thử chuyển sang làn trái');
  await page.screenshot({ path: 'test-results/tutorial-desktop.png', fullPage: true });
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tutorial-progress')).toHaveText('TẬP CHƠI · 1 / 3');
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#tutorial-title')).toHaveText('Giờ chuyển sang làn phải');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tutorial-title')).toHaveText('Thử nhảy lên');
  await page.keyboard.press('Space');
  await expect(page.locator('#overlay-title')).toHaveText('Bạn sẵn sàng rồi!');
  await expect(page.locator('#score')).toHaveText('0000');
  await expect(page.locator('#best')).toHaveText('0000');
  expect(await page.evaluate(() => localStorage.getItem('neon-dodge-tutorial-seen'))).toBe('1');
  await page.getByRole('button', { name: 'Vào đường chạy' }).click();
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  await page.reload();
  await expect(page.locator('#overlay-title')).toHaveText('Chỉ cần cử động đầu.');
  await page.locator('#start').click();
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  await page.reload();
  await page.getByRole('button', { name: 'Tập chơi lại' }).click();
  await expect(page.locator('#tutorial-title')).toHaveText('Thử chuyển sang làn trái');
  await page.locator('#tutorial-skip').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
});

test('điện thoại: bỏ qua hướng dẫn và không hiện lại sau tải trang', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.screenshot({ path: 'test-results/tutorial-welcome-mobile.png', fullPage: true });
  await page.locator('#start').click();
  await expect(page.locator('#tutorial')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/tutorial-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Bỏ qua hướng dẫn' }).click();
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  await page.reload();
  await expect(page.locator('#overlay-title')).toHaveText('Chỉ cần cử động đầu.');
});

test('camera: tập cử chỉ đầu, mất mặt tạm dừng và tiếp tục đúng bước', async ({ page }) => {
  await installHeadCamera(page);
  await page.goto('/');
  await page.locator('#camera-toggle').click();
  await expect(page.locator('#camera-badge')).toHaveText('ĐÃ NHẬN DIỆN', { timeout: 15000 });
  await page.locator('#start').click();
  await expect(page.locator('#tutorial-copy')).toContainText('Mỗi lần xoay chuyển một làn');
  await page.evaluate(() => { (window as unknown as { headRoll: number }).headRoll = -22; });
  await page.waitForTimeout(250);
  await expect(page.locator('#tutorial-title')).toHaveText('Thử chuyển sang làn trái');
  await page.evaluate(() => { (window as unknown as { headRoll: number }).headRoll = 0; });
  await page.evaluate(() => { (window as unknown as { headPitch: number | null }).headPitch = null; });
  await expect(page.locator('#game-status')).toHaveText('TẠM DỪNG');
  await expect(page.locator('#start')).toBeDisabled();
  await page.evaluate(() => { (window as unknown as { headPitch: number }).headPitch = 0; });
  await expect(page.locator('#start')).toBeEnabled();
  await page.locator('#start').click();
  await expect(page.locator('#tutorial-title')).toHaveText('Thử chuyển sang làn trái');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = -22; });
  await expect(page.locator('#tutorial-title')).toHaveText('Giờ chuyển sang làn phải');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 22; });
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await expect(page.locator('#tutorial-title')).toHaveText('Giờ chuyển sang làn phải');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 0; });
  await page.waitForTimeout(300);
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 22; });
  await expect(page.locator('#tutorial-title')).toHaveText('Thử nhảy lên');
  await page.evaluate(() => {
    const state = window as unknown as { headYaw: number; headPitch: number };
    state.headYaw = 0; state.headPitch = -20;
  });
  await expect(page.locator('#overlay-title')).toHaveText('Bạn sẵn sàng rồi!');
  await expect(page.locator('#score')).toHaveText('0000');
  await page.locator('#camera-toggle').click();
});

test('chặn localStorage vẫn bỏ qua được và không lặp hướng dẫn trong cùng lần mở', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Storage.prototype.setItem = () => { throw new DOMException('Blocked', 'SecurityError'); };
  });
  await page.goto('/');
  await page.locator('#start').click();
  await page.locator('#tutorial-skip').click();
  await page.keyboard.press('Escape');
  await page.locator('#exit-run').click();
  await page.locator('#start').click();
  await expect(page.locator('#game-status')).toHaveText('SẴN SÀNG');
  expect(errors).toEqual([]);
});
