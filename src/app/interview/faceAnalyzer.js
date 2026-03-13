/**
 * faceAnalyzer.js — Real-time face analysis with dual-engine support
 *
 * Primary:  Google MediaPipe FaceMesh (v0.4.1657299874) — 468 landmarks + iris
 *           Loaded from jsDelivr CDN. Provides gaze direction, head pose, etc.
 *
 * Fallback: TensorFlow.js + BlazeFace — bounding-box only detection
 *           Used if MediaPipe WASM fails (firewall, CDN issue).
 *
 * Both engines run entirely in-browser (WebGL/WASM). No API key needed.
 * Models are cached by the browser after first load.
 */

// ─── Module state ─────────────────────────────────────────────────────────────
let engine = 'none';   // 'mediapipe' | 'blazeface' | 'none'
let faceMeshInst = null;     // MediaPipe FaceMesh instance
let blazefaceModel = null;     // TF BlazeFace model
let modelsLoaded = false;
let loadFailed = false;
let loading = false;
let busy = false;
let noFaceFrames = 0;
const GRACE_FRAMES = 5;

// MediaPipe result buffer (callback-based API)
let _mpResults = null;

// ─── CDN versions ─────────────────────────────────────────────────────────────
const MP_VERSION = '0.4.1657299874';
const MP_CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@${MP_VERSION}`;
const MP_CDN2 = `https://unpkg.com/@mediapipe/face_mesh@${MP_VERSION}`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** EMA with separate rise/fall alphas to prevent sudden metric collapse */
function ema(cur, prev, aRise = 0.32, aFall = 0.20) {
    if (prev == null || isNaN(prev)) return Math.round(clamp(cur, 0, 100));
    const a = cur > prev ? aRise : aFall;
    return Math.round(clamp(a * cur + (1 - a) * prev, 0, 100));
}

/** Dynamically inject a <script> tag */
function loadScript(url, timeout = 15000) {
    return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${url}"]`)) { resolve(); return; }
        const s = document.createElement('script');
        s.src = url;
        s.crossOrigin = 'anonymous';
        const timer = setTimeout(() => reject(new Error(`Timeout: ${url}`)), timeout);
        s.onload = () => { clearTimeout(timer); resolve(); };
        s.onerror = () => { clearTimeout(timer); reject(new Error(`Load failed: ${url}`)); };
        document.head.appendChild(s);
    });
}

/** Grab video frame into a canvas element for model input */
function grabFrame(videoEl, canvas) {
    const w = videoEl.videoWidth || 640;
    const h = videoEl.videoHeight || 480;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    canvas.getContext('2d').drawImage(videoEl, 0, 0, w, h);
    return canvas;
}

// ─── MediaPipe landmark constants (478 pts: 468 face + 5 L-iris + 5 R-iris) ──
const LM = {
    LEFT_IRIS: 473,  // left iris center (refineLandmarks required)
    RIGHT_IRIS: 468,  // right iris center
    LEFT_EYE_OUT: 33,
    LEFT_EYE_IN: 133,
    LEFT_EYE_TOP: 159,
    LEFT_EYE_BOT: 145,
    RIGHT_EYE_OUT: 362,
    RIGHT_EYE_IN: 263,
    RIGHT_EYE_TOP: 386,
    RIGHT_EYE_BOT: 374,
    NOSE_TIP: 4,
    FOREHEAD: 10,
    CHIN: 152,
    LEFT_CHEEK: 234,
    RIGHT_CHEEK: 454,
};

// ─── Init: try MediaPipe first, then BlazeFace fallback ──────────────────────
export async function initFaceDetector() {
    if (modelsLoaded) return true;
    if (loadFailed) return false;
    if (loading) {
        return new Promise(resolve => {
            const poll = setInterval(() => {
                if (modelsLoaded || loadFailed) { clearInterval(poll); resolve(modelsLoaded); }
            }, 400);
        });
    }

    loading = true;

    // ── Try MediaPipe FaceMesh ───────────────────────────────────────────────
    const mpLoaded = await tryLoadMediaPipe();
    if (mpLoaded) {
        engine = 'mediapipe';
        modelsLoaded = true;
        loading = false;
        console.log('[FaceAnalyzer] ✅ MediaPipe FaceMesh ready (468 landmarks + iris tracking)');
        return true;
    }

    // ── Fallback: TensorFlow.js BlazeFace ───────────────────────────────────
    console.warn('[FaceAnalyzer] MediaPipe unavailable, trying TF.js BlazeFace fallback…');
    const bfLoaded = await tryLoadBlazeFace();
    if (bfLoaded) {
        engine = 'blazeface';
        modelsLoaded = true;
        loading = false;
        console.log('[FaceAnalyzer] ✅ BlazeFace fallback ready (bounding-box detection)');
        return true;
    }

    console.error('[FaceAnalyzer] ❌ Both engines failed to load');
    loadFailed = true;
    loading = false;
    return false;
}

async function tryLoadMediaPipe() {
    for (const base of [MP_CDN, MP_CDN2]) {
        try {
            console.log(`[FaceAnalyzer] Trying MediaPipe from: ${base}`);
            await loadScript(`${base}/face_mesh.js`, 20000);

            if (typeof window.FaceMesh === 'undefined') {
                throw new Error('FaceMesh not found on window after script load');
            }

            const fm = new window.FaceMesh({ locateFile: f => `${base}/${f}` });
            fm.setOptions({
                maxNumFaces: 1,
                refineLandmarks: true,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5,
            });
            fm.onResults(r => { _mpResults = r; });

            // Warm-up: send blank canvas to trigger WASM init
            const warm = document.createElement('canvas');
            warm.width = 128; warm.height = 128;
            warm.getContext('2d').fillRect(0, 0, 128, 128);
            await Promise.race([
                fm.send({ image: warm }),
                new Promise((_, rej) => setTimeout(() => rej(new Error('Warm-up timeout')), 15000)),
            ]);

            faceMeshInst = fm;
            console.log(`[FaceAnalyzer] MediaPipe loaded OK from ${base}`);
            return true;
        } catch (err) {
            console.warn(`[FaceAnalyzer] MediaPipe CDN failed (${base}): ${err.message}`);
        }
    }
    return false;
}

async function tryLoadBlazeFace() {
    try {
        // Load TF.js core + WebGL backend + BlazeFace
        const tfBase = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js';
        const bfBase = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/blazeface@0.0.7/dist/blazeface.min.js';
        await loadScript(tfBase, 25000);
        await loadScript(bfBase, 20000);
        if (!window.blazeface) throw new Error('blazeface not on window');
        blazefaceModel = await window.blazeface.load();
        return true;
    } catch (err) {
        console.warn('[FaceAnalyzer] BlazeFace failed:', err.message);
        return false;
    }
}

// ─── Offscreen canvas (reused across frames) ──────────────────────────────────
const _offscreen = typeof document !== 'undefined' ? document.createElement('canvas') : null;

// ─── Per-frame analysis ───────────────────────────────────────────────────────
export async function analyzeFrame(videoEl, canvasEl, prev = {}) {
    if (!videoEl || videoEl.readyState < 2) return prev.eyeContact != null ? prev : empty();
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (!vw || !vh || vw < 4 || vh < 4) return prev.eyeContact != null ? prev : empty();
    if (!modelsLoaded) return prev.eyeContact != null ? prev : empty();
    if (busy) return prev.eyeContact != null ? prev : empty();

    busy = true;
    try {
        if (engine === 'mediapipe') {
            return await analyzeMediaPipe(videoEl, vw, vh, prev);
        } else if (engine === 'blazeface') {
            return await analyzeBlazeFace(videoEl, vw, vh, prev);
        }
        return prev.eyeContact != null ? prev : empty();
    } catch (err) {
        console.warn('[FaceAnalyzer] frame error:', err.message);
        return softDecay(prev);
    } finally {
        busy = false;
    }
}

// ─── MediaPipe analysis ───────────────────────────────────────────────────────
async function analyzeMediaPipe(videoEl, vw, vh, prev) {
    const frame = grabFrame(videoEl, _offscreen || document.createElement('canvas'));
    _mpResults = null;
    await faceMeshInst.send({ image: frame });
    const results = _mpResults;

    if (!results?.multiFaceLandmarks?.length) {
        noFaceFrames++;
        return noFaceFrames <= GRACE_FRAMES ? softDecay(prev) : noFace(prev);
    }
    noFaceFrames = 0;
    return computeMediaPipeMetrics(results.multiFaceLandmarks[0], vw, vh, prev);
}

function computeMediaPipeMetrics(lms, vw, vh, prev) {
    const px = i => ({ x: lms[i].x * vw, y: lms[i].y * vh, z: lms[i].z });

    const lEyeOut = px(LM.LEFT_EYE_OUT), lEyeIn = px(LM.LEFT_EYE_IN);
    const rEyeOut = px(LM.RIGHT_EYE_OUT), rEyeIn = px(LM.RIGHT_EYE_IN);
    const lEyeTop = px(LM.LEFT_EYE_TOP), lEyeBot = px(LM.LEFT_EYE_BOT);
    const rEyeTop = px(LM.RIGHT_EYE_TOP), rEyeBot = px(LM.RIGHT_EYE_BOT);
    const lIris = px(LM.LEFT_IRIS), rIris = px(LM.RIGHT_IRIS);
    const chin = px(LM.CHIN), fore = px(LM.FOREHEAD);
    const lCheek = px(LM.LEFT_CHEEK), rCheek = px(LM.RIGHT_CHEEK);

    const lEyeCX = (lEyeOut.x + lEyeIn.x) / 2;
    const lEyeCY = (lEyeTop.y + lEyeBot.y) / 2;
    const rEyeCX = (rEyeOut.x + rEyeIn.x) / 2;
    const rEyeCY = (rEyeTop.y + rEyeBot.y) / 2;
    const eyeMidX = (lEyeCX + rEyeCX) / 2;
    const eyeMidY = (lEyeCY + rEyeCY) / 2;

    const lEyeW = Math.abs(lEyeOut.x - lEyeIn.x);
    const rEyeW = Math.abs(rEyeOut.x - rEyeIn.x);
    const lEyeH = Math.abs(lEyeTop.y - lEyeBot.y);
    const rEyeH = Math.abs(rEyeTop.y - rEyeBot.y);

    // EYE CONTACT — iris gaze deviation
    const lHDev = lEyeW > 2 ? Math.abs(lIris.x - lEyeCX) / (lEyeW / 2) : 0;
    const rHDev = rEyeW > 2 ? Math.abs(rIris.x - rEyeCX) / (rEyeW / 2) : 0;
    const lVDev = lEyeH > 1 ? Math.abs(lIris.y - lEyeCY) / (lEyeH / 2) : 0;
    const rVDev = rEyeH > 1 ? Math.abs(rIris.y - rEyeCY) / (rEyeH / 2) : 0;
    const horizDev = (lHDev + rHDev) / 2;
    const vertDev = (lVDev + rVDev) / 2;

    const gazeScore = clamp(1 - (horizDev * 1.3 + vertDev * 0.7), 0, 1);
    const centerScore = clamp(1 - Math.abs(eyeMidX - vw / 2) / (vw / 2) * 1.1, 0, 1);

    const eyeDx = rEyeCX - lEyeCX;
    const eyeDy = rEyeCY - lEyeCY;
    const tiltDeg = Math.abs(Math.atan2(eyeDy, eyeDx) * (180 / Math.PI));
    const tiltScore = clamp(1 - tiltDeg / 28, 0, 1);

    const eyeRat = eyeMidY / vh;
    const eyePosScore = eyeRat < 0.10 ? 0.5 : eyeRat < 0.65 ? 1.0 : eyeRat < 0.80 ? 0.6 : 0.3;

    const rawEye = clamp(
        (gazeScore * 0.46 + centerScore * 0.22 + tiltScore * 0.17 + eyePosScore * 0.15) * 100,
        0, 100
    );

    // CONFIDENCE
    const faceW = Math.abs(rCheek.x - lCheek.x) / vw;
    let sizeScore;
    if (faceW < 0.08) sizeScore = faceW / 0.08 * 30;
    else if (faceW < 0.65) sizeScore = 30 + ((faceW - 0.08) / 0.57) * 63;
    else sizeScore = Math.max(20, 93 - (faceW - 0.65) * 100);

    const avgEyeOpenRatio = ((lEyeH / lEyeW) + (rEyeH / rEyeW)) / 2;
    const eyeOpenScore = clamp(avgEyeOpenRatio * 350, 0, 100);
    const zDiff = Math.abs(lms[LM.LEFT_EYE_OUT].z - lms[LM.RIGHT_EYE_OUT].z);
    const symScore = clamp(1 - zDiff * 12, 0, 1) * 100;
    const rawConf = clamp(sizeScore * 0.50 + eyeOpenScore * 0.25 + symScore * 0.25, 8, 97);

    // POSTURE
    const faceCX = (lCheek.x + rCheek.x) / 2;
    const faceCY = (chin.y + fore.y) / 2;
    const horzOff = Math.abs(faceCX - vw / 2) / (vw / 2);
    let posture;
    if (faceW > 0.78) posture = 'Too Close 📏';
    else if (faceW < 0.07) posture = 'Too Far 🔭';
    else if (faceCY > vh * 0.80) posture = 'Sit Up ⬆️';
    else if (faceCY < vh * 0.10) posture = 'Lower Camera ⬇️';
    else if (horzOff > 0.48) posture = 'Center Camera ↔️';
    else if (tiltDeg > 18) posture = 'Straighten Head 📐';
    else if (horizDev > 0.55) posture = 'Look at Camera 👁️';
    else posture = 'Good ✓';

    const eyeContact = ema(rawEye, prev.eyeContact, 0.32, 0.22);
    const confidence = ema(rawConf, prev.confidence, 0.32, 0.22);
    const history = [...(prev.history || []).slice(-30), eyeContact];
    return { eyeContact, faceDetected: true, confidence, posture, headTilt: Math.round(tiltDeg), gazeDeviation: Math.round(horizDev * 100), history, engine: 'mediapipe' };
}

// ─── BlazeFace fallback analysis ──────────────────────────────────────────────
async function analyzeBlazeFace(videoEl, vw, vh, prev) {
    const predictions = await blazefaceModel.estimateFaces(videoEl, false);
    if (!predictions || predictions.length === 0) {
        noFaceFrames++;
        return noFaceFrames <= GRACE_FRAMES ? softDecay(prev) : noFace(prev);
    }
    noFaceFrames = 0;
    return computeBlazeFaceMetrics(predictions[0], vw, vh, prev);
}

function computeBlazeFaceMetrics(pred, vw, vh, prev) {
    // BlazeFace: topLeft, bottomRight, landmarks (6 pts: right eye, left eye, nose, mouth, right ear, left ear)
    const [x1, y1] = pred.topLeft;
    const [x2, y2] = pred.bottomRight;
    const bw = x2 - x1, bh = y2 - y1;
    const cx = x1 + bw / 2, cy = y1 + bh / 2;

    const lms = pred.landmarks;  // [[x,y,z], ...]
    const rEye = lms[0], lEye = lms[1];
    const nose = lms[2];

    // Horizontal centering
    const centerDev = Math.abs(cx - vw / 2) / (vw / 2);
    const centerScore = clamp(1 - centerDev * 1.1, 0, 1);

    // Eye tilt
    const dx = (lEye[0] - rEye[0]), dy = (lEye[1] - rEye[1]);
    const tiltDeg = Math.abs(Math.atan2(dy, dx) * (180 / Math.PI));
    const tiltScore = clamp(1 - tiltDeg / 25, 0, 1);

    // Eye vertical position
    const eyeMidY = (rEye[1] + lEye[1]) / 2;
    const eyeRat = eyeMidY / vh;
    const eyePosScore = eyeRat < 0.10 ? 0.5 : eyeRat < 0.65 ? 1.0 : 0.5;

    // BlazeFace doesn't have iris — use geometric heuristics only
    const rawEye = clamp(
        (centerScore * 0.45 + tiltScore * 0.30 + eyePosScore * 0.25) * 100,
        0, 100
    );

    // Confidence from face size
    const faceW = bw / vw;
    let sizeScore;
    if (faceW < 0.08) sizeScore = faceW / 0.08 * 35;
    else if (faceW < 0.65) sizeScore = 35 + ((faceW - 0.08) / 0.57) * 55;
    else sizeScore = Math.max(20, 90 - (faceW - 0.65) * 120);
    const rawConf = clamp(sizeScore * 0.75 + (pred.probability?.[0] || 0.8) * 25, 8, 95);

    // Posture
    let posture;
    if (faceW > 0.75) posture = 'Too Close 📏';
    else if (faceW < 0.07) posture = 'Too Far 🔭';
    else if (cy > vh * 0.75) posture = 'Sit Up ⬆️';
    else if (centerDev > 0.45) posture = 'Center Camera ↔️';
    else if (tiltDeg > 18) posture = 'Straighten Head 📐';
    else posture = 'Good ✓';

    const eyeContact = ema(rawEye, prev.eyeContact, 0.30, 0.20);
    const confidence = ema(rawConf, prev.confidence, 0.30, 0.20);
    const history = [...(prev.history || []).slice(-30), eyeContact];
    return { eyeContact, faceDetected: true, confidence, posture, headTilt: Math.round(tiltDeg), gazeDeviation: 0, history, engine: 'blazeface' };
}

// ─── Grace / no-face helpers ──────────────────────────────────────────────────
function softDecay(prev) {
    const eye = prev.eyeContact != null ? ema(Math.max(0, prev.eyeContact - 4), prev.eyeContact, 0.10, 0.10) : 0;
    const conf = prev.confidence != null ? ema(Math.max(0, prev.confidence - 4), prev.confidence, 0.10, 0.10) : 0;
    return { ...prev, eyeContact: eye, confidence: conf, faceDetected: false, posture: prev.posture || 'Adjusting…', history: [...(prev.history || []).slice(-30), eye] };
}

function noFace(prev) {
    const eye = ema(0, prev.eyeContact, 0.13, 0.13);
    const conf = ema(0, prev.confidence, 0.13, 0.13);
    return { eyeContact: eye, faceDetected: false, confidence: conf, posture: 'Face Not Visible ⚠️', history: [...(prev.history || []).slice(-30), eye] };
}

function empty() {
    return { eyeContact: 0, faceDetected: false, confidence: 0, posture: 'Calibrating…', history: [] };
}

export function disposeFaceDetector() {
    busy = false;
    noFaceFrames = 0;
}

/** Returns which detection engine is active */
export function getDetectorEngine() {
    return engine;
}
