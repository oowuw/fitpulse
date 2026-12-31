export type MuscleGroup =
  | 'chest'
  | 'front_delts'
  | 'rear_delts'
  | 'upper_back'
  | 'lats'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'lower_back'
  | 'glutes'
  | 'quads'
  | 'hamstrings';

export type EquipmentType = 'bodyweight' | 'dumbbell' | 'barbell' | 'cable_machine' | 'band';

export type FitnessGoal = 'fat_loss' | 'hypertrophy' | 'strength' | 'posture_rehab';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type GymScene = 'home_bodyweight' | 'home_dumbbell' | 'commercial_gym';

export type BodyIssueId =
  | 'rounded_shoulders'
  | 'lower_back_ache'
  | 'anterior_pelvic_tilt'
  | 'knee_discomfort'
  | 'shoulder_impingement'
  | 'weak_core';

export type SetTag = 'W' | 'N' | 'D' | 'F'; // 热身 / 正式 / 递减 / 力竭

export type ColorSchemeMode = 'light' | 'dark' | 'light dark';

export type TabKey = 'today' | 'plan' | 'rehab' | 'progress';

export interface Exercise {
  id: string;
  name: string;
  englishName: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  category: 'compound' | 'isolation' | 'core' | 'rehab';
  difficulty: ExperienceLevel;
  defaultRestSec: number;
  isBarbell?: boolean;
  isBodyweight?: boolean;
  cues: string[];
  /** 对哪些身体问题存在高风险 */
  riskForIssues?: BodyIssueId[];
  /** 对哪些身体问题有直接改善帮助 */
  helpsIssues?: BodyIssueId[];
  /** 优先推荐的安全替代动作 ID */
  safeAlternatives?: string[];
  /** 力量段位换算基准（相对体重倍率：新手/进阶/中阶/精英） */
  strengthStandards?: [number, number, number, number];
}

export interface PlannedSet {
  id: string;
  tag: SetTag;
  targetWeight: number;
  targetReps: number;
  weight: number;
  reps: number;
  rir: number; // 保留次数 0-5 (等价 RPE 10-5)
  completed: boolean;
}

export interface PlannedExercise {
  id: string;
  exerciseId: string;
  sets: PlannedSet[];
  restSec: number;
  /** 相同 supersetGroup 的相邻动作组成超级组 */
  supersetGroup?: string;
  notes?: string;
  swappedReason?: string;
}

export interface WorkoutDayPlan {
  id: string;
  dayOfWeek: number; // 1(周一) - 7(周日)
  title: string;
  focusLabel: string;
  estimatedMin: number;
  isRestDay?: boolean;
  exercises: PlannedExercise[];
}

export interface TrainingPlan {
  id: string;
  name: string;
  splitType: 'full_body_3' | 'upper_lower_4' | 'ppl_5' | 'rehab_flow_3';
  weekNumber: number;
  isDeloadWeek: boolean;
  createdAt: string;
  days: WorkoutDayPlan[];
}

export interface BioFeedback {
  pump: 1 | 2 | 3 | 4; // 1几乎无感 -> 4极佳充血
  jointComfort: 'great' | 'mild_tight' | 'painful';
  fatigue: 1 | 2 | 3 | 4 | 5; // 1很轻松 -> 5非常疲惫
  painArea?: BodyIssueId | '';
  note?: string;
}

export interface LoggedExercise {
  exerciseId: string;
  supersetGroup?: string;
  sets: {
    tag: SetTag;
    weight: number;
    reps: number;
    rir: number;
    completed: boolean;
  }[];
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // ISO string
  dayPlanId: string;
  title: string;
  durationMin: number;
  totalVolumeKg: number; // 仅统计正式有效组(非 W)
  totalEffectiveSets: number;
  prHits: {
    exerciseId: string;
    exerciseName: string;
    newEst1RM: number;
    previousEst1RM: number;
  }[];
  exercises: LoggedExercise[];
  bioFeedback: BioFeedback;
}

export interface RehabExerciseStep {
  id: string;
  name: string;
  durationSec: number;
  repsLabel: string;
  breathCue: string;
  formCue: string;
  phase: 'activate' | 'daily_flow' | 'recover';
}

export interface BodyIssueDefinition {
  id: BodyIssueId;
  name: string;
  subtitle: string;
  symptoms: string[];
  selfCheckTip: string;
  recommendedExerciseIds: string[];
  avoidExerciseIds: string[];
  protocols: RehabExerciseStep[];
}

export interface IssueCheckIn {
  date: string; // YYYY-MM-DD
  painScore: number; // VAS 0(无不适) - 10(剧痛)
  stiffnessScore: number; // 0(灵活) - 10(僵硬)
  completedMicroRoutine: boolean;
  note?: string;
}

export interface TrackedBodyIssue {
  issueId: BodyIssueId;
  startedAt: string;
  targetScore: number;
  checkIns: IssueCheckIn[];
}

export type MobilityJointId =
  | 'thoracic'
  | 'shoulder'
  | 'hip_flexor'
  | 'ankle'
  | 'core_control'
  | 'cervical';

export interface MobilityAssessment {
  id: string;
  date: string;
  overallScore: number; // 0-100
  jointScores: Record<MobilityJointId, number>; // 0-100
}

export interface BodyMetricEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  restingHr?: number;
  waistCm?: number;
}

export interface UserProfile {
  name: string;
  bodyWeightKg: number;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  scene: GymScene;
  daysPerWeek: number;
  sessionMinutes: number;
  activeIssues: BodyIssueId[];
  onboardingCompleted: boolean;
}

export type PluginId =
  | 'muscle_recovery'
  | 'plate_calculator'
  | 'warmup_generator'
  | 'autoregulation'
  | 'joint_shield'
  | 'mobility_coach'
  | 'superset_timer'
  | 'data_backup';

export interface PluginState {
  enabled: boolean;
  config?: Record<string, number | boolean | string>;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  plan: TrainingPlan;
  logs: WorkoutSessionLog[];
  trackedIssues: TrackedBodyIssue[];
  mobilityAssessments: MobilityAssessment[];
  bodyMetrics: BodyMetricEntry[];
  plugins: Record<PluginId, PluginState>;
  completedRehabDates: string[]; // YYYY-MM-DD
}
