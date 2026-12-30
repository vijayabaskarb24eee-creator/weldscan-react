// ============================================================
// UploadImage.jsx — Drag-and-drop image upload & inspection
// ============================================================
import { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Image as ImageIcon, FileCheck, Loader2, AlertCircle } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { analyzeWeldImage } from '../api/inspectionApi';
import { Button, Card, SectionHeading } from '../components/UI';
import { formatFileSize, formatDateTime } from '../utils/formatters';

const ACCEPTED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export default function UploadImage() {
  const navigate = useNavigate();
  const { setAnalyzing, setInspectionResult, setAnalyzeError, isAnalyzing, analyzeError } = useInspectionStore();

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dims, setDims] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState(null);
  const fileInputRef = useRef();

  const loadFile = (f) => {
    setLocalError(null);
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) {
      setLocalError('Unsupported file type. Please upload JPG, PNG, or WebP.');
      return;
    }
    if (f.size > MAX_SIZE) {
      setLocalError('Image is too large. Maximum allowed size is 10 MB.');
      return;
    }
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
    const img = new Image();
    img.onload = () => setDims({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = url;
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) loadFile(f);
  }, []);

  const handleRemove = () => {
    setFile(null);
    setPreview(null);
    setDims(null);
    setLocalError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    try {
      const result = await analyzeWeldImage(file);
      setInspectionResult(preview, file.name, file.size, 'dataset', result);
      navigate('/result');
    } catch (err) {
      setAnalyzeError(err.message || 'AI analysis failed. Please try again.');
    }
  };

  const error = localError || analyzeError;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1 className="page-title">Upload Weld Image</h1>
        <p className="page-subtitle">Upload a welding-joint image for AI-powered defect and mismatch detection.</p>
      </div>

      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        {/* Error banner */}
        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'var(--bad-light)', border: '1px solid var(--bad)',
            borderRadius: 'var(--radius-md)', padding: '12px 16px',
            marginBottom: 20, color: 'var(--bad)', fontSize: 13.5, fontWeight: 500,
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            {error}
            <button style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--bad)' }} onClick={() => setLocalError(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        {!file ? (
          /* Drop zone */
          <div
            className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="Upload welding image"
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED.join(',')}
              onChange={(e) => loadFile(e.target.files?.[0])}
              aria-label="File input"
            />
            <div className="upload-icon">
              <Upload size={32} color="var(--primary)" />
            </div>
            <div className="upload-title">
              {dragOver ? 'Drop your image here' : 'Upload Welding Image'}
            </div>
            <p className="upload-sub">
              Drag & drop your welding-joint image here, or click to browse
            </p>
            <Button variant="primary" size="lg" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
              <ImageIcon size={16} /> Browse Files
            </Button>
            <p className="upload-meta">
              Supported formats: JPG, JPEG, PNG, WebP &nbsp;·&nbsp; Maximum size: 10 MB
            </p>
          </div>
        ) : (
          /* Preview card */
          <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>

            {/* Scanning overlay while analyzing */}
            {isAnalyzing && (
              <div className="loading-overlay" style={{ borderRadius: 'var(--radius-lg)', position: 'absolute', zIndex: 30 }}>
                <div style={{ width: 64, height: 64, background: 'var(--primary-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Loader2 size={30} color="var(--primary)" style={{ animation: 'spin 1s linear infinite' }} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--primary)', marginBottom: 6 }}>Analyzing Weld...</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>AI model is processing your image</div>
                </div>
                {/* Scan line effect */}
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', borderRadius: 'var(--radius-lg)', pointerEvents: 'none' }}>
                  <div className="scan-line" style={{ position: 'absolute', left: 0, right: 0, height: 2, background: 'linear-gradient(90deg, transparent, var(--primary), transparent)', animation: 'scan 2s linear infinite' }} />
                </div>
              </div>
            )}

            {/* Image preview */}
            <div style={{ position: 'relative' }}>
              <img
                src={preview}
                alt="Selected weld image preview"
                style={{ width: '100%', height: 320, objectFit: 'contain', background: '#F8FAFC', display: 'block' }}
              />
              <button
                className="btn btn-danger btn-sm"
                style={{ position: 'absolute', top: 12, right: 12, borderRadius: 'var(--radius-full)' }}
                onClick={handleRemove}
                aria-label="Remove selected image"
              >
                <X size={14} /> Remove
              </button>
            </div>

            {/* File info */}
            <div style={{ padding: 22 }}>
              <SectionHeading title="Image Details" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px', marginBottom: 20 }}>
                {[
                  ['File Name', file.name],
                  ['File Size', formatFileSize(file.size)],
                  ['Uploaded', formatDateTime(new Date().toISOString())],
                  ['Dimensions', dims ? `${dims.w} × ${dims.h} px` : 'Loading...'],
                  ['Format', file.type.split('/')[1].toUpperCase()],
                  ['Source', 'Dataset Upload'],
                ].map(([lbl, val]) => (
                  <div key={lbl}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>{lbl}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-all' }}>{val}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <Button
                  variant="primary"
                  size="lg"
                  style={{ flex: 1 }}
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  aria-label="Start AI weld analysis"
                >
                  <FileCheck size={18} />
                  {isAnalyzing ? 'Analyzing...' : 'Analyze Weld'}
                </Button>
                <Button variant="secondary" onClick={handleRemove} disabled={isAnalyzing}>
                  <X size={15} /> Change
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="card card-p" style={{ marginTop: 20, background: 'var(--primary-pale)', border: '1px solid var(--primary-light)' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <AlertCircle size={17} color="var(--primary)" style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--primary)', marginBottom: 6 }}>Image Requirements</div>
              <ul style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.7, paddingLeft: 14 }}>
                <li>Use clear, well-lit welding-joint photographs</li>
                <li>Supported formats: JPG, JPEG, PNG, WebP (max 10 MB)</li>
                <li>Recommended resolution: 640×480 px or higher</li>
                <li>Avoid motion blur or heavy JPEG compression artifacts</li>
                <li>Ensure the weld joint is fully visible and centered</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
