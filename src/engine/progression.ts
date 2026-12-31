import { EXERCISES, getExerciseById } from '../data/exercises';
import { Exercise, MuscleGroup, WorkoutSessionLog } from '../types/fitness';

/** Epley 公式估算 1RM（过滤掉 0kg 自重与高次数误差） */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const cappedReps = Math.min(reps, 15);
  return Math.round(weightKg * (1 + cappedReps / 30) * 10) / 10;
}

/** 获取某个动作的历史最佳估算 1RM */
export function getHistoricalBest1RM(
  exerciseId: string,
  logs: WorkoutSessionLog[]
): number {
  let best = 0;
  for (const log of logs) {
    for (const ex of log.exercises) {
      if (ex.exerciseId !== exerciseId) continue;
      for (const s of ex.sets) {
        if (!s.completed || s.tag === 'W') continue;
        const est = estimate1RM(s.weight, s.reps);
        if (est > best) best = est;
      }
    }
  }
  return best;
}

/** 获取上次同动作的正式组记录（借鉴 Strong/训记 的上次参考列） */
export function getLastExerciseSets(
  exerciseId: string,
  logs: WorkoutSessionLog[]
): { weight: number; reps: number; rir: number }[] {
  const sorted = [...logs].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  for (const log of sorted) {
    const found = log.exercises.find((e) => e.exerciseId === exerciseId);
    if (found) {
      const working = found.sets.filter((s) => s.completed && s.tag !== 'W');
      if (working.length > 0) {
        return working.map((s) => ({ weight: s.weight, reps: s.reps, rir: s.rir }));
      }
    }
  }
  return [];
}

/** 借鉴 Keep / StrengthLevel：按体重与估算 1RM 评定核心动作力量段位 */
export interface StrengthRankInfo {
  exercise: Exercise;
  est1RM: number;
  ratioToBW: number;
  tierLabel: '新手起步' | '进阶稳固' | '中阶力量' | '高阶强者' | '精英水平';
  progressToNextPct: number;
}

export function computeStrengthRanks(
  logs: WorkoutSessionLog[],
  bodyWeightKg: number
): StrengthRankInfo[] {
  const bw = Math.max(40, bodyWeightKg || 70);
  const rankable = EXERCISES.filter((ex) => ex.strengthStandards);
  const list: StrengthRankInfo[] = [];

  for (const ex of rankable) {
    const est1RM = getHistoricalBest1RM(ex.id, logs);
    if (est1RM <= 0 || !ex.strengthStandards) continue;
    const ratio = Math.round((est1RM / bw) * 100) / 100;
    const [t1, t2, t3, t4] = ex.strengthStandards;

    let tierLabel: StrengthRankInfo['tierLabel'] = '新手起步';
    let progressToNextPct = 20;

    if (ratio < t1) {
      tierLabel = '新手起步';
      progressToNextPct = Math.max(8, Math.min(99, Math.round((ratio / t1) * 100)));
    } else if (ratio < t2) {
      tierLabel = '进阶稳固';
      progressToNextPct = Math.max(8, Math.min(99, Math.round(((ratio - t1) / (t2 - t1)) * 100)));
    } else if (ratio < t3) {
      tierLabel = '中阶力量';
      progressToNextPct = Math.max(8, Math.min(99, Math.round(((ratio - t2) / (t3 - t2)) * 100)));
    } else if (ratio < t4) {
      tierLabel = '高阶强者';
      progressToNextPct = Math.max(8, Math.min(99, Math.round(((ratio - t3) / (t4 - t3)) * 100)));
    } else {
      tierLabel = '精英水平';
      progressToNextPct = 100;
    }

    list.push({
      exercise: ex,
      est1RM,
      ratioToBW: ratio,
      tierLabel,
      progressToNextPct,
    });
  }

  return list.sort((a, b) => b.est1RM - a.est1RM);
}

/** 计算近 7 天 / 28 天肌群容量均衡度（推拉比、上下肢比） */
export interface VolumeBalanceReport {
  pushSets: number;
  pullSets: number;
  lowerSets: number;
  coreSets: number;
  pullToPushRatio: number;
  balanceTip: string;
  muscleSetMap: Partial<Record<MuscleGroup, number>>;
}

export function analyzeVolumeBalance(
  logs: WorkoutSessionLog[],
  daysWindow = 14
): VolumeBalanceReport {
  const cutoff = Date.now() - daysWindow * 24 * 60 * 60 * 1000;
  let pushSets = 0;
  let pullSets = 0;
  let lowerSets = 0;
  let coreSets = 0;
  const muscleSetMap: Partial<Record<MuscleGroup, number>> = {};

  for (const log of logs) {
    if (new Date(log.date).getTime() < cutoff) continue;
    for (const exLog of log.exercises) {
      const def = getExerciseById(exLog.exerciseId);
      const count = exLog.sets.filter((s) => s.completed && s.tag !== 'W').length;
      if (count === 0) continue;
      muscleSetMap[def.primaryMuscle] = (muscleSetMap[def.primaryMuscle] ?? 0) + count;

      if (def.primaryMuscle === 'chest' || def.primaryMuscle === 'front_delts' || def.primaryMuscle === 'triceps') {
        pushSets += count;
      } else if (def.primaryMuscle === 'upper_back' || def.primaryMuscle === 'lats' || def.primaryMuscle === 'rear_delts' || def.primaryMuscle === 'biceps') {
        pullSets += count;
      } else if (def.primaryMuscle === 'quads' || def.primaryMuscle === 'hamstrings' || def.primaryMuscle === 'glutes') {
        lowerSets += count;
      } else {
        coreSets += count;
      }
    }
  }

  const pullToPushRatio = pushSets > 0 ? Math.round((pullSets / pushSets) * 100) / 100 : pullSets > 0 ? 1.5 : 1;

  let balanceTip = '推/拉与上下肢刺激均衡，保持当前节奏即可。';
  if (pushSets > 0 && pullToPushRatio < 0.9) {
    balanceTip = '近两周“推”多于“拉”，易加重圆肩；建议增加划船与面拉组数。';
  } else if (pullToPushRatio >= 1.15) {
    balanceTip = '背部拉类组数充足（拉:推 ≥ 1.15），非常有利于挺拔体态与肩峰保护！';
  } else if (lowerSets < (pushSets + pullSets) * 0.25 && pushSets + pullSets > 6) {
    balanceTip = '下肢与臀部容量偏少，建议保持每周至少 1–2 次臀腿训练。';
  }

  return {
    pushSets,
    pullSets,
    lowerSets,
    coreSets,
    pullToPushRatio,
    balanceTip,
    muscleSetMap,
  };
}

/** 趣味容量等值换算（借鉴 Hevy 战报卡） */
export function formatVolumeFunEquivalence(volumeKg: number): string {
  if (volumeKg <= 0) return '完成一次高质量自重激活训练';
  if (volumeKg < 1500) {
    const pandas = Math.max(1, Math.round(volumeKg / 100));
    return `约等于举起了 ${pandas} 只成年大熊猫`;
  }
  const cars = Math.max(0.5, Math.round((volumeKg / 1400) * 10) / 10);
  return `相当于累计举起 ${cars} 辆家用小轿车`;
}
