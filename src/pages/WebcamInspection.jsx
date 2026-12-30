// ============================================================
// WebcamInspection.jsx — Live detection with canvas overlay
// • Continuous frame analysis while camera is ACTIVE
// • Bounding boxes drawn live on canvas overlay
// • "NOT A WELD" detection for non-weld objects
// • Threshold-aware classification from settings store
// • UI/UX design preserved from original
// ============================================================
import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera, X, Zap, AlertCircle, RefreshCw,
  CheckCircle2, FlipHorizontal,
} from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { analyzeWeldImage } from '../api/inspectionApi';
import { Button, Spinner } from '../components/UI';

const S = {
  IDLE:       'idle',
  REQUESTING: 'requesting',
  ACTIVE:     'active',
  CAPTURED:   'captured',
  ANALYZING:  'analyzing',
  DENIED:     'denied',
  ERROR:      'error',
};

// ─── colour constants for live overlay ─────────────────────────
const COL_BAD      = '#EF4444';   // red  – bad weld
const COL_GOOD     = '#22C55E';   // green – good weld
const COL_NOTWELD  = '#F59E0B';   // amber – not a weld
const FRAME_RATE   = 1800;        // ms between live analysis frames

// ─── Helper: draw one bounding box on a canvas 2d context ──────
function drawBox(ctx, box, label, conf, color, scale) {
  const { x, y, width, height } = box;
  const sx = x * scale.x;
  const sy = y * scale.y;
  const sw = width  * scale.x;
  const sh = height * scale.y;

  // fill tint
  ctx.fillStyle = color + '22';
  ctx.fillRect(sx, sy, sw, sh);

  // border
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sx, sy, sw, sh);

  // corner marks
  const cs = Math.min(sw, sh) * 0.18;
  ctx.lineWidth = 3.5;
  [
    [[sx, sy + cs], [sx, sy], [sx + cs, sy]],
    [[sx + sw - cs, sy], [sx + sw, sy], [sx + sw, sy + cs]],
    [[sx, sy + sh - cs], [sx, sy + sh], [sx + cs, sy + sh]],
    [[sx + sw - cs, sy + sh], [sx + sw, sy + sh], [sx + sw, sy + sh - cs]],
  ].forEach(pts => {
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    ctx.lineTo(...pts[1]);
    ctx.lineTo(...pts[2]);
    ctx.stroke();
  });

  // label pill
  const text = `${label}  ${Math.round(conf * 100)}%`;
  ctx.font = 'bold 12px Inter, sans-serif';
  const tw = ctx.measureText(text).width;
  const ph = 20, pad = 8;
  const lx = sx;
  const ly = sy - ph - 2 >= 0 ? sy - ph - 2 : sy + ph + 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(lx, ly - ph + 4, tw + pad * 2, ph, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(text, lx + pad, ly);
}

// ─── Helper: draw full-frame "NOT A WELD" overlay ──────────────
function drawNotAWeld(ctx, cw, ch) {
  ctx.fillStyle = 'rgba(245,158,11,0.15)';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = COL_NOTWELD;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, cw - 8, ch - 8);
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.fillStyle = COL_NOTWELD;
  ctx.textAlign = 'center';
  ctx.fillText('NOT A WELD', cw / 2, 36);
  ctx.textAlign = 'left';
}

// ─── Helper: draw "GOOD WELD" overlay ──────────────────────────
function drawGoodWeld(ctx, cw, ch, conf) {
  ctx.fillStyle = 'rgba(34,197,94,0.08)';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = COL_GOOD;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, cw - 8, ch - 8);
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillStyle = COL_GOOD;
  ctx.textAlign = 'center';
  ctx.fillText(`GOOD WELD  ${Math.round(conf * 100)}%`, cw / 2, 32);
  ctx.textAlign = 'left';
}

export default function WebcamInspection() {
  const navigate = useNavigate();
  const { setAnalyzing, setInspectionResult, setAnalyzeError, settings } = useInspectionStore();

  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);   // hidden capture canvas
  const overlayRef  = useRef(null);   // live overlay canvas (always visible)
  const streamRef   = useRef(null);
  const liveTimerRef = useRef(null);

  const [status,        setStatus]       = useState(S.IDLE);
  const [capturedBlob,  setCapturedBlob] = useState(null);
  const [capturedUrl,   setCapturedUrl]  = useState(null);
  const [errorMsg,      setErrorMsg]     = useState('');
  const [mirrored,      setMirrored]     = useState(false);
  // Live detection state
  const [liveResult,    setLiveResult]   = useState(null);   // latest live analysis
  const [liveAnalyzing, setLiveAnalyzing] = useState(false); // spinner in status bar

  // ── Assign stream to video whenever status becomes ACTIVE ──────
  useEffect(() => {
    if (status === S.ACTIVE && streamRef.current && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = streamRef.current;
      video.play().catch(() => {});
    }
  }, [status]);

  // ── Cleanup on unmount ──────────────────────────────────────────
  const stopStream = useCallback(() => {
    if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = null; }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    // Clear overlay
    const ov = overlayRef.current;
    if (ov) { const ctx = ov.getContext('2d'); ctx.clearRect(0, 0, ov.width, ov.height); }
  }, []);

  useEffect(() => () => stopStream(), [stopStream]);

  // ── Apply user thresholds to a raw API result ──────────────────
  const applyThresholds = useCallback((apiResult) => {
    if (apiResult.status === 'NOT A WELD') return 'NOT A WELD';
    const confPct  = (apiResult.confidence || 0) * 100;
    const qualPct  = apiResult.quality_percentage || 0;
    const errorPct = apiResult.error_percentage   || 0;
    const confOk   = confPct  >= (settings.confidenceThreshold ?? 70);
    const qualOk   = qualPct  >= (settings.qualityThreshold    ?? 80);
    const errorOk  = errorPct <= (settings.defectThreshold     ??  5);
    return (confOk && qualOk && errorOk) ? 'GOOD WELD' : 'BAD WELD';
  }, [settings]);

  // ── Draw live bounding-box overlay onto overlayRef canvas ──────
  const drawOverlay = useCallback((apiResult, effectiveStatus) => {
    const video = videoRef.current;
    const ov    = overlayRef.current;
    if (!video || !ov) return;

    const vw = video.videoWidth  || video.clientWidth;
    const vh = video.videoHeight || video.clientHeight;
    const dw = ov.clientWidth;
    const dh = ov.clientHeight;

    ov.width  = dw;
    ov.height = dh;

    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, dw, dh);

    const scale = { x: dw / (vw || dw), y: dh / (vh || dh) };

    if (effectiveStatus === 'NOT A WELD') {
      drawNotAWeld(ctx, dw, dh);
    } else if (effectiveStatus === 'GOOD WELD') {
      drawGoodWeld(ctx, dw, dh, apiResult.confidence || 0.9);
    } else {
      // BAD WELD – draw each defect box
      const boxes = apiResult.boxes || apiResult.defects || [];
      boxes.forEach((b) => {
        const bx = b.x ?? (b.xyxy ? b.xyxy[0] : 0);
        const by = b.y ?? (b.xyxy ? b.xyxy[1] : 0);
        const bw = b.width  ?? (b.xyxy ? b.xyxy[2] - b.xyxy[0] : 50);
        const bh = b.height ?? (b.xyxy ? b.xyxy[3] - b.xyxy[1] : 50);
        drawBox(ctx, { x: bx, y: by, width: bw, height: bh },
          b.label || b.cls || 'Defect', b.confidence || b.conf || 0.8, COL_BAD, scale);
      });

      // If no individual boxes, draw a full-frame "BAD WELD" indicator
      if (!boxes.length) {
        ctx.fillStyle = 'rgba(239,68,68,0.10)';
        ctx.fillRect(0, 0, dw, dh);
        ctx.strokeStyle = COL_BAD;
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, dw - 8, dh - 8);
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.fillStyle = COL_BAD;
        ctx.textAlign = 'center';
        ctx.fillText(`BAD WELD — ${apiResult.defect_type || 'Defect'}  ${Math.round((apiResult.confidence || 0) * 100)}%`, dw / 2, 32);
        ctx.textAlign = 'left';
      }
    }
  }, []);

  // ── Grab one frame and send it to the backend ──────────────────
  const analyzeFrame = useCallback(async () => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const W = video.videoWidth;
    const H = video.videoHeight;
    if (!W || !H) return;

    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (mirrored) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, W, H);
    if (mirrored) ctx.setTransform(1, 0, 0, 1, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      setLiveAnalyzing(true);
      try {
        const ts   = new Date().toISOString().replace(/[:.]/g, '-');
        const file = new File([blob], `live_${ts}.jpg`, { type: 'image/jpeg' });
        const result = await analyzeWeldImage(file, 'webcam');
        const effective = applyThresholds(result);
        setLiveResult({ ...result, effectiveStatus: effective });
        drawOverlay(result, effective);
      } catch (_) { /* silently skip frame errors */ }
      finally { setLiveAnalyzing(false); }
    }, 'image/jpeg', 0.80);
  }, [mirrored, applyThresholds, drawOverlay]);

  // ── Start live analysis loop when ACTIVE ────────────────────────
  useEffect(() => {
    if (status !== S.ACTIVE) {
      if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = null; }
      return;
    }
    // Initial analysis after video starts
    const startTimer = setTimeout(() => {
      analyzeFrame();
      liveTimerRef.current = setInterval(analyzeFrame, FRAME_RATE);
    }, 1000);
    return () => {
      clearTimeout(startTimer);
      if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = null; }
    };
  }, [status, analyzeFrame]);

  // ── Request camera permission ───────────────────────────────────
  const requestCamera = async () => {
    setStatus(S.REQUESTING);
    setErrorMsg('');
    setLiveResult(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus(S.ERROR);
      setErrorMsg('Camera not supported. Please use Chrome, Edge, or Firefox.');
      return;
    }

    // Parse resolution from settings
    const [rw, rh] = (settings.cameraResolution || '1280x720').split('x').map(Number);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: rw || 1280 }, height: { ideal: rh || 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setStatus(S.ACTIVE);
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStatus(S.DENIED);
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setStatus(S.ERROR);
        setErrorMsg('No camera found. Connect a webcam and try again.');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setStatus(S.ERROR);
        setErrorMsg('Camera is already in use by another application. Close it and retry.');
      } else {
        setStatus(S.ERROR);
        setErrorMsg(`Camera error: ${err?.message || 'Unknown error'}`);
      }
    }
  };

  // ── Capture current video frame ─────────────────────────────────
  const captureFrame = () => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const W = video.videoWidth;
    const H = video.videoHeight;
    if (!W || !H) { setErrorMsg('Video not ready yet. Wait a moment and try again.'); return; }

    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (mirrored) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, W, H);
    if (mirrored) ctx.setTransform(1, 0, 0, 1, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) { setErrorMsg('Capture failed. Please try again.'); return; }
      const url = URL.createObjectURL(blob);
      setCapturedBlob(blob);
      setCapturedUrl(url);
      stopStream();
      setStatus(S.CAPTURED);
    }, 'image/jpeg', 0.92);
  };

  // ── Retake ──────────────────────────────────────────────────────
  const retake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedBlob(null);
    setCapturedUrl(null);
    setErrorMsg('');
    setLiveResult(null);
    setStatus(S.IDLE);
  };

  // ── Run full AI analysis on captured frame ──────────────────────
  const analyzeCapture = async () => {
    if (!capturedBlob) return;
    setStatus(S.ANALYZING);
    setAnalyzing(true);
    const ts   = new Date().toISOString().replace(/[:.]/g, '-');
    const file = new File([capturedBlob], `webcam_${ts}.jpg`, { type: 'image/jpeg' });
    try {
      const result = await analyzeWeldImage(file, 'webcam');
      setInspectionResult(capturedUrl, file.name, capturedBlob.size, 'webcam', result);
      navigate('/result');
    } catch (err) {
      setAnalyzeError(err?.message || 'Analysis failed. Please try again.');
      setStatus(S.CAPTURED);
    }
  };

  const isLive     = status === S.ACTIVE;
  const isCaptured = status === S.CAPTURED || status === S.ANALYZING;

  // Live status badge colour
  const liveStatusColor =
    !liveResult         ? '#94A3B8' :
    liveResult.effectiveStatus === 'GOOD WELD'   ? COL_GOOD :
    liveResult.effectiveStatus === 'NOT A WELD'  ? COL_NOTWELD :
    COL_BAD;

  const liveStatusText =
    !liveResult         ? 'Detecting…' :
    liveResult.effectiveStatus;

  return (
    <div className="page fade-in">
      {/* ── Always-mounted hidden canvas for capture ── */}
      <canvas ref={canvasRef} style={{ display: 'none' }} aria-hidden="true" />

      {/* ── Always-mounted hidden video element ── */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          opacity: 0,
          width: 1,
          height: 1,
        }}
        aria-hidden="true"
      />

      <div className="page-header">
        <h1 className="page-title">Live Webcam Inspection</h1>
        <p className="page-subtitle">
          Capture a weld joint image for real-time AI defect analysis.
        </p>
      </div>

      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── IDLE ── */}
        {status === S.IDLE && (
          <div className="card" style={{ padding: '64px 40px', textAlign: 'center' }}>
            <div style={{
              width: 90, height: 90, background: 'var(--primary-light)', borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px',
            }}>
              <Camera size={44} color="var(--primary)" />
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>Camera Access Required</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, maxWidth: 400, margin: '0 auto 32px', lineHeight: 1.8 }}>
              Click <strong>Enable Camera</strong> and then click <strong style={{ color: 'var(--primary)' }}>Allow</strong> in the browser popup to start the live feed.
            </p>
            <Button size="lg" onClick={requestCamera}>
              <Camera size={18} /> Enable Camera
            </Button>
            <p style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 20 }}>
              Camera feed is local only — nothing is uploaded or recorded.
            </p>
          </div>
        )}

        {/* ── REQUESTING ── */}
        {status === S.REQUESTING && (
          <div className="card" style={{ padding: '64px 40px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
              <Spinner size={48} />
            </div>
            <p style={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: 15, marginBottom: 8 }}>Starting camera…</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              A browser popup should appear — click <strong>Allow</strong> to grant access.
            </p>
          </div>
        )}

        {/* ── DENIED ── */}
        {status === S.DENIED && (
          <div className="card" style={{
            padding: '52px 40px', textAlign: 'center',
            background: 'var(--bad-pale)', border: '1.5px solid var(--bad-light)',
          }}>
            <AlertCircle size={56} color="var(--bad)" style={{ marginBottom: 16 }} />
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--bad)', marginBottom: 10 }}>Camera Permission Denied</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, maxWidth: 400, margin: '0 auto 28px', lineHeight: 1.8 }}>
              Camera access was blocked. Follow the steps below to allow it.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 24 }}>
              <Button onClick={requestCamera}><RefreshCw size={15} /> Try Again</Button>
            </div>
            <div style={{
              background: 'white', border: '1px solid var(--bad-light)',
              borderRadius: 'var(--radius-md)', padding: '16px 20px',
              textAlign: 'left', maxWidth: 420, margin: '0 auto',
            }}>
              <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--bad)', marginBottom: 10 }}>
                📋 Steps to allow camera in Chrome:
              </p>
              <ol style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 2.2, paddingLeft: 18, margin: 0 }}>
                <li>Click the <strong>🔒 lock icon</strong> in the Chrome address bar</li>
                <li>Find <strong>Camera</strong> → set it to <strong>Allow</strong></li>
                <li>Press <strong>Ctrl + R</strong> to refresh the page</li>
                <li>Come back here and click <strong>Enable Camera</strong></li>
              </ol>
            </div>
          </div>
        )}

        {/* ── ERROR ── */}
        {status === S.ERROR && (
          <div className="card" style={{ padding: '52px 40px', textAlign: 'center' }}>
            <AlertCircle size={52} color="var(--warn)" style={{ marginBottom: 16 }} />
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>Camera Error</h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: 400, margin: '0 auto 28px', lineHeight: 1.7 }}>{errorMsg}</p>
            <Button onClick={requestCamera}><RefreshCw size={15} /> Retry Camera</Button>
          </div>
        )}

        {/* ── ACTIVE — live stream panel ── */}
        {isLive && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {/* Status bar */}
            <div style={{
              background: '#0F172A', padding: '11px 18px',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <div style={{
                width: 9, height: 9, borderRadius: '50%', background: '#22C55E',
                boxShadow: '0 0 6px #22C55E', animation: 'pulse-dot 1.5s infinite',
              }} />
              <span style={{ color: 'white', fontSize: 13, fontWeight: 600 }}>LIVE — Camera Active</span>

              {/* Live detection result pill */}
              <div style={{
                marginLeft: 8, display: 'flex', alignItems: 'center', gap: 6,
                background: liveStatusColor + '22', border: `1.5px solid ${liveStatusColor}`,
                borderRadius: 999, padding: '3px 12px',
              }}>
                {liveAnalyzing && <Spinner size={12} />}
                <span style={{ color: liveStatusColor, fontSize: 12, fontWeight: 700 }}>
                  {liveStatusText}
                </span>
              </div>

              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <button onClick={() => setMirrored((m) => !m)} title="Flip horizontally"
                  style={{
                    background: mirrored ? 'rgba(37,99,235,0.5)' : 'rgba(255,255,255,0.12)',
                    border: 'none', borderRadius: 6, padding: '5px 10px',
                    color: 'white', fontSize: 12, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 5, fontWeight: 500,
                  }}>
                  <FlipHorizontal size={14} /> Mirror
                </button>
                <button onClick={() => { stopStream(); setStatus(S.IDLE); }}
                  style={{
                    background: 'rgba(220,38,38,0.25)', border: 'none', borderRadius: 6,
                    padding: '5px 10px', color: '#FCA5A5', fontSize: 12, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 5, fontWeight: 500,
                  }}>
                  <X size={14} /> Stop
                </button>
              </div>
            </div>

            {/* ── Live video + overlay canvas ── */}
            <div style={{ position: 'relative', width: '100%', background: '#000', aspectRatio: '16/9', overflow: 'hidden' }}>
              <LiveVideo videoRef={videoRef} mirrored={mirrored} />

              {/* Bounding-box overlay canvas — absolutely positioned on top of video */}
              <canvas
                ref={overlayRef}
                style={{
                  position: 'absolute', inset: 0,
                  width: '100%', height: '100%',
                  pointerEvents: 'none',
                }}
              />

              {/* Corner guides overlay (only when no live result yet) */}
              {!liveResult && (
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                  {[
                    { top: 16, left: 16,  borderTop:    '3px solid #2563EB', borderLeft:   '3px solid #2563EB', borderRadius: '4px 0 0 0' },
                    { top: 16, right: 16, borderTop:    '3px solid #2563EB', borderRight:  '3px solid #2563EB', borderRadius: '0 4px 0 0' },
                    { bottom: 16, left: 16,  borderBottom: '3px solid #2563EB', borderLeft:   '3px solid #2563EB', borderRadius: '0 0 0 4px' },
                    { bottom: 16, right: 16, borderBottom: '3px solid #2563EB', borderRight:  '3px solid #2563EB', borderRadius: '0 0 4px 0' },
                  ].map((s, i) => (
                    <div key={i} style={{ position: 'absolute', width: 28, height: 28, ...s }} />
                  ))}
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 48, height: 48, borderRadius: '50%', border: '1.5px solid rgba(37,99,235,0.5)' }} />
                  <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', background: 'rgba(15,23,42,0.75)', color: 'white', fontSize: 12, fontWeight: 600, padding: '5px 16px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                    Position weld joint in frame
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '18px 20px', background: '#F8FAFC', display: 'flex', justifyContent: 'center' }}>
              <Button size="lg" onClick={captureFrame}>
                <Camera size={20} /> Capture Image
              </Button>
            </div>
          </div>
        )}

        {isLive && (
          <div className="card card-p" style={{ background: 'var(--info-light)', border: '1px solid #BAE6FD' }}>
            <p style={{ fontSize: 13, color: 'var(--info)', fontWeight: 500, lineHeight: 1.7 }}>
              💡 <strong>Tip:</strong> The AI continuously analyses each frame — watch the live status badge at the top.
              Bad welds will show red bounding boxes. Toggle <strong>Mirror</strong> if the image appears flipped.
              Click <strong>Capture Image</strong> for a full inspection report.
            </p>
          </div>
        )}

        {/* ── CAPTURED / ANALYZING ── */}
        {isCaptured && capturedUrl && (
          <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
            {status === S.ANALYZING && (
              <div style={{
                position: 'absolute', inset: 0, zIndex: 20,
                background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(4px)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16,
                borderRadius: 'var(--radius-lg)',
              }}>
                <div style={{ width: 72, height: 72, background: 'var(--primary-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Zap size={34} color="var(--primary)" />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', marginBottom: 6 }}>Analyzing Weld…</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>AI model is inspecting your capture</div>
                </div>
                <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', borderRadius: 'inherit' }}>
                  <div className="scan-line" />
                </div>
              </div>
            )}
            <div style={{ background: 'var(--bg-surface-2)', padding: '13px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={17} color="var(--primary)" />
              <span style={{ fontSize: 13, fontWeight: 600 }}>Image Captured — Ready for AI Analysis</span>
            </div>
            <img src={capturedUrl} alt="Captured weld" style={{ width: '100%', display: 'block', maxHeight: 440, objectFit: 'contain', background: '#0F172A' }} />
            <div style={{ padding: '18px 20px', background: '#F8FAFC', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Button size="lg" style={{ flex: 1 }} onClick={analyzeCapture} disabled={status === S.ANALYZING}>
                <Zap size={18} /> {status === S.ANALYZING ? 'Analyzing…' : 'Analyze Weld'}
              </Button>
              <Button variant="secondary" onClick={retake} disabled={status === S.ANALYZING}>
                <RefreshCw size={15} /> Retake
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Helper: renders the actual video element inside the live panel ─────────
function LiveVideo({ videoRef, mirrored }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    video.style.position  = 'relative';
    video.style.opacity   = '1';
    video.style.width     = '100%';
    video.style.height    = '100%';
    video.style.objectFit = 'cover';
    video.style.display   = 'block';
    video.style.transform = mirrored ? 'scaleX(-1)' : 'none';
    container.appendChild(video);

    return () => {
      video.style.opacity  = '0';
      video.style.position = 'absolute';
      video.style.width    = '1px';
      video.style.height   = '1px';
      document.body.appendChild(video);
    };
  }, [videoRef, mirrored]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
