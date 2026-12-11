export type HandGesture = 'palm' | 'fist' | 'thumb' | 'victory' | 'point' | 'thumbDown' | 'love';
export type FaceGesture = 'smile' | 'mouth' | 'wink' | 'brows' | 'pucker' | 'surprise' | 'frown' | 'press';
export type Gesture = HandGesture | FaceGesture;
export interface ObservedGestures { hand: HandGesture | null; face: FaceGesture | null }
export interface Challenge { id: Gesture; kind: 'hand' | 'face'; name: string; instruction: string; key: string }

export const challenges: Challenge[] = [
  { id: 'palm', kind: 'hand', name: 'Mở bàn tay', instruction: 'Hướng lòng bàn tay về camera, duỗi các ngón tay.', key: '1' },
  { id: 'fist', kind: 'hand', name: 'Nắm bàn tay', instruction: 'Khép các ngón thành nắm tay, giữ tay trong khung hình.', key: '2' },
  { id: 'thumb', kind: 'hand', name: 'Giơ ngón cái', instruction: 'Giơ ngón cái lên, khép các ngón còn lại.', key: '3' },
  { id: 'smile', kind: 'face', name: 'Cười lên nào', instruction: 'Nhìn vào camera và cười bằng cả hai khóe miệng.', key: '4' },
  { id: 'mouth', kind: 'face', name: 'Há miệng', instruction: 'Nhìn vào camera, mở miệng vừa phải và giữ.', key: '5' },
  { id: 'victory', kind: 'hand', name: 'Giơ chữ V', instruction: 'Giơ ngón trỏ và ngón giữa thành chữ V, khép các ngón còn lại.', key: '6' },
  { id: 'point', kind: 'hand', name: 'Chỉ tay lên', instruction: 'Chỉ ngón trỏ thẳng lên, khép các ngón còn lại.', key: '7' },
  { id: 'thumbDown', kind: 'hand', name: 'Ngón cái xuống', instruction: 'Hướng ngón cái xuống, khép các ngón còn lại.', key: '8' },
  { id: 'love', kind: 'hand', name: 'Dấu I love you', instruction: 'Giơ ngón cái, ngón trỏ và ngón út; khép ngón giữa và ngón áp út.', key: '9' },
  { id: 'wink', kind: 'face', name: 'Nhắm một mắt', instruction: 'Nhắm một mắt bất kỳ và giữ, mắt còn lại mở nhìn camera.', key: '0' },
  { id: 'brows', kind: 'face', name: 'Nhướng mày', instruction: 'Nhướng lông mày lên, giữ mắt mở và miệng thả lỏng.', key: 'q' },
  { id: 'pucker', kind: 'face', name: 'Chu môi', instruction: 'Chu môi ra phía trước, khép miệng và giữ nhẹ nhàng.', key: 'w' },
  { id: 'surprise', kind: 'face', name: 'Ngạc nhiên', instruction: 'Nhướng mày và há miệng cùng lúc, giữ nhẹ nhàng như đang ngạc nhiên.', key: 'e' },
  { id: 'frown', kind: 'face', name: 'Cau mày', instruction: 'Kéo hai lông mày xuống và gần nhau, khép miệng và giữ nhẹ nhàng.', key: 'r' },
  { id: 'press', kind: 'face', name: 'Mím môi', instruction: 'Ép nhẹ hai môi vào nhau, không chu môi hay cười và giữ.', key: 't' },
];
export const holdDuration = 0.6;

export class GestureGame {
  phase: 'ready' | 'countdown' | 'running' | 'paused' | 'over' = 'ready';
  target = challenges[0];
  remaining = 60;
  taskRemaining = 8;
  countdown = 3;
  score = 0;
  successes = 0;
  misses = 0;
  held = 0;
  waitingForRelease = false;
  feedback: 'none' | 'correct' | 'miss' = 'none';
  practice = false;
  private released = 0;
  private beforePause: 'countdown' | 'running' = 'running';

  constructor(private random: () => number = Math.random) {}

  get progress() { return this.waitingForRelease ? 1 : Math.min(1, this.held / holdDuration); }

  start(practice: boolean) {
    this.phase = 'countdown';
    this.practice = practice;
    this.remaining = 60;
    this.taskRemaining = 8;
    this.countdown = 3;
    this.score = 0;
    this.successes = 0;
    this.misses = 0;
    this.held = 0;
    this.released = 0;
    this.waitingForRelease = false;
    this.feedback = 'none';
    this.choose('hand');
  }

  pause() {
    if (this.phase !== 'running' && this.phase !== 'countdown') return;
    this.beforePause = this.phase;
    this.phase = 'paused';
    this.held = 0;
    this.released = 0;
  }

  resume() {
    if (this.phase === 'paused') this.phase = this.beforePause;
  }

  update(seconds: number, observed: ObservedGestures) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    const dt = Math.min(seconds, 0.25);
    if (this.phase === 'countdown') {
      this.countdown = Math.max(0, this.countdown - dt);
      if (this.countdown < 0.0001) this.phase = 'running';
      return;
    }
    if (this.phase !== 'running') return;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining < 0.0001) { this.remaining = 0; this.phase = 'over'; this.held = 0; return; }
    const matches = observed[this.target.kind] === this.target.id;
    if (this.waitingForRelease) {
      this.released = matches ? 0 : this.released + dt;
      if (this.released >= 0.25) {
        this.waitingForRelease = false;
        this.released = 0;
        this.feedback = 'none';
        this.choose(this.target.kind === 'hand' ? 'face' : 'hand');
      }
      return;
    }
    this.taskRemaining = Math.max(0, this.taskRemaining - dt);
    if (this.taskRemaining < 0.0001) {
      this.misses++;
      this.held = 0;
      this.feedback = 'miss';
      this.choose(this.target.kind === 'hand' ? 'face' : 'hand');
      return;
    }
    this.held = matches ? this.held + dt : 0;
    if (matches) this.feedback = 'none';
    if (this.held + 0.00001 >= holdDuration) {
      this.score += 10;
      this.successes++;
      this.held = 0;
      this.waitingForRelease = true;
      this.feedback = 'correct';
    }
  }

  private choose(kind: 'hand' | 'face') {
    const pool = challenges.filter(challenge => challenge.kind === kind);
    this.target = pool[Math.floor(this.random() * pool.length)];
    this.taskRemaining = 8;
  }
}
