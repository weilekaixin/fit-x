/* ============================================================
 * 领域类型 —— 与设计系统 api/types.ts 对齐（后端权威，前端只读展示）
 * 营养单位：kcal / g；训练重量 kg，totalVolume = Σ(weight×reps)。
 * ============================================================ */

export type Gender = 'male' | 'female' | 'other'
export type Goal = 'lose' | 'keep' | 'gain'
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type BodyPart = '胸' | '背' | '腿' | '肩' | '手臂' | '核心' | '有氧'

export interface NutritionTarget { kcal: number; carbG: number; proteinG: number; fatG: number; isCustom?: boolean }
export interface Nutrition { kcal: number; carbG: number; proteinG: number; fatG: number }

export interface User {
  id: string
  nickname: string
  avatarUrl?: string
  gender?: Gender
  heightCm?: number
  weightKg?: number
  goal?: Goal
  target: NutritionTarget
  hasPassword?: boolean   // 是否已设账号密码（微信登录后可补绑）
  boundWechat?: boolean
}

export interface Food {
  id: string
  name: string
  brand?: string
  category: string
  basis: 'per100g' | 'perServing'
  nutrition: Nutrition
  defaultServingG?: number
  imageUrl?: string
  source: 'system' | 'custom' | 'ai' | 'scan'
}

export interface DietLog {
  id: string
  date: string
  recordedAt: string
  mealType: MealType
  foodId: string
  foodName: string       // 冗余快照
  grams: number
  nutrition: Nutrition   // 后端算好
}

export interface Exercise {
  id: string
  name: string
  part: BodyPart
  type: 'strength' | 'cardio'
  met?: number
  isSystem: boolean
}

export interface StrengthSet { weight: number; reps: number }
export interface TrainingLog {
  id: string
  date: string
  recordedAt: string
  exerciseId: string
  exerciseName: string   // 快照
  part: BodyPart
  sets?: StrengthSet[]
  cardio?: { durationMin: number; distanceKm?: number }
  totalVolume: number
  totalReps?: number
  estKcal?: number
  isPr?: boolean
}

/** 首页混合流：饮食/训练归一化条目 */
export interface JournalItem {
  id: string
  kind: 'diet' | 'training'
  recordedAt: string
  title: string
  diet?: DietLog
  training?: TrainingLog
}

export interface DailySummary {
  date: string
  kcalIn: number
  target: number
  macros: Nutrition
  trainingVolume: number
  trainingDurationMin: number
  estKcalBurn: number
  parts: BodyPart[]
}

/* ---- 小队 ---- */
export interface Team {
  id: string
  name: string
  inviteCode: string     // 8 位小队号
  description?: string
  memberCount: number
  todayCheckedCount: number
  dayIndex?: number
}
export interface TeamMember {
  userId: string
  nickname: string
  avatarUrl?: string
  streakDays: number
  todayChecked: boolean
  online?: boolean
}
export interface TeamFeedItem {
  id: string
  type: 'diet' | 'training' | 'checkin' | 'pr'
  userId: string
  nickname: string
  text: string
  meta?: string
  createdAt: string
  likeCount: number
  liked: boolean
  isPr?: boolean
}
export interface CheckIn { teamId: string; userId: string; date: string; streakDays: number }

/* ---- 计划 ---- */
export type PlanOwnership = 'system' | 'community' | 'custom'
export interface TrainingDay { name: string; parts: BodyPart[] }
export interface TrainingPlan {
  id: string
  name: string
  split: string
  days: TrainingDay[]
  ownership: PlanOwnership
  sharedToCommunity?: boolean
  author?: string
}
export type DietMode = '均衡' | '碳循环' | '16+8' | '自定义'
export interface DietPlan {
  id: string
  name: string
  mode: DietMode
  ownership: PlanOwnership
  target?: NutritionTarget
  cycle?: Array<{ label: string; kcal: number; carb: number; protein: number; fat: number; days: string[] }>
  eatingWindow?: { start: string; end: string }
  meals?: Array<{ key: string; emoji: string; foods: string[]; kcal: number }>
  sharedToCommunity?: boolean
  author?: string
}
export interface TodayPlanTarget { date: string; target: NutritionTarget; recommendedParts?: BodyPart[]; planName?: string }
export interface UserActivePlans { activeTrainingPlanId?: string; activeDietPlanId?: string }

export interface AuthResult { token: string; user: User }
