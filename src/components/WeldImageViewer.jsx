// ============================================================
// WeldImageViewer.jsx -- Image with defect overlay (Canvas/SVG)
// When backend returns annotated image (base64 with drawn boxes),
// this component shows it directly. Canvas overlay only used for
// GOOD WELD pass indicator or mock-mode frontend box drawing.
// ============================================================
import { useEffect, useRef } from 'react';

export default function WeldImageViewer({ image, defects = [], errorPercentage = 0, qualityPercentage = 100, weldStatus }) {
  const imgRef   = useRef(null);
  const canvasRef = useRef(null);

  const isGood    = weldStatus === 'GOOD WELD';
  const isNotWeld = weldStatus === 'NOT A WELD';

  const drawOverlay = () => {
    const img    = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const W = img.offsetWidth;
    const H = img.offsetHeight;
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    if (isGood) {
      // Green PASS overlay
      ctx.fillStyle = 'rgba(22, 163, 74, 0.08)';
      ctx.fillRect(0, 0, W, H);
      const badgeW = 130, badgeH = 36;
      const bx = (W - badgeW) / 2, by = 18;
      ctx.fillStyle = 'rgba(22, 163, 74, 0.9)';
      ctx.beginPath(); ctx.roundRect(bx, by, badgeW, badgeH, 8); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('OK  PASS', bx + badgeW / 2, by + badgeH / 2);
      ctx.fillStyle = 'rgba(22, 163, 74, 0.85)';
      ctx.fillRect(0, H - 36, W, 36);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('NO SIGNIFICANT MISMATCH - Error: ' + (errorPercentage?.toFixed(1) || '0.0') + '%', W / 2, H - 18);

    } else if (isNotWeld) {
      ctx.fillStyle = 'rgba(100, 116, 139, 0.15)';
      ctx.fillRect(0, 0, W, H);

    } else {
      // BAD WELD
      // If image is backend-annotated base64, boxes are already drawn -- only add measurement bar
      const isSrc = imgRef.current?.src || '';
      const isBackendAnnotated = isSrc.startsWith('data:image');

      if (!isBackendAnnotated && defects && defects.length > 0) {
        defects.forEach((d, i) => {
          const scaleX = W / (imgRef.current?.naturalWidth  || W);
          const scaleY = H / (imgRef.current?.naturalHeight || H);
          const x = d.x * scaleX, y = d.y * scaleY;
          const w = d.width * scaleX, h = d.height * scaleY;

          ctx.fillStyle = 'rgba(220, 38, 38, 0.12)';
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 2.5; ctx.setLineDash([]);
          ctx.strokeRect(x, y, w, h);

          const cs = Math.max(12, Math.min(w, h) * 0.14);
          ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 3;
          [[x,y+cs,x,y,x+cs,y],[x+w-cs,y,x+w,y,x+w,y+cs],[x,y+h-cs,x,y+h,x+cs,y+h],[x+w-cs,y+h,x+w,y+h,x+w,y+h-cs]].forEach(([ax,ay,bx,by,cx,cy]) => {
            ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.lineTo(cx,cy); ctx.stroke();
          });

          const lbl = d.label || ('Defect #' + (i + 1));
          ctx.font = 'bold 11px Inter, sans-serif';
          const tw = ctx.measureText(lbl).width;
          const lbw = tw + 14, lbh = 20;
          const lbx = Math.max(0, x), lby = Math.max(0, y - lbh - 4);
          ctx.fillStyle = '#DC2626';
          ctx.beginPath(); ctx.roundRect(lbx, lby, lbw, lbh, 4); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
          ctx.fillText(lbl, lbx + 7, lby + lbh / 2);
        });
      }

      // Measurement bar
      const lineY = H - 56;
      const lineXStart = 20, lineXEnd = W - 20;
      const errorFill = lineXStart + ((errorPercentage / 100) * (lineXEnd - lineXStart));

      ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(lineXStart, lineY); ctx.lineTo(lineXEnd, lineY); ctx.stroke();
      ctx.strokeStyle = '#2563EB'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(lineXStart, lineY); ctx.lineTo(errorFill, lineY); ctx.stroke();

      ctx.fillStyle = '#2563EB';
      ctx.beginPath(); ctx.arc(lineXStart, lineY, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(errorFill-8, lineY-6); ctx.lineTo(errorFill+2, lineY); ctx.lineTo(errorFill-8, lineY+6); ctx.fill();

      const errText = (errorPercentage?.toFixed(1) || '0.0') + '% ERROR';
      ctx.font = 'bold 12px Inter, sans-serif';
      const etw = ctx.measureText(errText).width;
      ctx.fillStyle = '#2563EB'; ctx.textAlign = 'left';
      ctx.fillText(errText, Math.max(lineXStart, Math.min(errorFill - etw / 2, lineXEnd - etw)), lineY - 10);

      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.fillRect(0, H - 36, W, 36);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(
        'Mismatch Error: ' + (errorPercentage?.toFixed(1) || '0') + '%  |  Quality: ' + (qualityPercentage?.toFixed(1) || '100') + '%  |  Defects: ' + defects.length,
        W / 2, H - 18
      );
    }
  };

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    if (img.complete) drawOverlay();
    else img.onload = drawOverlay;
    window.addEventListener('resize', drawOverlay);
    return () => window.removeEventListener('resize', drawOverlay);
  }, [image, defects, errorPercentage, weldStatus]);

  if (!image) return null;

  return (
    <div className="image-viewer-wrap" style={{ width: '100%' }}>
      <img
        ref={imgRef}
        src={image}
        alt="Weld inspection image"
        style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 'var(--radius-lg)' }}
      />
      <canvas
        ref={canvasRef}
        className="image-viewer-canvas"
        style={{ borderRadius: 'var(--radius-lg)' }}
      />
    </div>
  );
}
