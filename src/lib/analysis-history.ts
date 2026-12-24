import type { AnalysisResult } from "./mockEngine";

export interface SavedAnalysis {
  id: string;
  createdAt: string;
  transcript: string;
  result: AnalysisResult;
}

const STORAGE_KEY = "echoguard-local-analysis-history";
const MAX_RECORDS = 100;

function isSavedAnalysis(value: unknown): value is SavedAnalysis {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedAnalysis>;
  return typeof item.id === "string" &&
    typeof item.createdAt === "string" &&
    typeof item.transcript === "string" &&
    Boolean(item.result && typeof item.result === "object" && Array.isArray(item.result.indicators));
}

export function readAnalysisHistory(): SavedAnalysis[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter(isSavedAnalysis).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];
  } catch {
    return [];
  }
}

export function saveAnalysis(transcript: string, result: AnalysisResult): SavedAnalysis {
  const token = Math.random().toString(36).slice(2, 8).toUpperCase();
  const record: SavedAnalysis = {
    id: "EG-" + Date.now().toString(36).toUpperCase() + "-" + token,
    createdAt: new Date().toISOString(),
    transcript,
    result,
  };

  if (typeof window !== "undefined") {
    try {
      const next = [record, ...readAnalysisHistory()].slice(0, MAX_RECORDS);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      console.warn("Could not save this analysis to browser storage.", error);
    }
  }
  return record;
}

export function getSavedAnalysis(id: string): SavedAnalysis | null {
  return readAnalysisHistory().find((record) => record.id === id) ?? null;
}

export function clearAnalysisHistory() {
  if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
}

