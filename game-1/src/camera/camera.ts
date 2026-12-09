import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { headPose } from './steering';
import type { HeadPose } from './steering';

export class MotionCamera {
  private stream: MediaStream | null = null;
  private detector: FaceLandmarker | null = null;
  private frame = 0;
  private generation = 0;

  constructor(
    private video: HTMLVideoElement,
    private onPosition: (position: HeadPose | null) => void,
    private onError: (error: unknown) => void,
  ) {}

  async start() {
    this.stop();
    const generation = this.generation;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera cần HTTPS hoặc localhost. Bạn vẫn có thể chơi bằng bàn phím.');
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
    } catch (error) {
      if (generation !== this.generation) return false;
      throw error;
    }
    if (generation !== this.generation) { stream.getTracks().forEach(track => track.stop()); return false; }
    this.stream = stream;
    this.video.srcObject = stream;
    stream.getVideoTracks()[0].onended = () => this.onError(new Error('Camera đã ngắt kết nối. Hãy kết nối lại hoặc dùng bàn phím.'));
    try {
      await this.video.play();
      const { FilesetResolver, FaceLandmarker } = await import('@mediapipe/tasks-vision');
      if (generation !== this.generation) return false;
      const vision = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}wasm`);
      if (generation !== this.generation) return false;
      const options = {
        baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}models/face_landmarker.task` },
        runningMode: 'VIDEO' as const,
        numFaces: 1,
        minFaceDetectionConfidence: 0.65,
        minFacePresenceConfidence: 0.65,
        minTrackingConfidence: 0.6,
        outputFacialTransformationMatrixes: true,
      };
      let detector: FaceLandmarker;
      try {
        detector = await FaceLandmarker.createFromOptions(vision, {
          ...options, baseOptions: { ...options.baseOptions, delegate: 'GPU' },
        });
      } catch {
        if (generation !== this.generation) return false;
        detector = await FaceLandmarker.createFromOptions(vision, options);
      }
      if (generation !== this.generation) { detector.close(); return false; }
      this.detector = detector;
      let lastRun = 0;
      let lastVideoTime = -1;
      let lastFrameAt = performance.now();
      const loop = (now: number) => {
        if (generation !== this.generation) return;
        try {
          if (now - lastRun >= 65 && this.video.readyState >= 2 && this.video.currentTime !== lastVideoTime) {
            lastRun = now;
            lastVideoTime = this.video.currentTime;
            lastFrameAt = now;
            const result = detector.detectForVideo(this.video, now);
            this.onPosition(result.faceLandmarks.length ? headPose(result.facialTransformationMatrixes[0]) : null);
          } else if (now - lastFrameAt > 800) this.onPosition(null);
        } catch (error) {
          this.onError(error);
          return;
        }
        this.frame = requestAnimationFrame(loop);
      };
      this.frame = requestAnimationFrame(loop);
      return true;
    } catch (error) {
      if (generation !== this.generation) return false;
      this.stop();
      throw error;
    }
  }

  stop() {
    this.generation++;
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    this.stream = null;
    this.video.pause();
    this.video.srcObject = null;
    this.detector?.close();
    this.detector = null;
  }
}
