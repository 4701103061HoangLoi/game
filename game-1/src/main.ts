import './style.css';
import { DodgeGame } from './games/dodge';
import { TrackRenderer } from './games/renderer';
import { MotionCamera } from './camera/camera';
import { Steering } from './camera/steering';
import { Tutorial } from './ui/tutorial';

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Thiếu thành phần giao diện: ${id}`);
  return node as T;
}
const game = new DodgeGame();
const steering = new Steering();
const renderer = new TrackRenderer(element<HTMLCanvasElement>('game-canvas'));
const startButton = element<HTMLButtonElement>('start');
const pauseButton = element<HTMLButtonElement>('pause');
const cameraButton = element<HTMLButtonElement>('camera-toggle');
const recalibrateButton = element<HTMLButtonElement>('recalibrate');
const overlay = element('overlay');
const cameraMessage = element('camera-message');
const cameraBadge = element('camera-badge');
const video = element<HTMLVideoElement>('camera-video');
let cameraState: 'off' | 'loading' | 'calibrating' | 'ready' = 'off';
let mode: 'keyboard' | 'camera' = 'keyboard';
let tracking = false;
let lastTracked = 0;
let pauseReason = '';
let best = 0;
let tutorialSeen = false;
let tutorial: Tutorial | null = null;
let tutorialCompleted = false;
let uiKey = '';
let lastTime = performance.now();
try { best = Math.max(0, Number(localStorage.getItem('neon-dodge-best')) || 0); } catch { /* Local scores are optional in private browsing. */ }
try { tutorialSeen = localStorage.getItem('neon-dodge-tutorial-seen') === '1'; } catch { /* The guide still works without storage. */ }
const number = (value: number) => String(value).padStart(4, '0');
element('best').textContent = number(best);

function setCameraMessage(message: string, error = false) {
  cameraMessage.textContent = message;
  cameraMessage.classList.toggle('error', error);
}

function startTutorial() {
  tutorial = new Tutorial();
  tutorialCompleted = false;
  game.startPractice();
  uiKey = '';
}

function finishTutorial(skip = false) {
  tutorial = null;
  tutorialSeen = true;
  tutorialCompleted = !skip;
  try { localStorage.setItem('neon-dodge-tutorial-seen', '1'); } catch { /* Remember dismissal in memory for this visit. */ }
  game.start();
  if (!skip) game.phase = 'ready';
  uiKey = '';
  updateUi();
  if (!skip) startButton.focus();
}

const camera = new MotionCamera(video, position => {
  const now = performance.now();
  if (position) {
    lastTracked = now;
    if (!tracking) { tracking = true; uiKey = ''; }
  }
  if (cameraState === 'calibrating') {
    const done = steering.calibrate(position);
    element<HTMLProgressElement>('calibration-progress').value = steering.progress;
    if (done) {
      cameraState = 'ready';
      element('calibration-label').textContent = 'Đã hiệu chỉnh hướng đầu';
      setCameraMessage('Đã sẵn sàng! Mỗi lần xoay chuyển một làn. Ngẩng để nhảy, cúi đầu để chui.');
      cameraBadge.textContent = 'ĐÃ NHẬN DIỆN';
      uiKey = '';
    } else if (!position) {
      setCameraMessage('Chưa thấy rõ khuôn mặt. Nhìn vào camera, giữ mặt trong khung hình và bật đủ ánh sáng.');
    } else setCameraMessage('Nhìn thẳng vào camera, giữ đầu yên khoảng 2 giây để hiệu chỉnh.');
  } else if (cameraState === 'ready' && position) {
    if (game.phase === 'running' || game.phase === 'countdown') steering.lane = game.lane;
    const lane = steering.update(position);
    game.move(lane);
    if (game.phase === 'running') {
      game.duck(steering.action === 'duck');
      if (steering.action === 'jump') game.jump();
    }
    document.querySelectorAll('.lane-meter span').forEach((node, index) => node.classList.toggle('selected', index === lane));
    cameraBadge.textContent = 'ĐÃ NHẬN DIỆN';
    if (pauseReason === 'Mất dấu người chơi') setCameraMessage('Đã thấy bạn trở lại. Nhấn Tiếp tục khi sẵn sàng.');
  }
}, handleCameraError);

function pause(reason: string) {
  if (game.phase !== 'running' && game.phase !== 'countdown') return;
  game.pause();
  pauseReason = reason;
  uiKey = '';
}

function stopCamera() {
  camera.stop();
  cameraState = 'off';
  mode = 'keyboard';
  tracking = false;
  game.duck(false);
  steering.reset();
  element('calibration').hidden = true;
  element('live-label').hidden = true;
  video.parentElement!.classList.remove('live');
  cameraBadge.textContent = 'ĐANG TẮT';
  cameraBadge.classList.remove('active');
  cameraButton.querySelector('span')!.textContent = 'Bật camera để chơi';
  element('control-hint').innerHTML = '<kbd>←</kbd> <kbd>→</kbd> hoặc <kbd>A</kbd> <kbd>D</kbd> đổi làn';
  uiKey = '';
}

function handleCameraError(error: unknown) {
  pause('Camera bị gián đoạn');
  stopCamera();
  let message = 'Không khởi động được AI. Hãy thử lại hoặc chơi bằng bàn phím.';
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') message = 'Chưa được cấp quyền camera. Cho phép trong trình duyệt rồi thử lại, hoặc chơi bằng bàn phím.';
    else if (error.name === 'NotFoundError') message = 'Không tìm thấy camera. Kết nối webcam hoặc chơi bằng bàn phím.';
    else if (error.name === 'NotReadableError') message = 'Camera đang bận hoặc không truy cập được. Đóng ứng dụng dùng camera rồi thử lại.';
  } else if (error instanceof Error && (error.message.includes('HTTPS') || error.message.includes('ngắt kết nối'))) message = error.message;
  setCameraMessage(message, true);
}

cameraButton.addEventListener('click', async () => {
  if (cameraState !== 'off') {
    pause('Đã chuyển sang bàn phím');
    stopCamera();
    setCameraMessage('Camera đã tắt. Bạn có thể chơi bằng phím mũi tên hoặc A / D.');
    return;
  }
  pause('Đang thiết lập camera');
  cameraState = 'loading';
  mode = 'camera';
  tracking = false;
  cameraBadge.textContent = 'ĐANG TẢI AI';
  cameraButton.querySelector('span')!.textContent = 'Hủy / Tắt camera';
  setCameraMessage('Cho phép camera khi trình duyệt hỏi. Đang khởi động mô hình AI trên thiết bị…');
  uiKey = '';
  try {
    if (!(await camera.start())) return;
    cameraState = 'calibrating';
    steering.reset();
    element('calibration').hidden = false;
    element('live-label').hidden = false;
    video.parentElement!.classList.add('live');
    cameraBadge.textContent = 'ĐANG ĐO';
    cameraBadge.classList.add('active');
    cameraButton.querySelector('span')!.textContent = 'Tắt camera';
    element('control-hint').textContent = 'Xoay đầu đổi làn · Ngẩng để nhảy · Cúi đầu để chui';
    element('calibration-label').textContent = 'Giữ yên để hiệu chỉnh';
    setCameraMessage('Đưa khuôn mặt vào giữa khung hình, nhìn thẳng và giữ đầu yên khoảng 2 giây.');
    lastTracked = performance.now();
  } catch (error) { handleCameraError(error); }
});

recalibrateButton.addEventListener('click', () => {
  if (cameraState === 'off' || cameraState === 'loading') return;
  pause('Đang hiệu chỉnh lại');
  steering.reset();
  cameraState = 'calibrating';
  cameraBadge.textContent = 'ĐANG ĐO';
  element('calibration-label').textContent = 'Giữ yên để hiệu chỉnh';
  element<HTMLProgressElement>('calibration-progress').value = 0;
  uiKey = '';
});

startButton.addEventListener('click', () => {
  if (mode === 'camera' && (cameraState !== 'ready' || !tracking)) return;
  if (game.phase === 'paused') {
    game.resume();
    pauseReason = '';
    if (mode === 'camera') {
      game.duck(steering.action === 'duck');
      setCameraMessage('Xoay đầu đổi làn, ngẩng để nhảy, cúi đầu để chui. Giữ mặt trong khung hình.');
    }
  } else if (!tutorialSeen) startTutorial();
  else { tutorialCompleted = false; game.start(); }
  uiKey = '';
});

pauseButton.addEventListener('click', () => pause('Đường chạy đang chờ bạn'));
element('tutorial-skip').addEventListener('click', () => finishTutorial(true));
element('tutorial-open').addEventListener('click', () => {
  if (!['ready', 'over'].includes(game.phase) || (mode === 'camera' && (cameraState !== 'ready' || !tracking))) return;
  startTutorial();
});
element('exit-run').addEventListener('click', () => {
  tutorial = null;
  tutorialCompleted = false;
  stopCamera();
  game.start();
  game.phase = 'ready';
  setCameraMessage('Camera đã tắt. Bật lại để điều khiển bằng đầu hoặc chơi bằng bàn phím.');
  uiKey = '';
});

function move(direction: number) {
  if (mode === 'keyboard') game.move(game.lane + direction);
}
element('left').addEventListener('click', () => move(-1));
element('right').addEventListener('click', () => move(1));
element('jump').addEventListener('click', () => { if (mode === 'keyboard') game.jump(); });
const duckButton = element<HTMLButtonElement>('duck');
duckButton.addEventListener('pointerdown', event => {
  if (mode !== 'keyboard' || duckButton.disabled) return;
  event.preventDefault();
  duckButton.setPointerCapture(event.pointerId);
  game.duck(true);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  duckButton.addEventListener(event, () => { if (mode === 'keyboard') game.duck(false); });
}
duckButton.addEventListener('keydown', event => {
  if ([' ', 'Enter'].includes(event.key)) {
    event.preventDefault(); event.stopPropagation();
    if (mode === 'keyboard') game.duck(true);
  }
});
duckButton.addEventListener('keyup', event => {
  if ([' ', 'Enter'].includes(event.key) && mode === 'keyboard') game.duck(false);
});
duckButton.addEventListener('blur', () => { if (mode === 'keyboard') game.duck(false); });
window.addEventListener('keydown', event => {
  if (event.key === ' ' && event.target instanceof HTMLButtonElement) return;
  if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(event.key)) {
    event.preventDefault();
    if (!event.repeat) move(['ArrowLeft', 'a', 'A'].includes(event.key) ? -1 : 1);
  }
  if (game.phase === 'running' && ['ArrowUp', ' ', 'ArrowDown', 's', 'S'].includes(event.key)) {
    event.preventDefault();
    if (mode === 'keyboard') {
      if (['ArrowDown', 's', 'S'].includes(event.key)) game.duck(true);
      else if (!event.repeat) game.jump();
    }
  }
  if (['Escape', 'p', 'P'].includes(event.key)) {
    event.preventDefault();
    if (event.repeat) return;
    if (game.phase === 'paused') startButton.click();
    else pause('Đường chạy đang chờ bạn');
  }
});
window.addEventListener('keyup', event => {
  if (mode === 'keyboard' && ['ArrowDown', 's', 'S'].includes(event.key)) game.duck(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause('Bạn vừa rời màn hình'); game.duck(false); }
});
window.addEventListener('blur', () => { pause('Bạn vừa rời màn hình'); game.duck(false); });
window.addEventListener('pagehide', () => { pause('Bạn vừa rời màn hình'); stopCamera(); });

function updateUi() {
  element('score').textContent = number(game.score);
  element('level').textContent = String(game.level).padStart(2, '0');
  const key = `${game.phase}-${mode}-${cameraState}-${tracking}-${Math.ceil(game.countdown)}-${pauseReason}-${game.jumping}-${game.ducking}-${tutorial?.step}-${tutorialCompleted}-${tutorialSeen}`;
  if (uiKey === key) return;
  uiKey = key;
  const active = game.phase === 'running' || game.phase === 'countdown';
  const cameraBlocked = mode === 'camera' && (cameraState !== 'ready' || !tracking);
  element<HTMLButtonElement>('tutorial-open').disabled = !['ready', 'over'].includes(game.phase) || cameraBlocked;
  element('tutorial').hidden = !tutorial || game.phase !== 'running';
  if (tutorial?.current) {
    element('tutorial-progress').textContent = `TẬP CHƠI · ${tutorial.step + 1} / ${tutorial.total}`;
    element('tutorial-title').textContent = tutorial.current.title;
    element('tutorial-copy').textContent = tutorial.current[mode];
    element<HTMLProgressElement>('tutorial-meter').value = tutorial.step;
  }
  pauseButton.disabled = !active;
  recalibrateButton.disabled = active;
  element<HTMLButtonElement>('left').disabled = mode !== 'keyboard' || !active;
  element<HTMLButtonElement>('right').disabled = mode !== 'keyboard' || !active;
  element<HTMLButtonElement>('jump').disabled = mode !== 'keyboard' || game.phase !== 'running';
  duckButton.disabled = mode !== 'keyboard' || game.phase !== 'running';
  element('action-status').textContent = game.ducking ? 'ĐANG CÚI' : game.jumping ? 'ĐANG NHẢY' : 'ĐỨNG THẲNG';
  element('duck').setAttribute('aria-pressed', String(game.ducking));
  overlay.hidden = game.phase === 'running';
  overlay.classList.toggle('countdown', game.phase === 'countdown');
  startButton.hidden = game.phase === 'countdown';
  startButton.disabled = cameraBlocked;
  element('exit-run').hidden = !['over', 'paused'].includes(game.phase);
  element('overlay-mark').hidden = game.phase === 'countdown' || (game.phase === 'ready' && (!tutorialSeen || tutorialCompleted));
  const statuses = { ready: 'CHỜ XUẤT PHÁT', countdown: 'SẴN SÀNG', running: 'ĐANG CHẠY', paused: 'TẠM DỪNG', over: 'KẾT THÚC LƯỢT' };
  element('game-status').textContent = game.practice && game.phase === 'running' ? 'TẬP CHƠI' : statuses[game.phase];
  if (game.phase === 'ready') {
    element('overlay-title').textContent = 'Chỉ cần cử động đầu.';
    element('overlay-copy').textContent = 'Đổi làn. Nhảy lên. Cúi xuống.\nVượt vật cản và đi xa nhất có thể.';
    startButton.textContent = mode === 'camera' ? (cameraBlocked ? 'Đang chuẩn bị camera…' : 'Bắt đầu bằng camera →') : 'Chơi bằng bàn phím →';
    element('overlay-hint').textContent = mode === 'camera' ? 'Hiệu chỉnh xong, nhấn bắt đầu để vào đường chạy' : 'Hoặc bật camera bên cạnh để điều khiển chỉ bằng đầu';
    if (!tutorialSeen) {
      element('overlay-title').textContent = 'Làm quen đường chạy.';
      element('overlay-copy').textContent = 'Thử đổi làn, nhảy và cúi trước lượt đầu.\nBốn động tác, không vật cản, không tính điểm.';
      element('overlay-hint').textContent = mode === 'camera' ? 'Hiệu chỉnh camera xong, nhấn bắt đầu để tập chơi' : 'Bạn sẽ được hướng dẫn từng động tác. Có thể bỏ qua.';
    } else if (tutorialCompleted) {
      element('overlay-title').textContent = 'Bạn sẵn sàng rồi!';
      element('overlay-copy').textContent = 'Khối cam: đổi làn. Rào vàng: nhảy.\nThanh hồng: cúi. Bắt đầu lượt tính điểm nhé.';
      startButton.textContent = 'Vào đường chạy →';
      element('overlay-hint').textContent = 'Có thể mở lại bài tập bằng nút Tập chơi lại';
    }
  } else if (game.phase === 'countdown') {
    element('overlay-title').textContent = String(Math.max(1, Math.ceil(game.countdown)));
    element('overlay-copy').textContent = 'Sẵn sàng xuất phát';
    element('overlay-hint').textContent = '';
  } else if (game.phase === 'paused') {
    element('overlay-title').textContent = pauseReason === 'Mất dấu người chơi' ? 'Bạn đâu rồi?' : 'Nghỉ một nhịp.';
    element('overlay-copy').textContent = pauseReason === 'Mất dấu người chơi' ? 'Đưa mặt trở lại khung hình để AI nhận diện.\nĐiểm số và đường chạy vẫn được giữ nguyên.' : `${pauseReason}.\nTiếp tục khi bạn đã sẵn sàng.`;
    startButton.textContent = cameraBlocked ? 'Đang chờ nhận diện…' : 'Tiếp tục →';
    element('overlay-hint').textContent = cameraBlocked ? 'Có thể tắt camera để tiếp tục bằng bàn phím' : 'Esc / P cũng có thể tiếp tục';
  } else if (game.phase === 'over') {
    if (game.score > best) {
      best = game.score;
      element('best').textContent = number(best);
      try { localStorage.setItem('neon-dodge-best', String(best)); } catch { /* Scores still work without persistent storage. */ }
    }
    element('overlay-title').textContent = 'Thử lại. Đi xa hơn.';
    element('overlay-copy').textContent = `${game.score} điểm · ${game.elapsed.toFixed(1)} giây sống sót\n${game.score > 0 && game.score === best ? 'Kỷ lục của bạn. Sẵn sàng phá tiếp?' : 'Mỗi lần né là một bước tiến.'}`;
    startButton.textContent = 'Chạy thêm lượt nữa →';
    element('overlay-hint').textContent = 'Khối cam: đổi làn · Rào vàng: nhảy · Thanh hồng: cúi';
  }
}

function animate(now: number) {
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.1));
  lastTime = now;
  if (mode === 'camera' && tracking && now - lastTracked > 900) {
    tracking = false;
    if (cameraState === 'ready') {
      pause('Mất dấu người chơi');
      cameraBadge.textContent = 'MẤT DẤU';
      setCameraMessage('Không thấy rõ khuôn mặt. Nhìn lại vào camera; game đã được tạm dừng.');
    }
  }
  game.update(dt);
  if (tutorial && game.phase === 'running') {
    tutorial.update(game, dt);
    if (!tutorial.current) finishTutorial();
  }
  renderer.draw(game, now, dt);
  updateUi();
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
