// Lightweight in-browser face *detector* (face-api tiny detector, model loaded once from CDN).
// It is only a UX guide ("is a face inside the oval?") so people don't submit empty frames.
// The actual identity check happens on the server (AWS Rekognition), same as the mobile app.
const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model";
let api = null;
let loading = null;

export async function loadFaceEngine() {
  if (api) return api;
  if (!loading) {
    loading = (async () => {
      const faceapi = await import("@vladmandic/face-api");
      try {
        await faceapi.tf.setBackend("webgl");
        await faceapi.tf.ready();
      } catch {
        /* falls back to the default backend */
      }
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      api = faceapi;
      return api;
    })().catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

// → { box, score } or null
export async function detectFace(input) {
  const faceapi = await loadFaceEngine();
  const result = await faceapi.detectSingleFace(input, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }));
  return result ? { box: result.box, score: result.score } : null;
}
