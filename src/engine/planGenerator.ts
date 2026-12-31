import { EXERCISES, getExerciseById } from '../data/exercises';
import {
  BodyIssueId,
  EquipmentType,
  Exercise,
  MuscleGroup,
  PlannedExercise,
  PlannedSet,
  TrainingPlan,
  UserProfile,
  WorkoutDayPlan,
} from '../types/fitness';

const SCENE_EQUIPMENT: Record<UserProfile['scene'], EquipmentType[]> = {
  home_bodyweight: ['bodyweight', 'band'],
  home_dumbbell: ['bodyweight', 'band', 'dumbbell'],
  commercial_gym: ['bodyweight', 'band', 'dumbbell', 'barbell', 'cable_machine'],
};

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 根据用户器械与身体问题，检查某个动作是否触发关节风险并返回安全替代动作 */
export function resolveSafeExercise(
  exerciseId: string,
  activeIssues: BodyIssueId[],
  scene: UserProfile['scene'],
  jointShieldEnabled: boolean
): { exercise: Exercise; swappedReason?: string } {
  const allowedEquip = SCENE_EQUIPMENT[scene];
  const original = getExerciseById(exerciseId);

  const hasRisk =
    jointShieldEnabled &&
    !!original.riskForIssues?.some((issue) => activeIssues.includes(issue));
  const equipMissing = !allowedEquip.includes(original.equipment);

  if (!hasRisk && !equipMissing) {
    return { exercise: original };
  }

  // 先在预定义 safeAlternatives 里寻找匹配当前器械且无风险的动作
  for (const altId of original.safeAlternatives ?? []) {
    const alt = getExerciseById(altId);
    const altRisk =
      jointShieldEnabled &&
      !!alt.riskForIssues?.some((issue) => activeIssues.includes(issue));
    if (!altRisk && allowedEquip.includes(alt.equipment)) {
      return {
        exercise: alt,
        swappedReason: hasRisk
          ? `关节护盾已将「${original.name}」替换为低风险动作`
          : `已按当前器械条件从「${original.name}」自动匹配`,
      };
    }
  }

  // 退而在同主肌群中找最安全的可用动作
  const fallback = EXERCISES.find((ex) => {
    if (ex.primaryMuscle !== original.primaryMuscle) return false;
    if (!allowedEquip.includes(ex.equipment)) return false;
    const risk =
      jointShieldEnabled &&
      !!ex.riskForIssues?.some((issue) => activeIssues.includes(issue));
    return !risk;
  });

  if (fallback) {
    return {
      exercise: fallback,
      swappedReason: hasRisk
        ? `关节护盾已将「${original.name}」替换为护关节动作`
        : `已按当前器械条件自动替换`,
    };
  }

  return { exercise: original };
}

/** 器械被占或临时不适时，一键获取智能替代动作列表（借鉴 Fitbod） */
export function getSmartAlternatives(
  exerciseId: string,
  activeIssues: BodyIssueId[],
  scene: UserProfile['scene']
): { exercise: Exercise; matchTag: string; isJointSafe: boolean }[] {
  const current = getExerciseById(exerciseId);
  const allowedEquip = SCENE_EQUIPMENT[scene];
  const candidates = EXERCISES.filter((ex) => ex.id !== current.id);

  const scored = candidates
    .map((ex) => {
      let score = 0;
      const isJointSafe = !ex.riskForIssues?.some((i) => activeIssues.includes(i));
      const helpsUser = !!ex.helpsIssues?.some((i) => activeIssues.includes(i));
      const samePrimary = ex.primaryMuscle === current.primaryMuscle;
      const isDirectAlt = current.safeAlternatives?.includes(ex.id);
      const equipOk = allowedEquip.includes(ex.equipment);

      if (isDirectAlt) score += 50;
      if (samePrimary) score += 35;
      if (ex.secondaryMuscles.includes(current.primaryMuscle)) score += 12;
      if (isJointSafe) score += 20;
      if (helpsUser) score += 18;
      if (equipOk) score += 15;

      let matchTag = samePrimary ? '同靶向肌群' : '协同肌群替代';
      if (helpsUser && isJointSafe) matchTag = '护关节优先推荐';
      else if (isDirectAlt) matchTag = '精准无痛替代';

      return { exercise: ex, score, matchTag, isJointSafe };
    })
    .filter((item) => item.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return scored;
}

function estimateStartingWeight(ex: Exercise, profile: UserProfile): number {
  if (ex.isBodyweight) return 0;
  const levelFactor =
    profile.experience === 'beginner'
      ? 0.55
      : profile.experience === 'intermediate'
        ? 0.85
        : 1.15;
  const bw = profile.bodyWeightKg || 68;

  if (ex.isBarbell) {
    if (ex.primaryMuscle === 'quads') return Math.round((bw * 0.9 * levelFactor) / 2.5) * 2.5;
    if (ex.primaryMuscle === 'hamstrings') return Math.round((bw * 1.0 * levelFactor) / 2.5) * 2.5;
    if (ex.primaryMuscle === 'chest') return Math.round((bw * 0.7 * levelFactor) / 2.5) * 2.5;
    return Math.round((bw * 0.45 * levelFactor) / 2.5) * 2.5;
  }
  if (ex.equipment === 'cable_machine') {
    if (ex.primaryMuscle === 'lats' || ex.primaryMuscle === 'upper_back') {
      return Math.round((bw * 0.65 * levelFactor) / 2.5) * 2.5;
    }
    if (ex.category === 'rehab' || ex.category === 'isolation') {
      return Math.max(10, Math.round((bw * 0.25 * levelFactor) / 2.5) * 2.5);
    }
    return Math.round((bw * 0.5 * levelFactor) / 2.5) * 2.5;
  }
  // 哑铃单只估算
  if (ex.category === 'isolation') return Math.max(4, Math.round((bw * 0.12 * levelFactor) / 2) * 2);
  return Math.max(8, Math.round((bw * 0.25 * levelFactor) / 2) * 2);
}

function buildPlannedExercise(
  rawId: string,
  profile: UserProfile,
  jointShieldEnabled: boolean,
  setsCount: number,
  targetReps: number,
  supersetGroup?: string
): PlannedExercise {
  const { exercise, swappedReason } = resolveSafeExercise(
    rawId,
    profile.activeIssues,
    profile.scene,
    jointShieldEnabled
  );
  const weight = estimateStartingWeight(exercise, profile);
  const sets: PlannedSet[] = Array.from({ length: setsCount }, (_, idx) => ({
    id: makeId('set'),
    tag: 'N',
    targetWeight: weight,
    targetReps: exercise.id === 'wall_sit_iso' || exercise.id === 'side_plank' ? 35 : targetReps,
    weight,
    reps: exercise.id === 'wall_sit_iso' || exercise.id === 'side_plank' ? 35 : targetReps,
    rir: idx === setsCount - 1 ? 1 : 2,
    completed: false,
  }));

  return {
    id: makeId('pe'),
    exerciseId: exercise.id,
    sets,
    restSec: exercise.defaultRestSec,
    supersetGroup,
    swappedReason,
  };
}

/** 根据 30 秒新手问卷自动生成结构化周计划 */
export function generatePersonalizedPlan(
  profile: UserProfile,
  jointShieldEnabled = true
): TrainingPlan {
  const setsBase = profile.experience === 'beginner' ? 3 : profile.experience === 'intermediate' ? 3 : 4;
  const repsBase =
    profile.goal === 'strength'
      ? 6
      : profile.goal === 'fat_loss'
        ? 12
        : profile.goal === 'posture_rehab'
          ? 12
          : 10;

  const issueHint =
    profile.activeIssues.length > 0 ? ' · 护关节体态优化' : ' · 科学均衡';

  const daysPerWeek = profile.daysPerWeek;
  let splitType: TrainingPlan['splitType'] = 'full_body_3';
  let name = `全身均衡 ${daysPerWeek} 练${issueHint}`;
  const days: WorkoutDayPlan[] = [];

  if (profile.goal === 'posture_rehab' || daysPerWeek <= 3) {
    splitType = profile.goal === 'posture_rehab' ? 'rehab_flow_3' : 'full_body_3';
    name =
      profile.goal === 'posture_rehab'
        ? `体态重塑与无痛强化 ${daysPerWeek} 练`
        : `新手全身高效 ${daysPerWeek} 练${issueHint}`;

    const dayConfigs = [
      {
        dayOfWeek: 1,
        title: '全身基础 A（推拉平衡 + 核心）',
        focusLabel: '上背激活 · 护肩推胸 · 臀腿基础',
        rawIds: ['chest_supported_row', 'db_incline_press', 'box_goblet_squat', 'face_pull', 'dead_bug'],
      },
      {
        dayOfWeek: 3,
        title: '全身基础 B（后链与体态矫正）',
        focusLabel: '髋铰链 · 臀部主导 · 肩袖稳定',
        rawIds: ['db_rdl', 'lat_pulldown', 'glute_bridge', 'landmine_press', 'bird_dog'],
      },
      {
        dayOfWeek: 5,
        title: '全身综合 C（核心耐力与上肢塑形）',
        focusLabel: '复合控制 · 拮抗超级组 · 侧链稳定',
        rawIds: ['barbell_back_squat', 'seated_cable_row', 'db_floor_press', 'db_lateral_raise', 'side_plank'],
      },
    ];

    dayConfigs.slice(0, Math.max(2, Math.min(3, daysPerWeek))).forEach((cfg, idx) => {
      const exercises = cfg.rawIds.map((id, exIdx) =>
        buildPlannedExercise(
          id,
          profile,
          jointShieldEnabled,
          exIdx >= 3 ? Math.max(2, setsBase - 1) : setsBase,
          exIdx >= 3 ? Math.max(12, repsBase) : repsBase,
          exIdx === 3 || exIdx === 4 ? undefined : undefined
        )
      );
      days.push({
        id: `gen-day-${idx + 1}`,
        dayOfWeek: cfg.dayOfWeek,
        title: cfg.title,
        focusLabel: cfg.focusLabel,
        estimatedMin: profile.sessionMinutes,
        exercises,
      });
    });

    days.push({
      id: 'gen-day-rest',
      dayOfWeek: 6,
      title: '主动恢复日 · 5 分钟体态流',
      focusLabel: '活动度拉伸 · 神经降频恢复',
      estimatedMin: 12,
      isRestDay: true,
      exercises: [],
    });
  } else {
    splitType = daysPerWeek >= 5 ? 'ppl_5' : 'upper_lower_4';
    name =
      daysPerWeek >= 5
        ? `推拉腿进阶 ${daysPerWeek} 练${issueHint}`
        : `上下肢分化 4 练${issueHint}`;

    const configs = [
      {
        dayOfWeek: 1,
        title: '上肢推拉均衡 A（护肩强背）',
        focusLabel: '背部优先 · 上斜推胸 · 超级组',
        rawIds: ['chest_supported_row', 'db_incline_press', 'lat_pulldown', 'face_pull', 'dead_bug'],
        supersetIdx: [2, 3],
      },
      {
        dayOfWeek: 2,
        title: '下肢臀腿强化 A（股四 + 臀桥）',
        focusLabel: '箱式深蹲 · 髋铰链 · 脊柱稳定',
        rawIds: ['box_goblet_squat', 'db_rdl', 'glute_bridge', 'bird_dog'],
        supersetIdx: [],
      },
      {
        dayOfWeek: 4,
        title: '上肢力量与手臂 B',
        focusLabel: '复合卧推 · 划船 · 手臂超级组',
        rawIds: ['barbell_bench_press', 'seated_cable_row', 'db_lateral_raise', 'db_hammer_curl', 'cable_tricep_pushdown'],
        supersetIdx: [3, 4],
      },
      {
        dayOfWeek: 5,
        title: '下肢后链与核心 B',
        focusLabel: '下肢力量 · 后链强化 · 侧桥稳定',
        rawIds: ['barbell_back_squat', 'db_rdl', 'glute_bridge', 'side_plank'],
        supersetIdx: [],
      },
    ];

    if (daysPerWeek >= 5) {
      configs.push({
        dayOfWeek: 6,
        title: '弱项补强与体态雕刻日',
        focusLabel: '肩后束 · 上背 · 核心稳定',
        rawIds: ['face_pull', 'landmine_press', 'inverted_row', 'dead_bug'],
        supersetIdx: [0, 1],
      });
    }

    configs.forEach((cfg, idx) => {
      const exercises = cfg.rawIds.map((id, exIdx) =>
        buildPlannedExercise(
          id,
          profile,
          jointShieldEnabled,
          exIdx >= cfg.rawIds.length - 1 ? Math.max(2, setsBase - 1) : setsBase,
          repsBase,
          cfg.supersetIdx.includes(exIdx) ? String.fromCharCode(65 + idx) : undefined
        )
      );
      days.push({
        id: `gen-day-${idx + 1}`,
        dayOfWeek: cfg.dayOfWeek,
        title: cfg.title,
        focusLabel: cfg.focusLabel,
        estimatedMin: profile.sessionMinutes,
        exercises,
      });
    });

    days.splice(2, 0, {
      id: 'gen-day-rest',
      dayOfWeek: 3,
      title: '周中主动恢复日 · 关节灵活性',
      focusLabel: '激活松解 · 恢复肌群糖原',
      estimatedMin: 10,
      isRestDay: true,
      exercises: [],
    });
  }

  return {
    id: makeId('plan'),
    name,
    splitType,
    weekNumber: 1,
    isDeloadWeek: false,
    createdAt: new Date().toISOString(),
    days,
  };
}

/** 借鉴 Fitbod：根据当前恢复百分比最高的“满血肌群”生成即时推荐课表 */
export function generateFreshMuscleWorkout(
  freshMuscles: MuscleGroup[],
  profile: UserProfile,
  jointShieldEnabled: boolean
): WorkoutDayPlan {
  const allowedEquip = SCENE_EQUIPMENT[profile.scene];
  const pickedIds: string[] = [];

  for (const muscle of freshMuscles.slice(0, 4)) {
    const match = EXERCISES.find((ex) => {
      if (pickedIds.includes(ex.id)) return false;
      if (ex.primaryMuscle !== muscle) return false;
      if (!allowedEquip.includes(ex.equipment)) return false;
      if (jointShieldEnabled && ex.riskForIssues?.some((i) => profile.activeIssues.includes(i))) {
        return false;
      }
      return true;
    });
    if (match) pickedIds.push(match.id);
  }

  if (!pickedIds.includes('dead_bug')) pickedIds.push('dead_bug');

  const exercises = pickedIds.map((id) =>
    buildPlannedExercise(id, profile, jointShieldEnabled, 3, 10)
  );

  return {
    id: makeId('fresh-day'),
    dayOfWeek: new Date().getDay() === 0 ? 7 : new Date().getDay(),
    title: '满血肌群智能加练（恢复引擎生成）',
    focusLabel: '避开疲劳部位 · 精准刺激满血肌群',
    estimatedMin: 35,
    exercises,
  };
}
