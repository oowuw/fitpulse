import { AppState, PluginId, PluginState } from '../types/fitness';

function daysAgoIso(daysAgo: number, hour = 19): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

function daysAgoDateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const DEFAULT_PLUGINS: Record<PluginId, PluginState> = {
  muscle_recovery: { enabled: true },
  plate_calculator: { enabled: true, config: { barWeightKg: 20 } },
  warmup_generator: { enabled: true },
  autoregulation: { enabled: true },
  joint_shield: { enabled: true },
  mobility_coach: { enabled: true },
  superset_timer: { enabled: true, config: { sound: true, vibrate: true } },
  data_backup: { enabled: true },
};

export function createSeedState(): AppState {
  const todayDow = new Date().getDay() === 0 ? 7 : new Date().getDay();

  return {
    version: 1,
    profile: {
      name: '林远',
      bodyWeightKg: 70,
      goal: 'hypertrophy',
      experience: 'intermediate',
      scene: 'commercial_gym',
      daysPerWeek: 4,
      sessionMinutes: 50,
      activeIssues: ['rounded_shoulders', 'lower_back_ache'],
      onboardingCompleted: true,
    },
    plan: {
      id: 'plan-upper-lower-4',
      name: '上下肢 4 练 · 护腰抗圆肩均衡版',
      splitType: 'upper_lower_4',
      weekNumber: 5,
      isDeloadWeek: false,
      createdAt: daysAgoIso(28, 9),
      days: [
        {
          id: 'day-1',
          dayOfWeek: todayDow,
          title: '上肢推拉均衡 A（体态护肩）',
          focusLabel: '上背强化 · 护肩推胸 · 拮抗超级组',
          estimatedMin: 48,
          exercises: [
            {
              id: 'pe-1',
              exerciseId: 'chest_supported_row',
              restSec: 90,
              notes: '胸部贴稳斜凳卸载腰压，重点收缩菱形肌改善圆肩',
              sets: [
                { id: 's1', tag: 'N', targetWeight: 22, targetReps: 10, weight: 22, reps: 10, rir: 2, completed: false },
                { id: 's2', tag: 'N', targetWeight: 22, targetReps: 10, weight: 22, reps: 10, rir: 2, completed: false },
                { id: 's3', tag: 'N', targetWeight: 24, targetReps: 8, weight: 24, reps: 8, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-2',
              exerciseId: 'db_incline_press',
              restSec: 90,
              notes: '30° 上斜哑铃推举，避开杠铃平推对圆肩前囊牵拉',
              swappedReason: '已由关节护盾从「杠铃平板卧推」智能优化',
              sets: [
                { id: 's4', tag: 'N', targetWeight: 20, targetReps: 10, weight: 20, reps: 10, rir: 2, completed: false },
                { id: 's5', tag: 'N', targetWeight: 20, targetReps: 10, weight: 20, reps: 10, rir: 2, completed: false },
                { id: 's6', tag: 'N', targetWeight: 22, targetReps: 8, weight: 22, reps: 8, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-3',
              exerciseId: 'lat_pulldown',
              restSec: 75,
              supersetGroup: 'A',
              notes: '与面拉组成超级组 A，先下拉再做面拉',
              sets: [
                { id: 's7', tag: 'N', targetWeight: 50, targetReps: 10, weight: 50, reps: 10, rir: 2, completed: false },
                { id: 's8', tag: 'N', targetWeight: 50, targetReps: 10, weight: 50, reps: 10, rir: 2, completed: false },
                { id: 's9', tag: 'N', targetWeight: 55, targetReps: 8, weight: 55, reps: 8, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-4',
              exerciseId: 'face_pull',
              restSec: 60,
              supersetGroup: 'A',
              notes: '超级组 A：末端大拇指朝后外旋停顿 1 秒',
              sets: [
                { id: 's10', tag: 'N', targetWeight: 17.5, targetReps: 15, weight: 17.5, reps: 15, rir: 2, completed: false },
                { id: 's11', tag: 'N', targetWeight: 17.5, targetReps: 15, weight: 17.5, reps: 15, rir: 2, completed: false },
                { id: 's12', tag: 'N', targetWeight: 17.5, targetReps: 15, weight: 17.5, reps: 15, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-5',
              exerciseId: 'dead_bug',
              restSec: 45,
              notes: '训尾深层核心稳定，保护腰椎中立',
              sets: [
                { id: 's13', tag: 'N', targetWeight: 0, targetReps: 12, weight: 0, reps: 12, rir: 2, completed: false },
                { id: 's14', tag: 'N', targetWeight: 0, targetReps: 12, weight: 0, reps: 12, rir: 2, completed: false },
              ],
            },
          ],
        },
        {
          id: 'day-2',
          dayOfWeek: (todayDow % 7) + 1,
          title: '下肢臀腿强化 A（护腰护膝）',
          focusLabel: '髋铰链 · 臀部主导 · 核心抗伸展',
          estimatedMin: 45,
          exercises: [
            {
              id: 'pe-21',
              exerciseId: 'box_goblet_squat',
              restSec: 90,
              sets: [
                { id: 's21', tag: 'N', targetWeight: 24, targetReps: 10, weight: 24, reps: 10, rir: 2, completed: false },
                { id: 's22', tag: 'N', targetWeight: 24, targetReps: 10, weight: 24, reps: 10, rir: 2, completed: false },
                { id: 's23', tag: 'N', targetWeight: 28, targetReps: 8, weight: 28, reps: 8, rir: 2, completed: false },
              ],
            },
            {
              id: 'pe-22',
              exerciseId: 'db_rdl',
              restSec: 90,
              sets: [
                { id: 's24', tag: 'N', targetWeight: 24, targetReps: 10, weight: 24, reps: 10, rir: 2, completed: false },
                { id: 's25', tag: 'N', targetWeight: 24, targetReps: 10, weight: 24, reps: 10, rir: 2, completed: false },
                { id: 's26', tag: 'N', targetWeight: 26, targetReps: 10, weight: 26, reps: 10, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-23',
              exerciseId: 'glute_bridge',
              restSec: 75,
              sets: [
                { id: 's27', tag: 'N', targetWeight: 30, targetReps: 12, weight: 30, reps: 12, rir: 2, completed: false },
                { id: 's28', tag: 'N', targetWeight: 30, targetReps: 12, weight: 30, reps: 12, rir: 2, completed: false },
                { id: 's29', tag: 'N', targetWeight: 35, targetReps: 12, weight: 35, reps: 12, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-24',
              exerciseId: 'bird_dog',
              restSec: 45,
              sets: [
                { id: 's30', tag: 'N', targetWeight: 0, targetReps: 10, weight: 0, reps: 10, rir: 2, completed: false },
                { id: 's31', tag: 'N', targetWeight: 0, targetReps: 10, weight: 0, reps: 10, rir: 2, completed: false },
              ],
            },
          ],
        },
        {
          id: 'day-3',
          dayOfWeek: ((todayDow + 1) % 7) + 1,
          title: '主动恢复日 · 5 分钟体态流',
          focusLabel: '胸椎灵活性 · 90/90 减压呼吸',
          estimatedMin: 12,
          isRestDay: true,
          exercises: [],
        },
        {
          id: 'day-4',
          dayOfWeek: ((todayDow + 2) % 7) + 1,
          title: '上肢力量与手臂 B（含杠铃测试）',
          focusLabel: '卧推进阶 · 坐姿划船 · 手臂超级组',
          estimatedMin: 50,
          exercises: [
            {
              id: 'pe-41',
              exerciseId: 'barbell_bench_press',
              restSec: 120,
              notes: '可使用配重片计算器与一键热身组',
              sets: [
                { id: 's41', tag: 'N', targetWeight: 65, targetReps: 6, weight: 65, reps: 6, rir: 2, completed: false },
                { id: 's42', tag: 'N', targetWeight: 65, targetReps: 6, weight: 65, reps: 6, rir: 2, completed: false },
                { id: 's43', tag: 'N', targetWeight: 67.5, targetReps: 5, weight: 67.5, reps: 5, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-42',
              exerciseId: 'seated_cable_row',
              restSec: 90,
              sets: [
                { id: 's44', tag: 'N', targetWeight: 52.5, targetReps: 10, weight: 52.5, reps: 10, rir: 2, completed: false },
                { id: 's45', tag: 'N', targetWeight: 52.5, targetReps: 10, weight: 52.5, reps: 10, rir: 2, completed: false },
                { id: 's46', tag: 'N', targetWeight: 55, targetReps: 10, weight: 55, reps: 10, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-43',
              exerciseId: 'db_lateral_raise',
              restSec: 60,
              sets: [
                { id: 's47', tag: 'N', targetWeight: 8, targetReps: 14, weight: 8, reps: 14, rir: 2, completed: false },
                { id: 's48', tag: 'N', targetWeight: 8, targetReps: 14, weight: 8, reps: 14, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-44',
              exerciseId: 'db_hammer_curl',
              restSec: 60,
              supersetGroup: 'B',
              sets: [
                { id: 's49', tag: 'N', targetWeight: 12, targetReps: 12, weight: 12, reps: 12, rir: 2, completed: false },
                { id: 's50', tag: 'N', targetWeight: 12, targetReps: 12, weight: 12, reps: 12, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-45',
              exerciseId: 'cable_tricep_pushdown',
              restSec: 60,
              supersetGroup: 'B',
              sets: [
                { id: 's51', tag: 'N', targetWeight: 22.5, targetReps: 12, weight: 22.5, reps: 12, rir: 2, completed: false },
                { id: 's52', tag: 'N', targetWeight: 22.5, targetReps: 12, weight: 22.5, reps: 12, rir: 1, completed: false },
              ],
            },
          ],
        },
        {
          id: 'day-5',
          dayOfWeek: ((todayDow + 4) % 7) + 1,
          title: '下肢与后链稳定 B',
          focusLabel: '股四头肌 · 臀腿后链 · 侧桥稳定',
          estimatedMin: 46,
          exercises: [
            {
              id: 'pe-51',
              exerciseId: 'barbell_back_squat',
              restSec: 150,
              sets: [
                { id: 's511', tag: 'N', targetWeight: 80, targetReps: 6, weight: 80, reps: 6, rir: 2, completed: false },
                { id: 's512', tag: 'N', targetWeight: 80, targetReps: 6, weight: 80, reps: 6, rir: 2, completed: false },
                { id: 's513', tag: 'N', targetWeight: 82.5, targetReps: 6, weight: 82.5, reps: 6, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-52',
              exerciseId: 'db_rdl',
              restSec: 90,
              sets: [
                { id: 's521', tag: 'N', targetWeight: 26, targetReps: 10, weight: 26, reps: 10, rir: 2, completed: false },
                { id: 's522', tag: 'N', targetWeight: 26, targetReps: 10, weight: 26, reps: 10, rir: 1, completed: false },
              ],
            },
            {
              id: 'pe-53',
              exerciseId: 'side_plank',
              restSec: 45,
              sets: [
                { id: 's531', tag: 'N', targetWeight: 0, targetReps: 40, weight: 0, reps: 40, rir: 2, completed: false },
                { id: 's532', tag: 'N', targetWeight: 0, targetReps: 40, weight: 0, reps: 40, rir: 2, completed: false },
              ],
            },
          ],
        },
      ],
    },
    logs: [
      {
        id: 'log-1',
        date: daysAgoIso(20),
        dayPlanId: 'day-4',
        title: '上肢力量与手臂 B',
        durationMin: 46,
        totalVolumeKg: 3580,
        totalEffectiveSets: 12,
        prHits: [],
        exercises: [
          {
            exerciseId: 'barbell_bench_press',
            sets: [
              { tag: 'W', weight: 40, reps: 8, rir: 5, completed: true },
              { tag: 'N', weight: 57.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 57.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 60, reps: 5, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'seated_cable_row',
            sets: [
              { tag: 'N', weight: 45, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 45, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 47.5, reps: 10, rir: 1, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 3, jointComfort: 'mild_tight', fatigue: 3, painArea: 'rounded_shoulders' },
      },
      {
        id: 'log-2',
        date: daysAgoIso(17),
        dayPlanId: 'day-5',
        title: '下肢与后链稳定 B',
        durationMin: 44,
        totalVolumeKg: 4120,
        totalEffectiveSets: 11,
        prHits: [],
        exercises: [
          {
            exerciseId: 'barbell_back_squat',
            sets: [
              { tag: 'W', weight: 45, reps: 8, rir: 5, completed: true },
              { tag: 'N', weight: 72.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 72.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 75, reps: 6, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'db_rdl',
            sets: [
              { tag: 'N', weight: 20, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 22, reps: 10, rir: 2, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 3, jointComfort: 'great', fatigue: 3 },
      },
      {
        id: 'log-3',
        date: daysAgoIso(13),
        dayPlanId: 'day-1',
        title: '上肢推拉均衡 A',
        durationMin: 49,
        totalVolumeKg: 4290,
        totalEffectiveSets: 14,
        prHits: [],
        exercises: [
          {
            exerciseId: 'chest_supported_row',
            sets: [
              { tag: 'N', weight: 20, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 20, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 22, reps: 8, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'db_incline_press',
            sets: [
              { tag: 'N', weight: 18, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 18, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 20, reps: 8, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'face_pull',
            sets: [
              { tag: 'N', weight: 15, reps: 15, rir: 2, completed: true },
              { tag: 'N', weight: 15, reps: 15, rir: 2, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 4, jointComfort: 'great', fatigue: 3 },
      },
      {
        id: 'log-4',
        date: daysAgoIso(9),
        dayPlanId: 'day-4',
        title: '上肢力量与手臂 B',
        durationMin: 51,
        totalVolumeKg: 4680,
        totalEffectiveSets: 13,
        prHits: [
          { exerciseId: 'barbell_bench_press', exerciseName: '杠铃平板卧推', newEst1RM: 75.8, previousEst1RM: 70 },
        ],
        exercises: [
          {
            exerciseId: 'barbell_bench_press',
            sets: [
              { tag: 'N', weight: 62.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 62.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 65, reps: 5, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'seated_cable_row',
            sets: [
              { tag: 'N', weight: 50, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 50, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 52.5, reps: 10, rir: 1, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 4, jointComfort: 'great', fatigue: 3 },
      },
      {
        id: 'log-5',
        date: daysAgoIso(5),
        dayPlanId: 'day-1',
        title: '上肢推拉均衡 A',
        durationMin: 47,
        totalVolumeKg: 4820,
        totalEffectiveSets: 14,
        prHits: [],
        exercises: [
          {
            exerciseId: 'chest_supported_row',
            sets: [
              { tag: 'N', weight: 22, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 22, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 22, reps: 10, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'db_incline_press',
            sets: [
              { tag: 'N', weight: 20, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 20, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 20, reps: 10, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'lat_pulldown',
            sets: [
              { tag: 'N', weight: 50, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 50, reps: 10, rir: 1, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 4, jointComfort: 'great', fatigue: 3 },
      },
      {
        id: 'log-6',
        date: daysAgoIso(2),
        dayPlanId: 'day-5',
        title: '下肢与后链稳定 B',
        durationMin: 52,
        totalVolumeKg: 5490,
        totalEffectiveSets: 14,
        prHits: [
          { exerciseId: 'barbell_back_squat', exerciseName: '杠铃高杠深蹲', newEst1RM: 96, previousEst1RM: 90 },
        ],
        exercises: [
          {
            exerciseId: 'barbell_back_squat',
            sets: [
              { tag: 'W', weight: 50, reps: 6, rir: 5, completed: true },
              { tag: 'N', weight: 77.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 77.5, reps: 6, rir: 2, completed: true },
              { tag: 'N', weight: 80, reps: 6, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'db_rdl',
            sets: [
              { tag: 'N', weight: 24, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 24, reps: 10, rir: 2, completed: true },
              { tag: 'N', weight: 26, reps: 10, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'glute_bridge',
            sets: [
              { tag: 'N', weight: 30, reps: 12, rir: 2, completed: true },
              { tag: 'N', weight: 35, reps: 12, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'dead_bug',
            sets: [
              { tag: 'N', weight: 0, reps: 12, rir: 2, completed: true },
              { tag: 'N', weight: 0, reps: 12, rir: 2, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 4, jointComfort: 'great', fatigue: 3 },
      },
      {
        id: 'log-7',
        date: daysAgoIso(1),
        dayPlanId: 'day-4',
        title: '上肢局部补充（核心与手臂）',
        durationMin: 28,
        totalVolumeKg: 1960,
        totalEffectiveSets: 8,
        prHits: [],
        exercises: [
          {
            exerciseId: 'db_hammer_curl',
            sets: [
              { tag: 'N', weight: 12, reps: 12, rir: 2, completed: true },
              { tag: 'N', weight: 12, reps: 12, rir: 1, completed: true },
              { tag: 'N', weight: 12, reps: 11, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'cable_tricep_pushdown',
            sets: [
              { tag: 'N', weight: 22.5, reps: 12, rir: 2, completed: true },
              { tag: 'N', weight: 22.5, reps: 12, rir: 1, completed: true },
              { tag: 'N', weight: 22.5, reps: 12, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'side_plank',
            sets: [
              { tag: 'N', weight: 0, reps: 40, rir: 2, completed: true },
              { tag: 'N', weight: 0, reps: 40, rir: 2, completed: true },
            ],
          },
        ],
        bioFeedback: { pump: 3, jointComfort: 'great', fatigue: 2 },
      },
    ],
    trackedIssues: [
      {
        issueId: 'rounded_shoulders',
        startedAt: daysAgoDateStr(28),
        targetScore: 1,
        checkIns: [
          { date: daysAgoDateStr(24), painScore: 6, stiffnessScore: 7, completedMicroRoutine: true, note: '久坐后斜方肌发紧' },
          { date: daysAgoDateStr(18), painScore: 5, stiffnessScore: 6, completedMicroRoutine: true, note: '坚持靠墙天使，上背发力感变强' },
          { date: daysAgoDateStr(11), painScore: 4, stiffnessScore: 5, completedMicroRoutine: true, note: '面拉后肩打开明显' },
          { date: daysAgoDateStr(4), painScore: 2, stiffnessScore: 3, completedMicroRoutine: true, note: '工作一下午肩颈基本不僵' },
        ],
      },
      {
        issueId: 'lower_back_ache',
        startedAt: daysAgoDateStr(28),
        targetScore: 1,
        checkIns: [
          { date: daysAgoDateStr(23), painScore: 6, stiffnessScore: 6, completedMicroRoutine: true, note: '久坐办公腰骶发酸' },
          { date: daysAgoDateStr(16), painScore: 4, stiffnessScore: 5, completedMicroRoutine: true, note: '把杠铃划船换成俯卧上斜划船后腰很轻松' },
          { date: daysAgoDateStr(8), painScore: 3, stiffnessScore: 4, completedMicroRoutine: true, note: '睡前 90/90 呼吸缓解显著' },
          { date: daysAgoDateStr(2), painScore: 2, stiffnessScore: 2, completedMicroRoutine: true, note: '练完下肢次日腰无明显酸痛' },
        ],
      },
    ],
    mobilityAssessments: [
      {
        id: 'mob-1',
        date: daysAgoDateStr(26),
        overallScore: 61,
        jointScores: {
          thoracic: 52,
          shoulder: 58,
          hip_flexor: 60,
          ankle: 72,
          core_control: 64,
          cervical: 60,
        },
      },
      {
        id: 'mob-2',
        date: daysAgoDateStr(5),
        overallScore: 76,
        jointScores: {
          thoracic: 74,
          shoulder: 76,
          hip_flexor: 72,
          ankle: 82,
          core_control: 80,
          cervical: 72,
        },
      },
    ],
    bodyMetrics: [
      { date: daysAgoDateStr(25), weightKg: 71.8, bodyFatPct: 19.6, restingHr: 68, waistCm: 83.5 },
      { date: daysAgoDateStr(18), weightKg: 71.2, bodyFatPct: 19.1, restingHr: 66, waistCm: 82.8 },
      { date: daysAgoDateStr(10), weightKg: 70.6, bodyFatPct: 18.5, restingHr: 64, waistCm: 81.9 },
      { date: daysAgoDateStr(2), weightKg: 70.0, bodyFatPct: 17.9, restingHr: 62, waistCm: 81.0 },
    ],
    plugins: DEFAULT_PLUGINS,
    completedRehabDates: [daysAgoDateStr(5), daysAgoDateStr(3), daysAgoDateStr(1)],
  };
}
