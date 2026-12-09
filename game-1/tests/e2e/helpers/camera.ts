import type { Page } from '@playwright/test';

export async function installHeadCamera(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0;
    const state = window as unknown as { headPitch: number | null; headYaw: number; headRoll: number };
    state.headPitch = 0; state.headYaw = 0; state.headRoll = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const context = canvas.getContext('2d')!;
      const stream = canvas.captureStream(15);
      const timer = setInterval(() => {
        context.fillRect(0, 0, 640, 480);
        if (stream.getTracks().every(track => track.readyState === 'ended')) clearInterval(timer);
      }, 65);
      return stream;
    };
  });
  await page.route(/\/node_modules\/\.vite\/deps\/@mediapipe_tasks-vision\.js(?:\?.*)?$/, route => route.fulfill({
    contentType: 'text/javascript',
    body: `export const FilesetResolver = { forVisionTasks: async () => ({}) };
      export const FaceLandmarker = { createFromOptions: async () => ({
        close() {},
        detectForVideo() {
          if (window.headPitch === null) return { faceLandmarks: [], facialTransformationMatrixes: [] };
          const pitch = window.headPitch * Math.PI / 180;
          const roll = window.headRoll * Math.PI / 180;
          const yaw = -window.headYaw * Math.PI / 180;
          const cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
          const cy = Math.cos(yaw), sy = Math.sin(yaw);
          return { faceLandmarks: [[{ x: 0.5, y: 0.5, z: 0 }]], facialTransformationMatrixes: [{ rows: 4, columns: 4, data: [
            cz*cy, sz*cy, -sy, 0,
            cz*sy*sx-sz*cx, sz*sy*sx+cz*cx, cy*sx, 0,
            cz*sy*cx+sz*sx, sz*sy*cx-cz*sx, cy*cx, 0, 0, 0, -50, 1
          ] }] };
        }
      }) };`,
  }));
}
