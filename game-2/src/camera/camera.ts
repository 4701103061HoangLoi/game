import type { FaceLandmarker, GestureRecognizer } from '@mediapipe/tasks-vision';
import { boundingBox, emptyFrame, readExpression, readHand } from './interpret';
import type { CameraFrame } from './interpret';

export class GestureCamera {
  private stream: MediaStream | null = null;
  private face: FaceLandmarker | null = null;
  private hand: GestureRecognizer | null = null;
  private frameId = 0;
  private generation = 0;

  constructor(private video: HTMLVideoElement, private onFrame: (frame: CameraFrame) => void, private onError: (error: unknown) => void) {}

  async start(): Promise<boolean> {
    this.stop();
    const generation = this.generation;
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('Camera cần HTTPS hoặc localhost. Bạn có thể tập bằng bàn phím.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
      if (generation !== this.generation) { stream.getTracks().forEach(track => track.stop()); return false; }
      this.stream = stream;
      stream.getVideoTracks()[0].onended = () => this.onError(new Error('Camera đã ngắt kết nối. Kết nối lại rồi bật camera để tiếp tục.'));
      this.video.srcObject = stream;
      await this.video.play();
      const { FilesetResolver, FaceLandmarker, GestureRecognizer } = await import('@mediapipe/tasks-vision');
      if (generation !== this.generation) return false;
      const vision = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}wasm`);
      if (generation !== this.generation) return false;
      const faceOptions = {
        baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}models/face_landmarker.task` },
        runningMode: 'VIDEO' as const, numFaces: 1, minFaceDetectionConfidence: 0.65, minFacePresenceConfidence: 0.65,
        minTrackingConfidence: 0.6, outputFaceBlendshapes: true,
      };
      let face: FaceLandmarker;
      try { face = await FaceLandmarker.createFromOptions(vision, { ...faceOptions, baseOptions: { ...faceOptions.baseOptions, delegate: 'GPU' } }); }
      catch {
        if (generation !== this.generation) return false;
        face = await FaceLandmarker.createFromOptions(vision, faceOptions);
      }
      if (generation !== this.generation) { face.close(); return false; }
      this.face = face;
      const handOptions = {
        baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}models/gesture_recognizer.task` },
        runningMode: 'VIDEO' as const, numHands: 1, minHandDetectionConfidence: 0.65, minHandPresenceConfidence: 0.65, minTrackingConfidence: 0.6,
      };
      let hand: GestureRecognizer;
      try { hand = await GestureRecognizer.createFromOptions(vision, { ...handOptions, baseOptions: { ...handOptions.baseOptions, delegate: 'GPU' } }); }
      catch {
        if (generation !== this.generation) return false;
        hand = await GestureRecognizer.createFromOptions(vision, handOptions);
      }
      if (generation !== this.generation) { hand.close(); return false; }
      this.hand = hand;
      let latest = emptyFrame();
      let lastVideoTime = -1, lastRun = 0, lastFrameAt = performance.now(), detectHand = true;
      const loop = (now: number) => {
        if (generation !== this.generation) return;
        try {
          if (this.video.readyState >= 2 && now - lastRun >= 65 && this.video.currentTime !== lastVideoTime) {
            lastRun = now; lastVideoTime = this.video.currentTime; lastFrameAt = now;
            // Alternate models so one video frame never blocks on both inferences.
            if (detectHand) {
              const result = hand.recognizeForVideo(this.video, now);
              const points = result.landmarks[0] ?? [];
              latest.hand = { present: points.length > 0, ...readHand(result.gestures[0] ?? []), at: now, box: boundingBox(points) };
            } else {
              const result = face.detectForVideo(this.video, now);
              const points = result.faceLandmarks[0] ?? [];
              const expression = readExpression(result.faceBlendshapes[0]?.categories ?? []);
              latest.face = { ...emptyFrame().face, ...expression, present: points.length > 0 && expression !== null, at: now, box: boundingBox(points) };
            }
            detectHand = !detectHand;
          }
          if (now - lastFrameAt > 350) latest = emptyFrame();
          if (latest.hand.present && now - latest.hand.at > 400) latest.hand = emptyFrame().hand;
          if (latest.face.present && now - latest.face.at > 400) latest.face = emptyFrame().face;
          this.onFrame({ hand: { ...latest.hand }, face: { ...latest.face } });
        } catch (error) { this.onError(error); return; }
        this.frameId = requestAnimationFrame(loop);
      };
      this.frameId = requestAnimationFrame(loop);
      return true;
    } catch (error) {
      if (generation !== this.generation) return false;
      this.stop();
      throw error;
    }
  }

  stop() {
    this.generation++;
    cancelAnimationFrame(this.frameId);
    this.stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    this.stream = null;
    this.video.pause(); this.video.srcObject = null;
    this.face?.close(); this.face = null;
    this.hand?.close(); this.hand = null;
  }
}
