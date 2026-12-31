import { getExerciseById } from '../data/exercises';
import { MuscleGroup, WorkoutSessionLog } from '../types/fitness';

export interface MuscleRecoveryStatus {
  muscle: MuscleGroup;
  recoveryPct: number; // 0 - 100
  status: 'fresh' | 'recovering' | 'fatigued';
  hoursSinceLastTrained: number | null;
  recentEffectiveSets: number;
}

const ALL_MUSCLES: MuscleGroup[] = [
  'chest',
  'front_delts',
  'rear_delts',
  'upper_back',
  'lats',
  'biceps',
  'triceps',
  'core',
  'lower_back',
  'glutes',
  'quads',
  'hamstrings',
];

/** 大肌群恢复周期略长（72h），小肌群/核心略短（48h） */
const RECOVERY_WINDOW_HOURS: Record<MuscleGroup, number> = {
  chest: 72,
  front_delts: 56,
  rear_delts: 48,
  upper_back: 64,
  lats: 72,
  biceps: 48,
  triceps: 48,
  core: 40,
  lower_back: 72,
  glutes: 72,
  quads: 84,
  hamstrings: 76,
};

/**
 * 借鉴 Fitbod & 训记的肌群恢复百分比模型：
 * 统计近 96 小时内各肌群承受的有效刺激量（过滤热身组 W），结合主次肌群系数与 RIR 强度，
 * 按时间衰减还原当前肌群新鲜度（0% ~ 100%）。
 */
export function calculateMuscleRecovery(
  logs: WorkoutSessionLog[],
  nowMs = Date.now()
): Record<MuscleGroup, MuscleRecoveryStatus> {
  const fatigueMap: Record<MuscleGroup, number> = Object.fromEntries(
    ALL_MUSCLES.map((m) => [m, 0])
  ) as Record<MuscleGroup, number>;

  const lastTrainedHours: Record<MuscleGroup, number | null> = Object.fromEntries(
    ALL_MUSCLES.map((m) => [m, null])
  ) as Record<MuscleGroup, number | null>;

  const recentSets: Record<MuscleGroup, number> = Object.fromEntries(
    ALL_MUSCLES.map((m) => [m, 0])
  ) as Record<MuscleGroup, number>;

  for (const log of logs) {
    const logMs = new Date(log.date).getTime();
    const hoursAgo = Math.max(0.5, (nowMs - logMs) / (1000 * 60 * 60));
    if (hoursAgo > 120) continue; // 5 天前训练默认已基本恢复

    for (const exLog of log.exercises) {
      const def = getExerciseById(exLog.exerciseId);
      const effectiveSets = exLog.sets.filter((s) => s.completed && s.tag !== 'W');
      if (effectiveSets.length === 0) continue;

      // RIR 越低（越接近力竭），疲劳系数越高
      const avgIntensity =
        effectiveSets.reduce((acc, s) => {
          const rirBonus = s.tag === 'F' ? 1.35 : s.tag === 'D' ? 1.25 : 1 + Math.max(0, 3 - s.rir) * 0.12;
          return acc + rirBonus;
        }, 0) / effectiveSets.length;

      const applyFatigue = (muscle: MuscleGroup, weightFactor: number) => {
        const win = RECOVERY_WINDOW_HOURS[muscle];
        if (hoursAgo >= win) return;
        const remainingRatio = Math.max(0, 1 - hoursAgo / win);
        // 单次 3 组主肌群在刚练完时约造成 55~70% 疲劳
        const load = effectiveSets.length * 19 * weightFactor * avgIntensity * remainingRatio;
        fatigueMap[muscle] = Math.min(96, fatigueMap[muscle] + load);

        if (lastTrainedHours[muscle] === null || hoursAgo < lastTrainedHours[muscle]!) {
          lastTrainedHours[muscle] = Math.round(hoursAgo);
        }
        if (hoursAgo <= 168) {
          recentSets[muscle] += Math.round(effectiveSets.length * weightFactor * 10) / 10;
        }
      };

      applyFatigue(def.primaryMuscle, 1.0);
      for (const sec of def.secondaryMuscles) {
        applyFatigue(sec, 0.42);
      }
    }
  }

  const result = {} as Record<MuscleGroup, MuscleRecoveryStatus>;
  for (const muscle of ALL_MUSCLES) {
    const recoveryPct = Math.max(8, Math.min(100, Math.round(100 - fatigueMap[muscle])));
    const status: MuscleRecoveryStatus['status'] =
      recoveryPct >= 82 ? 'fresh' : recoveryPct >= 52 ? 'recovering' : 'fatigued';
    result[muscle] = {
      muscle,
      recoveryPct,
      status,
      hoursSinceLastTrained: lastTrainedHours[muscle],
      recentEffectiveSets: Math.round(recentSets[muscle] * 10) / 10,
    };
  }

  return result;
}

export function getFreshestMuscles(
  recoveryMap: Record<MuscleGroup, MuscleRecoveryStatus>
): MuscleGroup[] {
  return Object.values(recoveryMap)
    .sort((a, b) => b.recoveryPct - a.recoveryPct)
    .map((m) => m.muscle);
}
