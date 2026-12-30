// ============================================================
// inspectionApi.js — AI Inspection Service Layer
// Calls the real WeldScan AI FastAPI backend (server.py)
// Set VITE_USE_MOCK_AI=true for offline demo mode
// ============================================================

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const USE_MOCK = import.meta.env.VITE_USE_MOCK_AI === 'true';

// --------------- MOCK BAD WELD RESPONSES (varied values) ---------------
const BAD_WELD_VARIANTS = [
  {
    status: 'BAD WELD',
    confidence: 0.918,
    error_percentage: 8.2,
    quality_percentage: 91.8,
    defect_type: 'Porosity',
    severity: 'High',
    defects: [
      { id: 1, x: 120, y: 80,  width: 65, height: 40, label: 'Porosity', confidence: 0.94 },
      { id: 2, x: 200, y: 140, width: 45, height: 30, label: 'Crack',    confidence: 0.87 },
    ],
    measurement: { total_area: 18.4, defect_area: 1.51 },
  },
  {
    status: 'BAD WELD',
    confidence: 0.883,
    error_percentage: 11.7,
    quality_percentage: 88.3,
    defect_type: 'Crack',
    severity: 'High',
    defects: [
      { id: 1, x: 95,  y: 60,  width: 80, height: 35, label: 'Crack',    confidence: 0.91 },
      { id: 2, x: 230, y: 110, width: 40, height: 55, label: 'Porosity', confidence: 0.82 },
    ],
    measurement: { total_area: 20.1, defect_area: 2.35 },
  },
  {
    status: 'BAD WELD',
    confidence: 0.951,
    error_percentage: 14.3,
    quality_percentage: 85.7,
    defect_type: 'Undercut',
    severity: 'Critical',
    defects: [
      { id: 1, x: 60,  y: 100, width: 110, height: 25, label: 'Undercut',  confidence: 0.95 },
      { id: 2, x: 180, y: 155, width: 55,  height: 40, label: 'Inclusion', confidence: 0.88 },
      { id: 3, x: 270, y: 80,  width: 35,  height: 30, label: 'Crack',     confidence: 0.79 },
    ],
    measurement: { total_area: 22.6, defect_area: 3.23 },
  },
  {
    status: 'BAD WELD',
    confidence: 0.897,
    error_percentage: 9.5,
    quality_percentage: 90.5,
    defect_type: 'Inclusion',
    severity: 'Medium',
    defects: [
      { id: 1, x: 140, y: 90, width: 50, height: 45, label: 'Inclusion', confidence: 0.90 },
    ],
    measurement: { total_area: 19.0, defect_area: 1.81 },
  },
  {
    status: 'BAD WELD',
    confidence: 0.932,
    error_percentage: 21.8,
    quality_percentage: 78.2,
    defect_type: 'Overlap',
    severity: 'Critical',
    defects: [
      { id: 1, x: 50,  y: 70,  width: 140, height: 50, label: 'Overlap',  confidence: 0.93 },
      { id: 2, x: 210, y: 130, width: 60,  height: 40, label: 'Porosity', confidence: 0.86 },
    ],
    measurement: { total_area: 21.3, defect_area: 4.64 },
  },
];

// Simulated async delay
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Pick a variant based on a simple hash of the filename so it's
// consistent for the same file but different across different files.
function pickVariant(fileName) {
  const name = (fileName || 'unknown').toLowerCase();
  const hash = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return BAD_WELD_VARIANTS[hash % BAD_WELD_VARIANTS.length];
}

// -----------------------------------------------
// analyzeWeldImage — Main inspection function
// source: 'dataset' (upload) | 'webcam'
// -----------------------------------------------
export async function analyzeWeldImage(file, source = 'dataset') {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 2200));
    const result = pickVariant(file?.name || '');
    return { ...result };
  }

  // ── Real backend call ──────────────────────────────────────────────────
  const endpoint = source === 'webcam' ? `${API_BASE}/webcam` : `${API_BASE}/predict`;
  const formData = new FormData();
  // Backend expects field named "file"
  formData.append('file', file);

  const response = await fetch(endpoint, { method: 'POST', body: formData });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Backend error ${response.status}: ${errorText}`);
  }

  const data = await response.json();

  // Map the backend response → frontend result shape
  const verdict  = data.verdict || data.status || 'Unknown';
  const isGood   = verdict === 'Good Weld' || verdict === 'GOOD WELD';
  const isNotWeld = verdict === 'Not a Weld' || verdict === 'NOT A WELD';

  // Build defect list from backend boxes
  const defects = (data.boxes || data.defects || []).map((b, i) => ({
    id:         i + 1,
    label:      b.label || b.cls || `Defect #${i + 1}`,
    confidence: b.confidence || b.conf || 0,
    x:          b.x    ?? (b.xyxy ? b.xyxy[0] : 0),
    y:          b.y    ?? (b.xyxy ? b.xyxy[1] : 0),
    width:      b.width  ?? (b.xyxy ? b.xyxy[2] - b.xyxy[0] : 50),
    height:     b.height ?? (b.xyxy ? b.xyxy[3] - b.xyxy[1] : 50),
  }));

  // Use annotated image from backend if available (contains bounding boxes)
  const annotatedImage = data.annotated || null;

  const errPct  = isGood || isNotWeld ? 0.0 : (data.error_percentage ?? 15.0);
  const qualPct = isGood || isNotWeld ? 100.0 : (data.quality_percentage ?? 85.0);

  return {
    status:             isGood ? 'GOOD WELD' : isNotWeld ? 'NOT A WELD' : 'BAD WELD',
    verdict:            verdict,
    confidence:         data.confidence ?? 0.85,
    error_percentage:   errPct,
    quality_percentage: qualPct,
    defect_type:        data.defect_type || (isGood ? 'None' : isNotWeld ? 'N/A' : 'Unknown'),
    severity:           data.severity || (isGood ? 'None' : 'Medium'),
    defects:            defects,
    measurement:        data.measurement || null,
    annotated:          annotatedImage,  // base64 annotated image with bounding boxes
    source:             data.source || source,
  };
}
