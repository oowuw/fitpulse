import { PlannedSet } from '../types/fitness';

export interface PlateItem {
  weightKg: number;
  countPerSide: number;
  color: string;
  heightPct: number;
}

export interface PlateCalculationResult {
  targetWeightKg: number;
  barWeightKg: number;
  achievableWeightKg: number;
  perSideKg: number;
  platesPerSide: PlateItem[];
  remainderKg: number;
}

const STANDARD_PLATES: { weightKg: number; color: string; heightPct: number }[] = [
  { weightKg: 25, color: '#dc2626', heightPct: 100 },
  { weightKg: 20, color: '#2563eb', heightPct: 96 },
  { weightKg: 15, color: '#eab308', heightPct: 86 },
  { weightKg: 10, color: '#16a34a', heightPct: 76 },
  { weightKg: 5, color: '#64748b', heightPct: 62 },
  { weightKg: 2.5, color: '#1e293b', heightPct: 50 },
  { weightKg: 1.25, color: '#94a3b8', heightPct: 40 },
];

/**
 * 借鉴 Strong / Hevy / Fitbod 杠铃配重片可视化计算器：
 * 计算每侧需要装配的竞技标准杠铃片组合。
 */
export function calculateBarbellPlates(
  targetWeightKg: number,
  barWeightKg = 20
): PlateCalculationResult {
  const safeTarget = Math.max(barWeightKg, targetWeightKg);
  let remainingPerSide = (safeTarget - barWeightKg) / 2;
  const platesPerSide: PlateItem[] = [];

  for (const plate of STANDARD_PLATES) {
    if (remainingPerSide >= plate.weightKg - 0.001) {
      const count = Math.floor((remainingPerSide + 0.001) / plate.weightKg);
      if (count > 0) {
        platesPerSide.push({
          weightKg: plate.weightKg,
          countPerSide: count,
          color: plate.color,
          heightPct: plate.heightPct,
        });
        remainingPerSide = Math.round((remainingPerSide - count * plate.weightKg) * 100) / 100;
      }
    }
  }

  const loadedPerSide = platesPerSide.reduce(
    (sum, p) => sum + p.weightKg * p.countPerSide,
    0
  );
  const achievableWeightKg = Math.round((barWeightKg + loadedPerSide * 2) * 100) / 100;

  return {
    targetWeightKg: safeTarget,
    barWeightKg,
    achievableWeightKg,
    perSideKg: loadedPerSide,
    platesPerSide,
    remainderKg: Math.round(remainingPerSide * 2 * 100) / 100,
  };
}

/**
 * 借鉴 Alpha Progression / 训记：
 * 根据首个正式组重量自动生成阶梯式热身组（标记为 W，隔离于正式容量之外）。
 */
export function generateWarmupSets(
  workingWeightKg: number,
  isBarbell = false
): PlannedSet[] {
  const baseMin = isBarbell ? 20 : 4;
  if (workingWeightKg <= baseMin) {
    return [
      {
        id: `wu-${Date.now()}-1`,
        tag: 'W',
        targetWeight: workingWeightKg,
        targetReps: 8,
        weight: workingWeightKg,
        reps: 8,
        rir: 5,
        completed: false,
      },
    ];
  }

  const roundStep = isBarbell ? 2.5 : 2;
  const roundWeight = (val: number) =>
    Math.max(baseMin, Math.round(val / roundStep) * roundStep);

  const steps =
    workingWeightKg >= 60
      ? [
          { pct: 0.5, reps: 8 },
          { pct: 0.7, reps: 4 },
          { pct: 0.85, reps: 2 },
        ]
      : [
          { pct: 0.55, reps: 8 },
          { pct: 0.8, reps: 4 },
        ];

  const seen = new Set<number>();
  const result: PlannedSet[] = [];

  steps.forEach((step, idx) => {
    const w = roundWeight(workingWeightKg * step.pct);
    if (w < workingWeightKg && !seen.has(w)) {
      seen.add(w);
      result.push({
        id: `wu-${Date.now()}-${idx}`,
        tag: 'W',
        targetWeight: w,
        targetReps: step.reps,
        weight: w,
        reps: step.reps,
        rir: 5,
        completed: false,
      });
    }
  });

  return result;
}
