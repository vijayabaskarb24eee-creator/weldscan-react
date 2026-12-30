// ============================================================
// inspectionStore.js — Global Zustand State Management
// ============================================================
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const defaultInspection = {
  id: null,
  image: null,         // original image URL (for preview before analysis)
  annotated: null,     // backend-annotated image with bounding boxes drawn
  fileName: null,
  fileSize: null,
  timestamp: null,
  source: null,        // 'dataset' | 'webcam'
  weldStatus: null,    // 'GOOD WELD' | 'BAD WELD' | 'NOT A WELD'
  confidence: null,
  errorPercentage: null,
  qualityPercentage: null,
  defectType: null,
  defectSeverity: null,
  defects: [],
  measurement: null,
};

export const DEFAULT_SETTINGS = {
  apiUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  useMock: import.meta.env.VITE_USE_MOCK_AI === 'true',
  confidenceThreshold: 70,   // min AI confidence % to accept result
  defectThreshold: 5,        // max defect area % to still call it GOOD WELD
  qualityThreshold: 80,      // min quality % to classify as GOOD WELD
  autoSaveHistory: true,
  maxImageSize: 10,
  cameraResolution: '1280x720',
};

export const useInspectionStore = create(
  persist(
    (set, get) => ({
      // ---- Current / latest inspection ----
      current: { ...defaultInspection },

      // ---- All historical inspections ----
      history: [],

      // ---- Dashboard stats ----
      stats: {
        total: 0,
        good: 0,
        bad: 0,
        avgError: 0,
        avgConfidence: 0,
      },

      // ---- Persisted user settings / thresholds ----
      settings: { ...DEFAULT_SETTINGS },

      // ---- UI loading state ----
      isAnalyzing: false,
      analyzeError: null,

      // ---- Actions ----
      setAnalyzing: (val) => set({ isAnalyzing: val, analyzeError: null }),

      setAnalyzeError: (err) => set({ analyzeError: err, isAnalyzing: false }),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      resetSettings: () => set({ settings: { ...DEFAULT_SETTINGS } }),

      setInspectionResult: (imageUrl, fileName, fileSize, source, apiResult) => {
        const id = `INS-${String(get().history.length + 1).padStart(3, '0')}`;
        const timestamp = new Date().toISOString();

        const newInspection = {
          id,
          // Use annotated image (with bounding boxes) from backend when available
          image: apiResult.annotated || imageUrl,
          annotated: apiResult.annotated || null,
          fileName: fileName || 'capture.jpg',
          fileSize: fileSize || 0,
          timestamp,
          source: source || 'dataset',
          weldStatus: apiResult.status,
          confidence: apiResult.confidence,
          errorPercentage: apiResult.error_percentage,
          qualityPercentage: apiResult.quality_percentage,
          defectType: apiResult.defect_type,
          defectSeverity: apiResult.severity,
          defects: apiResult.defects || [],
          measurement: apiResult.measurement || null,
        };

        // Recompute stats from the full history
        const newHistory = [newInspection, ...get().history];
        const total = newHistory.length;
        const good = newHistory.filter((h) => h.weldStatus === 'GOOD WELD').length;
        const bad = total - good;
        const avgError =
          newHistory.reduce((acc, h) => acc + (h.errorPercentage || 0), 0) / total;
        const avgConfidence =
          newHistory.reduce((acc, h) => acc + (h.confidence || 0), 0) / total;

        set({
          current: newInspection,
          history: newHistory,
          isAnalyzing: false,
          analyzeError: null,
          stats: { total, good, bad, avgError, avgConfidence },
        });
      },

      clearHistory: () =>
        set({
          history: [],
          current: { ...defaultInspection },
          stats: { total: 0, good: 0, bad: 0, avgError: 0, avgConfidence: 0 },
        }),

      removeHistoryItem: (id) => {
        const newHistory = get().history.filter((h) => h.id !== id);
        const total = newHistory.length;
        const good = newHistory.filter((h) => h.weldStatus === 'GOOD WELD').length;
        const bad = total - good;
        const avgError =
          total > 0
            ? newHistory.reduce((acc, h) => acc + (h.errorPercentage || 0), 0) / total
            : 0;
        const avgConfidence =
          total > 0
            ? newHistory.reduce((acc, h) => acc + (h.confidence || 0), 0) / total
            : 0;
        set({ history: newHistory, stats: { total, good, bad, avgError, avgConfidence } });
      },
    }),
    {
      name: 'weldscan-store',
      partialize: (state) => ({
        history: state.history,
        stats: state.stats,
        current: state.current,
        settings: state.settings,
      }),
    }
  )
);
