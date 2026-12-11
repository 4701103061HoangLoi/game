import { expect, test } from '@playwright/test';
import { installHeadCamera } from './helpers/camera';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('neon-dodge-tutorial-seen', '1'));
});

test('chỉ góc đầu điều khiển đổi làn, nhảy và mất mặt tự tạm dừng', async ({ page }) => {
  await installHeadCamera(page);
  await page.goto('/');
  await page.locator('#camera-toggle').click();
  await expect(page.locator('#camera-badge')).toHaveText('ĐÃ NHẬN DIỆN', { timeout: 15000 });
  await page.evaluate(() => { (window as unknown as { headRoll: number }).headRoll = 22; });
  await page.waitForTimeout(250);
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headRoll: number }).headRoll = 0; });
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = -22; });
  await expect(page.locator('.lane-meter span').nth(0)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 0; });
  await page.waitForTimeout(300);
  await expect(page.locator('.lane-meter span').nth(0)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 22; });
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await page.waitForTimeout(250);
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 0; });
  await page.waitForTimeout(300);
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 22; });
  await expect(page.locator('.lane-meter span').nth(2)).toHaveClass('selected');
  await page.evaluate(() => { (window as unknown as { headYaw: number }).headYaw = 0; });
  await page.waitForTimeout(300);
  await expect(page.locator('.lane-meter span').nth(2)).toHaveClass('selected');
  await page.locator('#start').click();
  await expect(page.locator('#game-status')).toHaveText('ĐANG CHẠY', { timeout: 6000 });
  await expect(page.locator('.lane-meter span').nth(1)).toHaveClass('selected');
  await expect(page.locator('#jump')).toBeDisabled();
  await page.evaluate(() => { (window as unknown as { headPitch: number }).headPitch = -20; });
  await expect(page.locator('#action-status')).toHaveText('ĐANG NHẢY');
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.waitForTimeout(250);
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.evaluate(() => { (window as unknown as { headPitch: number }).headPitch = 20; });
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.locator('#pause').click();
  await page.waitForTimeout(150);
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.locator('#start').click();
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.evaluate(() => { (window as unknown as { headPitch: number }).headPitch = 0; });
  await expect(page.locator('#action-status')).toHaveText('ĐỨNG THẲNG');
  await page.evaluate(() => { (window as unknown as { headPitch: number | null; headYaw: number }).headPitch = null; });
  await expect(page.locator('#game-status')).toHaveText('TẠM DỪNG');
  await expect(page.locator('#start')).toBeDisabled();
  await page.evaluate(() => { (window as unknown as { headPitch: number }).headPitch = 0; });
  await expect(page.locator('#start')).toBeEnabled();
  await page.locator('#camera-toggle').click();
});

test('AI chạy trên luồng camera, chờ người chơi và dừng track khi tắt', async ({ page }) => {
  const errors: string[] = [];
  const remote: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:5173') && !request.url().startsWith('data:')) remote.push(request.url());
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const context = canvas.getContext('2d')!;
      const draw = () => { context.fillStyle = '#242424'; context.fillRect(0, 0, 640, 480); };
      draw();
      const stream = canvas.captureStream(15);
      (window as unknown as { cameraStream: MediaStream }).cameraStream = stream;
      const timer = setInterval(() => {
        draw();
        if (stream.getTracks().every(track => track.readyState === 'ended')) clearInterval(timer);
      }, 65);
      return stream;
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Bật camera để chơi' }).click();
  await expect(page.locator('#camera-badge')).toHaveText('ĐANG ĐO', { timeout: 30000 });
  await expect(page.locator('#camera-message')).toContainText('Chưa thấy rõ khuôn mặt', { timeout: 10000 });
  await expect(page.locator('#start')).toBeDisabled();
  await page.getByRole('button', { name: 'Tắt camera', exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { cameraStream: MediaStream }).cameraStream.getTracks().every(track => track.readyState === 'ended'))).toBe(true);
  expect(await page.locator('#camera-video').evaluate((video: HTMLVideoElement) => video.srcObject === null)).toBe(true);
  await expect(page.locator('#start')).toBeEnabled();
  expect(remote).toEqual([]);
  expect(errors).toEqual([]);
});
