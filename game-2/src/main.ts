import { GestureCamera } from './camera/camera';
import { emptyFrame, FaceCalibration } from './camera/interpret';
import { challenges, GestureGame, holdDuration } from './games/gesture';
import type { Gesture, ObservedGestures } from './games/gesture';
import { gestureIcon } from './ui/icons';

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string) => element<HTMLButtonElement>(id);
const text = (id: string, value: string) => { const node = element(id); if (node.textContent !== value) node.textContent = value; };
const video = element<HTMLVideoElement>('camera-video');
const tracking = element<HTMLCanvasElement>('tracking');
const context = tracking.getContext('2d')!;
const game = new GestureGame();
const calibration = new FaceCalibration();
let frame = emptyFrame();
let cameraState: 'off' | 'loading' | 'calibrating' | 'ready' = 'off';
let practice = false;
let manual: Gesture | null = null;
let lastSeen = performance.now();
let pauseReason = '';
let cameraMessage = '';
let cameraError = false;
let best = 0;
try { const saved = Number(localStorage.getItem('gesture-quest-best')); if (Number.isFinite(saved) && saved >= 0) best = saved; } catch { /* Storage may be unavailable. */ }

const camera = new GestureCamera(video, next => {
  frame = next;
  if (next.hand.present || next.face.present) lastSeen = performance.now();
  if (cameraState === 'calibrating') {
    calibration.observe(next.face);
    if (calibration.baseline) {
      cameraState = 'ready';
      cameraMessage = 'Đã hiệu chỉnh. Đưa mặt và một bàn tay vào khung hình, rồi bấm Bắt đầu lượt chơi.';
    }
  }
}, error => failCamera(error));

function stopCamera() {
  camera.stop(); cameraState = 'off'; frame = emptyFrame(); calibration.reset();
}

function pause(reason: string) {
  game.pause(); manual = null; pauseReason = reason;
}

function failCamera(error: unknown) {
  pause('Camera bị gián đoạn. Bật lại camera để tiếp tục.');
  stopCamera(); cameraError = true;
  const name = error instanceof Error ? error.name : '';
  const messages: Record<string, string> = {
    NotAllowedError: 'Chưa được cấp quyền camera. Cho phép camera trong trình duyệt hoặc chọn tập bằng bàn phím.',
    NotFoundError: 'Không tìm thấy camera. Kết nối webcam hoặc chọn tập bằng bàn phím.',
    NotReadableError: 'Không mở được camera. Kiểm tra ứng dụng khác đang dùng webcam rồi thử lại.',
  };
  cameraMessage = messages[name] ?? (error instanceof Error ? error.message : 'Không khởi động được AI. Thử lại hoặc tập bằng bàn phím.');
}

async function toggleCamera() {
  if (cameraState !== 'off') {
    pause('Camera đã tắt. Bật lại camera và hiệu chỉnh để tiếp tục.');
    stopCamera(); cameraMessage = ''; cameraError = false; return;
  }
  if (practice) { game.phase = 'ready'; practice = false; manual = null; }
  cameraState = 'loading'; cameraError = false;
  cameraMessage = 'Đang tải mô hình tay và mặt trên thiết bị. Lần đầu có thể mất vài giây.';
  calibration.reset();
  try {
    if (!await camera.start()) return;
    cameraState = 'calibrating'; lastSeen = performance.now();
    cameraMessage = 'Nhìn thẳng, khép miệng và thả lỏng khuôn mặt khoảng 2 giây. Giữ tay trong khung hình.';
  } catch (error) { failCamera(error); }
}

function canPlay() {
  return practice || (cameraState === 'ready' && frame.hand.present && frame.face.present);
}

function begin() {
  if (!canPlay()) return;
  manual = null;
  if (game.phase === 'paused') game.resume();
  else if (game.phase === 'ready' || game.phase === 'over') game.start(practice);
  render();
  if (innerWidth <= 760) window.scrollTo(0, 0);
}

function beginPractice() {
  stopCamera(); practice = true; manual = null; cameraMessage = ''; cameraError = false;
  game.start(true);
  render();
  if (innerWidth <= 760) window.scrollTo(0, 0);
}

button('camera-enable').addEventListener('click', toggleCamera);
button('camera-toggle').addEventListener('click', toggleCamera);
button('start').addEventListener('click', begin);
button('practice').addEventListener('click', beginPractice);
button('practice-intro').addEventListener('click', beginPractice);
button('pause').addEventListener('click', () => pause('Nghỉ một nhịp. Bấm Tiếp tục khi sẵn sàng.'));
button('exit').addEventListener('click', () => {
  stopCamera(); practice = false; manual = null; cameraMessage = ''; cameraError = false;
  game.start(false); game.phase = 'ready';
});
button('recalibrate').addEventListener('click', () => {
  if (cameraState !== 'ready') return;
  pause('Đang hiệu chỉnh lại khuôn mặt.');
  calibration.reset(); cameraState = 'calibrating';
  cameraMessage = 'Nhìn thẳng, khép miệng và thả lỏng khuôn mặt khoảng 2 giây.';
});

for (const challenge of challenges) {
  const node = document.createElement('button');
  node.type = 'button'; node.className = 'gesture-button'; node.dataset.gesture = challenge.id; node.setAttribute('aria-pressed', 'false');
  node.innerHTML = `${gestureIcon(challenge.id)}<span>${challenge.name}</span><kbd>${challenge.key}</kbd>`;
  node.addEventListener('pointerdown', event => {
    if (!practice || game.phase !== 'running') return;
    event.preventDefault(); node.setPointerCapture(event.pointerId); manual = challenge.id;
  });
  const release = () => { if (manual === challenge.id) manual = null; };
  node.addEventListener('pointerup', release);
  node.addEventListener('pointercancel', release);
  node.addEventListener('lostpointercapture', release);
  node.addEventListener('keydown', event => {
    if (practice && game.phase === 'running' && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); manual = challenge.id; }
  });
  node.addEventListener('keyup', release);
  element('gesture-buttons').append(node);
}
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
    event.preventDefault();
    if (game.phase === 'paused') begin(); else pause('Nghỉ một nhịp. Bấm Tiếp tục khi sẵn sàng.');
    return;
  }
  const challenge = challenges.find(item => item.key === event.key.toLowerCase());
  if (practice && challenge && game.phase === 'running') { event.preventDefault(); manual = challenge.id; }
});
window.addEventListener('keyup', event => {
  if (challenges.some(item => item.key === event.key.toLowerCase() && item.id === manual)) manual = null;
});
window.addEventListener('blur', () => pause('Cửa sổ mất tiêu điểm. Bấm Tiếp tục khi quay lại.'));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause('Bạn đã rời trang. Bấm Tiếp tục khi quay lại.'); });
window.addEventListener('pagehide', () => { pause('Bật lại camera để tiếp tục.'); stopCamera(); });

function observed(): ObservedGestures {
  if (!practice) return { hand: frame.hand.present ? frame.hand.gesture : null, face: calibration.gesture(frame.face) };
  const challenge = challenges.find(item => item.id === manual);
  return { hand: challenge?.kind === 'hand' ? challenge.id as ObservedGestures['hand'] : null, face: challenge?.kind === 'face' ? challenge.id as ObservedGestures['face'] : null };
}

let shownIcon = '';
function render() {
  const active = game.phase !== 'ready';
  const busy = game.phase === 'running' || game.phase === 'countdown';
  document.body.classList.toggle('is-playing', active);
  const target = game.target;
  const iconKey = active ? target.id : 'palm';
  if (shownIcon !== iconKey) {
    element('target-icon').innerHTML = gestureIcon(iconKey);
    element('placeholder-icon').innerHTML = gestureIcon(iconKey);
    shownIcon = iconKey;
  }
  text('best', String(best).padStart(3, '0'));
  text('score', String(game.score).padStart(3, '0'));
  text('score-label', practice ? 'ĐIỂM TẬP' : 'ĐIỂM');
  text('time', `${Math.ceil(game.remaining)}s`);
  element('time').closest('.hud')!.classList.toggle('urgent', game.remaining <= 10);
  text('correct', String(game.successes)); text('missed', String(game.misses));
  text('mode-badge', practice ? 'TẬP BẰNG PHÍM' : 'CHẾ ĐỘ CAMERA');
  text('camera-state', practice ? 'KHÔNG DÙNG CAMERA' : ({ off: 'CAMERA ĐANG TẮT', loading: 'ĐANG KHỞI ĐỘNG AI', calibrating: 'HIỆU CHỈNH KHUÔN MẶT', ready: 'CAMERA ĐANG BẬT' })[cameraState]);
  element('placeholder').hidden = !practice && (cameraState === 'calibrating' || cameraState === 'ready');
  element('live-label').hidden = practice || cameraState !== 'ready';
  element('detectors').hidden = practice;
  button('camera-enable').hidden = practice;
  button('practice-intro').hidden = practice;
  text('placeholder-title', practice ? 'Giữ phím để ra dấu.' : cameraState === 'loading' ? 'Đang khởi động AI…' : 'Tay và mặt. Cùng vào nhịp.');
  text('placeholder-copy', practice ? 'Giữ phím 1–9, 0, Q, W, E, R, T hoặc các nút phía dưới. Đây là lượt tập, điểm không lưu kỷ lục.' : 'Đưa mặt và một bàn tay vào khung hình. Camera chỉ mở khi bạn cho phép.');
  text('camera-enable', cameraState === 'loading' ? 'Hủy khởi động' : 'Bật camera →');
  button('camera-toggle').disabled = cameraState === 'off';
  text('camera-toggle', cameraState === 'loading' ? 'Hủy khởi động' : 'Tắt camera');
  button('recalibrate').disabled = cameraState !== 'ready' || busy;
  const current = observed();
  text('hand-status', frame.hand.present ? challenges.find(item => item.id === current.hand)?.name ?? 'Đã thấy bàn tay' : 'Chưa thấy bàn tay');
  text('hand-confidence', frame.hand.present && current.hand ? `Độ tin cậy ${Math.round(frame.hand.confidence * 100)}%` : 'Dùng tay trái hoặc phải, lòng bàn tay hướng camera');
  text('face-status', frame.face.present ? challenges.find(item => item.id === current.face)?.name ?? 'Đã thấy khuôn mặt' : 'Chưa thấy khuôn mặt');
  text('face-confidence', calibration.baseline ? 'Đã hiệu chỉnh khuôn mặt' : 'Thả lỏng mặt để hiệu chỉnh');
  element('calibration').hidden = practice || (!cameraMessage && cameraState === 'off');
  element('calibration').classList.toggle('error', cameraError);
  text('calibration-title', cameraError ? 'Camera chưa sẵn sàng' : cameraState === 'loading' ? 'Đang chuẩn bị camera…' : cameraState === 'ready' ? 'Camera đã sẵn sàng' : 'Làm quen với khuôn mặt của bạn');
  text('camera-message', cameraMessage);
  element<HTMLProgressElement>('calibration-progress').value = calibration.progress;
  element('practice-controls').hidden = !practice;
  for (const node of element('gesture-buttons').querySelectorAll('button')) node.setAttribute('aria-pressed', String(manual === node.dataset.gesture));
  text('target-kind', active ? target.kind === 'hand' ? 'BÀN TAY' : 'KHUÔN MẶT' : 'TAY + MẶT');
  element('target-kind').classList.toggle('face', active && target.kind === 'face');
  element('target-icon').classList.toggle('face', active && target.kind === 'face');
  text('target-name', active ? target.name : 'Sẵn sàng ra dấu?');
  text('target-instruction', active ? practice ? `Giữ phím ${target.key} hoặc nút “${target.name}” trong 0,6 giây.` : target.instruction : 'Làm đúng động tác được yêu cầu, giữ 0,6 giây để ghi 10 điểm.');
  text('task-time', !active ? 'Mỗi yêu cầu: 8 giây' : game.waitingForRelease ? 'Thả động tác để tiếp tục' : `Còn ${Math.ceil(game.taskRemaining)} giây`);
  text('hold-label', game.waitingForRelease ? 'Đã hoàn thành động tác' : 'Tiến độ giữ động tác');
  text('hold-time', `${(game.waitingForRelease ? holdDuration : game.held).toFixed(1).replace('.', ',')} / 0,6s`);
  element<HTMLProgressElement>('hold-progress').value = game.progress;
  let feedback = 'Bật camera hoặc chọn tập bằng bàn phím.';
  if (game.phase === 'running') {
    feedback = game.waitingForRelease ? '+10 điểm! Thả động tác vừa làm để nhận yêu cầu mới.' : game.feedback === 'miss' ? 'Hết giờ động tác trước. Bắt nhịp với yêu cầu mới nhé!' : practice ? `Giữ phím ${target.key} để thực hiện động tác.` : !frame[target.kind].present ? (target.kind === 'hand' ? 'Đưa bàn tay vào khung hình.' : 'Đưa khuôn mặt vào khung hình.') : current[target.kind] === target.id ? 'Đúng rồi, giữ thêm một nhịp!' : 'Làm theo động tác trên màn hình.';
  } else if (game.phase === 'paused') feedback = pauseReason;
  else if (game.phase === 'countdown') feedback = 'Chuẩn bị tay và mặt. Sắp bắt đầu!';
  else if (game.phase === 'over') feedback = practice ? 'Lượt tập hoàn tất. Thử camera khi sẵn sàng!' : 'Hoàn tất! Chơi lại để vượt kỷ lục.';
  else if (cameraState === 'ready') feedback = canPlay() ? 'Đã thấy tay và mặt. Bắt đầu thôi!' : 'Đưa mặt và một bàn tay vào khung hình để bắt đầu.';
  text('feedback', feedback);
  element('feedback').className = `feedback${game.waitingForRelease ? ' correct' : game.feedback === 'miss' ? ' warning' : ''}`;
  button('start').disabled = busy || !canPlay();
  text('start', game.phase === 'paused' ? 'Tiếp tục →' : game.phase === 'over' ? 'Chơi lại →' : busy ? 'Đang chơi…' : 'Bắt đầu lượt chơi →');
  button('pause').disabled = !busy;
  button('practice').disabled = busy;
  element('round-overlay').hidden = !['countdown', 'paused', 'over'].includes(game.phase);
  element('round-overlay').classList.toggle('countdown', game.phase === 'countdown');
  text('overlay-title', game.phase === 'countdown' ? String(Math.ceil(game.countdown)) : game.phase === 'paused' ? 'Tạm dừng' : 'Hết giờ!');
  text('overlay-copy', game.phase === 'countdown' ? 'Sẵn sàng bắt nhịp' : game.phase === 'paused' ? pauseReason : `${game.score} điểm · ${game.successes} động tác đúng\n${practice ? 'Lượt tập không lưu kỷ lục.' : 'Chơi lại để chinh phục kỷ lục mới.'}`);
  button('exit').hidden = game.phase === 'countdown';
}

function drawTracking() {
  const { width, height } = tracking.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio, 2);
  if (tracking.width !== Math.round(width * ratio) || tracking.height !== Math.round(height * ratio)) { tracking.width = Math.round(width * ratio); tracking.height = Math.round(height * ratio); }
  context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, width, height);
  if (practice || !video.videoWidth) return;
  const scale = Math.min(width / video.videoWidth, height / video.videoHeight);
  const videoWidth = video.videoWidth * scale, videoHeight = video.videoHeight * scale;
  for (const [sample, color] of [[frame.hand, '#8cf5d2'], [frame.face, '#ffb08b']] as const) {
    if (!sample.present || !sample.box) continue;
    const box = sample.box;
    context.strokeStyle = color; context.lineWidth = 2;
    context.strokeRect((width - videoWidth) / 2 + box.x * videoWidth, (height - videoHeight) / 2 + box.y * videoHeight, box.width * videoWidth, box.height * videoHeight);
  }
}

let previous = performance.now();
function tick(now: number) {
  const dt = (now - previous) / 1000; previous = now;
  if (!practice && (game.phase === 'running' || game.phase === 'countdown') && now - lastSeen > 900 && !frame.hand.present && !frame.face.present) pause('Mất dấu tay và mặt. Quay lại khung hình rồi bấm Tiếp tục.');
  game.update(dt, observed());
  if (game.phase === 'over' && !game.practice && game.score > best) {
    best = game.score;
    try { localStorage.setItem('gesture-quest-best', String(best)); } catch { /* Gameplay works without storage. */ }
  }
  render(); drawTracking(); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
