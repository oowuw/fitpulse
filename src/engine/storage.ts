import { createSeedState, DEFAULT_PLUGINS } from '../data/seedData';
import { AppState } from '../types/fitness';

const STORAGE_KEY = 'fitpulse_app_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile || !parsed.plan) {
      return createSeedState();
    }
    const seed = createSeedState();
    return {
      ...seed,
      ...parsed,
      plugins: {
        ...DEFAULT_PLUGINS,
        ...(parsed.plugins ?? {}),
      },
      logs: Array.isArray(parsed.logs) ? parsed.logs : seed.logs,
      trackedIssues: Array.isArray(parsed.trackedIssues)
        ? parsed.trackedIssues
        : seed.trackedIssues,
      mobilityAssessments: Array.isArray(parsed.mobilityAssessments)
        ? parsed.mobilityAssessments
        : seed.mobilityAssessments,
      bodyMetrics: Array.isArray(parsed.bodyMetrics) ? parsed.bodyMetrics : seed.bodyMetrics,
      completedRehabDates: Array.isArray(parsed.completedRehabDates)
        ? parsed.completedRehabDates
        : seed.completedRehabDates,
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 隐私模式或存储受限时优雅忽略
  }
}

export function exportAppStateJson(state: AppState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `fitpulse-backup-${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedState(rawJson: string): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile || !parsed.plan) {
      return { ok: false, error: '备份文件缺少必要的 profile 或 plan 字段' };
    }
    const seed = createSeedState();
    return {
      ok: true,
      state: {
        ...seed,
        ...parsed,
        plugins: { ...DEFAULT_PLUGINS, ...(parsed.plugins ?? {}) },
      },
    };
  } catch {
    return { ok: false, error: '无法解析 JSON 格式，请检查备份文件是否完整' };
  }
}
