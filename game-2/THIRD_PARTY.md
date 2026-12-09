# Third-party assets

- **MediaPipe Tasks Vision 0.10.32** — Google, Apache-2.0. JavaScript dependency pinned in `package-lock.json`; WebAssembly runtime copied from that exact npm package to `public/wasm/`. On upgrading the dependency, copy all four files from `node_modules/@mediapipe/tasks-vision/wasm/` again and test AI startup. [Source and license](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE).
- **Face Landmarker (float16, version 1)** — Google MediaPipe pretrained model, stored in `public/models/face_landmarker.task`. [Download source](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task), [official documentation/model card links](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker#models).
- **Gesture Recognizer (float16, version 1)** — Google MediaPipe pretrained hand gesture model, stored in `public/models/gesture_recognizer.task`. [Download source](https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task), [official documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer).
- **Be Vietnam Pro** and **Chakra Petch** — self-hosted font files from Google Fonts. SIL Open Font License notices included in `public/fonts/OFL-*.txt`.

Gesture icons are authored as inline SVG; tracking boxes use Canvas 2D. No external graphics or remote analytics are loaded during gameplay.
