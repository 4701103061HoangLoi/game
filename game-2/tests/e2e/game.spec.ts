import { expect, test, type Page } from '@playwright/test';

async function fakeVideo(page: Page) {
  await page.addInitScript(() => {
    const state = window as any;
    state.signs = { hand: true, face: true, label: 'None', smile: 0.05, mouth: 0.05, blinkLeft: 0.05, blinkRight: 0.05, brows: 0.05, pucker: 0.05, frown: 0.05, press: 0.05, frozen: false };
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 480;
      const context = canvas.getContext('2d')!;
      const draw = () => { context.fillStyle = '#242424'; context.fillRect(0, 0, 640, 480); };
      draw(); const stream = canvas.captureStream(15); state.cameraStream = stream;
      const timer = setInterval(() => {
        if (!state.signs.frozen) draw();
        if (stream.getTracks().every(track => track.readyState === 'ended')) clearInterval(timer);
      }, 65);
      return stream;
    };
  });
}
async function mockAI(page: Page) {
  await fakeVideo(page);
  await page.route(/\/node_modules\/\.vite\/deps\/@mediapipe_tasks-vision\.js(?:\?.*)?$/, route => route.fulfill({
    contentType: 'application/javascript',
    body: `export const FilesetResolver = {forVisionTasks: async () => ({})};
      const points = [{x:.2,y:.2},{x:.8,y:.8}];
      export const GestureRecognizer = {createFromOptions: async () => ({close(){},recognizeForVideo(){ const s=window.signs; return {landmarks:s.hand?[points]:[],gestures:s.hand?[[{categoryName:s.label,score:.95}]]:[]}; }})};
      export const FaceLandmarker = {createFromOptions: async () => ({close(){},detectForVideo(){const s=window.signs;return {faceLandmarks:s.face?[points]:[],faceBlendshapes:s.face?[{categories:[{categoryName:'mouthSmileLeft',score:s.smile},{categoryName:'mouthSmileRight',score:s.smile},{categoryName:'jawOpen',score:s.mouth},{categoryName:'eyeBlinkLeft',score:s.blinkLeft},{categoryName:'eyeBlinkRight',score:s.blinkRight},{categoryName:'browInnerUp',score:s.brows},{categoryName:'browOuterUpLeft',score:s.brows},{categoryName:'browOuterUpRight',score:s.brows},{categoryName:'mouthPucker',score:s.pucker},{categoryName:'browDownLeft',score:s.frown},{categoryName:'browDownRight',score:s.frown},{categoryName:'mouthPressLeft',score:s.press},{categoryName:'mouthPressRight',score:s.press}]}]:[]}; }})};`,
  }));
}
async function signs(page: Page, value: Record<string, unknown>) {
  await page.evaluate(value => Object.assign((window as any).signs, value), value);
}

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { Math.random = () => (window as any).questRandomValue ?? 0; }); });

test('practice: hold, release, face, pause, finish, replay; never opens camera or saves camera score', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new Error('Practice must not open camera'); }; });
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.clock.install(); await page.goto('/');
  await page.locator('#practice').click(); await page.clock.runFor(3100);
  await expect(page.locator('#round-overlay')).toBeHidden();
  await page.keyboard.down('1'); await page.clock.runFor(700); await expect(page.locator('#score')).toHaveText('010');
  await page.clock.runFor(1500); await expect(page.locator('#score')).toHaveText('010');
  await page.keyboard.up('1'); await page.clock.runFor(350); await expect(page.locator('#target-name')).toHaveText('Cười lên nào');
  await page.keyboard.down('4'); await page.clock.runFor(700); await page.keyboard.up('4'); await expect(page.locator('#score')).toHaveText('020');
  await page.keyboard.press('Escape'); const time = await page.locator('#time').textContent();
  await page.clock.runFor(5000); await expect(page.locator('#time')).toHaveText(time!);
  await page.locator('#start').click(); await page.clock.runFor(61000);
  await expect(page.locator('#overlay-title')).toHaveText('Hết giờ!'); await expect(page.locator('#best')).toHaveText('000');
  expect(await page.evaluate(() => localStorage.getItem('gesture-quest-best'))).toBeNull();
  await page.locator('#start').click(); await expect(page.locator('#score')).toHaveText('000');
  expect(errors).toEqual([]);
});

test('touch buttons hold until released outside the button', async ({ page }) => {
  await page.goto('/'); await page.locator('#practice').click(); await expect(page.locator('#round-overlay')).toBeVisible(); await expect(page.locator('#round-overlay')).toBeHidden({ timeout: 6000 });
  const palm = page.locator('[data-gesture="palm"]'); await palm.hover(); await page.mouse.down();
  await expect(palm).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#score')).toHaveText('010');
  await page.mouse.move(1, 1); await page.mouse.up(); await expect(palm).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#target-name')).toHaveText('Cười lên nào');
});

test('camera calibrates and scores both hand and face, prevents repeats, pauses on loss and cleans up', async ({ page }) => {
  await mockAI(page); await page.goto('/'); await expect(page.locator('#start')).toBeDisabled();
  await page.locator('#camera-enable').click(); await expect(page.locator('#camera-state')).toHaveText('CAMERA ĐANG BẬT', { timeout: 15000 });
  await page.locator('#start').click(); await expect(page.locator('#round-overlay')).toBeVisible(); await expect(page.locator('#round-overlay')).toBeHidden({ timeout: 6000 });
  await signs(page, { label: 'Open_Palm' }); await expect(page.locator('#score')).toHaveText('010');
  await page.waitForTimeout(1000); await expect(page.locator('#score')).toHaveText('010');
  await signs(page, { label: 'None' }); await expect(page.locator('#target-name')).toHaveText('Cười lên nào');
  await signs(page, { smile: 0.8 }); await expect(page.locator('#score')).toHaveText('020');
  await signs(page, { face: false, hand: false }); await expect(page.locator('#overlay-title')).toHaveText('Tạm dừng');
  await expect(page.locator('#start')).toBeDisabled();
  await signs(page, { face: true, hand: true, smile: 0.05 }); await expect(page.locator('#start')).toBeEnabled();
  await page.locator('#start').click(); await page.locator('#pause').click(); await page.locator('#exit').click();
  expect(await page.evaluate(() => (window as any).cameraStream.getTracks().every((track: MediaStreamTrack) => track.readyState === 'ended'))).toBe(true);
  expect(await page.locator('#camera-video').evaluate((node: HTMLVideoElement) => node.srcObject === null)).toBe(true);
});

test('frozen video cannot keep a stale gesture alive', async ({ page }) => {
  await mockAI(page); await page.goto('/'); await page.locator('#camera-enable').click();
  await expect(page.locator('#camera-state')).toHaveText('CAMERA ĐANG BẬT', { timeout: 15000 });
  await page.locator('#start').click(); await expect(page.locator('#round-overlay')).toBeVisible(); await expect(page.locator('#round-overlay')).toBeHidden({ timeout: 6000 });
  await signs(page, { label: 'Open_Palm', frozen: true });
  await expect(page.locator('#overlay-title')).toHaveText('Tạm dừng'); await expect(page.locator('#score')).toHaveText('000');
  await expect(page.locator('#hand-status')).toHaveText('Chưa thấy bàn tay');
});

for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
  test(`camera ${name} leaves practice usable`, async ({ page }) => {
    await page.addInitScript(name => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Test camera', name); }; }, name);
    await page.goto('/'); await page.locator('#camera-enable').click();
    await expect(page.locator('#calibration')).toHaveClass(/error/); await expect(page.locator('#camera-state')).toHaveText('CAMERA ĐANG TẮT');
    await page.locator('#practice').click(); await expect(page.locator('#score-label')).toHaveText('ĐIỂM TẬP');
  });
}

test('cancel permission request stops a stream returned late', async ({ page }) => {
  await page.addInitScript(() => {
    const state = window as any; let resolve: (stream: MediaStream) => void;
    state.streamStopped = false;
    navigator.mediaDevices.getUserMedia = () => new Promise(done => { resolve = done; });
    state.resolveCamera = () => resolve({ getTracks: () => [{ stop: () => { state.streamStopped = true; } }] } as unknown as MediaStream);
  });
  await page.goto('/'); await page.locator('#camera-enable').click(); await page.locator('#camera-toggle').click();
  await page.evaluate(() => (window as any).resolveCamera());
  await expect.poll(() => page.evaluate(() => (window as any).streamStopped)).toBe(true);
  await expect(page.locator('#camera-state')).toHaveText('CAMERA ĐANG TẮT');
});

test('both real models run locally on a blank video without inventing detections', async ({ page }) => {
  const errors: string[] = [], remote: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:5174') && !request.url().startsWith('data:')) remote.push(request.url()); });
  await fakeVideo(page); await page.goto('/'); await page.locator('#camera-enable').click();
  await expect(page.locator('#camera-state')).toHaveText('HIỆU CHỈNH KHUÔN MẶT', { timeout: 35000 });
  await page.waitForTimeout(1000); await expect(page.locator('#start')).toBeDisabled();
  await expect(page.locator('#hand-status')).toHaveText('Chưa thấy bàn tay');
  await page.locator('#camera-toggle').click();
  expect(await page.evaluate(() => (window as any).cameraStream.getTracks().every((track: MediaStreamTrack) => track.readyState === 'ended'))).toBe(true);
  expect(remote).toEqual([]); expect(errors).toEqual([]);
});

test('desktop and mobile layouts, readable hierarchy and no horizontal overflow', async ({ page }) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1100 : 844 }); await page.goto('/'); await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('h1').evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(32);
    await expect(page.locator('#camera-enable')).toBeVisible();
    expect(await page.locator('#placeholder').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    await page.screenshot({ path: `test-results/gesture-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install(); await page.goto('/'); await page.locator('#practice').click(); await page.clock.runFor(3100);
  await expect(page.locator('#target-name')).toBeInViewport();
  await page.screenshot({ path: 'test-results/gesture-practice-390.png', fullPage: true });
});

test('new hand and face gestures score through the camera pipeline', async ({ page }) => {
  await mockAI(page); await page.goto('/');
  await page.evaluate(() => { (window as any).questRandomValue = 3.5 / 7; });
  await page.locator('#camera-enable').click(); await expect(page.locator('#camera-state')).toHaveText('CAMERA ĐANG BẬT', { timeout: 15000 });
  await page.locator('#start').click(); await expect(page.locator('#round-overlay')).toBeVisible(); await expect(page.locator('#round-overlay')).toBeHidden({ timeout: 6000 });
  const neutral = { smile: 0.05, mouth: 0.05, blinkLeft: 0.05, blinkRight: 0.05, brows: 0.05, pucker: 0.05, frown: 0.05, press: 0.05 };
  let score = 0;
  const pairs = [
    { hand: 'Giơ chữ V', label: 'Victory', index: 3, face: 'Nhắm một mắt', faceIndex: 2, expression: { blinkLeft: 0.85 } },
    { hand: 'Chỉ tay lên', label: 'Pointing_Up', index: 4, face: 'Nhướng mày', faceIndex: 3, expression: { brows: 0.85 } },
    { hand: 'Ngón cái xuống', label: 'Thumb_Down', index: 5, face: 'Chu môi', faceIndex: 4, expression: { pucker: 0.85 } },
    { hand: 'Mở bàn tay', label: 'Open_Palm', index: 0, face: 'Ngạc nhiên', faceIndex: 5, expression: { mouth: 0.85, brows: 0.85 } },
    { hand: 'Nắm bàn tay', label: 'Closed_Fist', index: 1, face: 'Cau mày', faceIndex: 6, expression: { frown: 0.85 } },
    { hand: 'Giơ ngón cái', label: 'Thumb_Up', index: 2, face: 'Mím môi', faceIndex: 7, expression: { press: 0.85 } },
  ];
  for (const pair of pairs) {
    await page.evaluate(value => { (window as any).questRandomValue = value; }, (pair.index + 0.5) / 7);
    await signs(page, { ...neutral, label: 'None' });
    await expect(page.locator('#target-name')).toHaveText(pair.hand);
    await signs(page, { label: pair.label }); score += 10;
    await expect(page.locator('#score')).toHaveText(String(score).padStart(3, '0'));
    await page.evaluate(value => { (window as any).questRandomValue = value; }, (pair.faceIndex + 0.5) / 8);
    await signs(page, { label: 'None' }); await expect(page.locator('#target-name')).toHaveText(pair.face);
    await signs(page, pair.expression); score += 10;
    await expect(page.locator('#score')).toHaveText(String(score).padStart(3, '0'));
  }
  await page.evaluate(() => { (window as any).questRandomValue = 6.5 / 7; });
  await signs(page, neutral); await expect(page.locator('#target-name')).toHaveText('Dấu I love you');
  await signs(page, { label: 'ILoveYou' }); await expect(page.locator('#score')).toHaveText('130');
  await page.waitForTimeout(800); await expect(page.locator('#score')).toHaveText('130');
});

test('practice has all fifteen icons and supports new number and letter keys', async ({ page }) => {
  await page.clock.install(); await page.goto('/');
  await page.evaluate(() => { (window as any).questRandomValue = 6.5 / 7; });
  await page.locator('#practice').click(); await page.clock.runFor(3100);
  await expect(page.locator('#gesture-buttons button')).toHaveCount(15);
  await expect(page.locator('#gesture-buttons svg')).toHaveCount(15);
  await expect(page.locator('#target-name')).toHaveText('Dấu I love you');
  await page.keyboard.down('9'); await page.clock.runFor(700); await expect(page.locator('#score')).toHaveText('010');
  await page.evaluate(() => { (window as any).questRandomValue = 4.5 / 8; });
  await page.keyboard.up('9'); await page.clock.runFor(350); await expect(page.locator('#target-name')).toHaveText('Chu môi');
  await page.keyboard.down('W'); await page.clock.runFor(700); await expect(page.locator('#score')).toHaveText('020');
  await page.keyboard.up('W'); await page.clock.runFor(50); await expect(page.locator('[data-gesture="pucker"]')).toHaveAttribute('aria-pressed', 'false');
  for (const [key, id] of [['6', 'victory'], ['7', 'point'], ['8', 'thumbDown'], ['0', 'wink'], ['Q', 'brows'], ['E', 'surprise'], ['R', 'frown'], ['T', 'press']]) {
    await page.keyboard.down(key); await page.clock.runFor(50); await expect(page.locator(`[data-gesture="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.up(key); await page.clock.runFor(50); await expect(page.locator(`[data-gesture="${id}"]`)).toHaveAttribute('aria-pressed', 'false');
  }
});
