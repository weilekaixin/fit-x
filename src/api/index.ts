/* ============================================================
 * Fit API —— 前端调用层（TS）。函数名/路径与 设计系统 api/fit-api.js 契约一致。
 * 后端按 api/README.md + api/fit-api.js + api/plans-backend-spec.md 实现。
 * 用法：import { api } from '@/api'；await api.getJournal(date)
 * ============================================================ */
import { http } from '@/utils/request'
import type {
  AuthResult, User, Food, DietLog, Exercise, TrainingLog, StrengthSet,
  JournalItem, DailySummary, Team, TeamMember, TeamFeedItem, CheckIn,
  TrainingPlan, DietPlan, TodayPlanTarget, UserActivePlans, MealType, BodyPart
} from './types'

export const api = {
  /* ---- 1. 鉴权 / 档案 ---- */
  // 微信授权登录：code = uni.login() 临时凭证。首登自动建号。
  wechatLogin: (code: string) => http.post<AuthResult>('/auth/wechat', { code }),
  // 账号密码登录（微信非必须）。account = 手机号/邮箱。
  accountLogin: (account: string, password: string) => http.post<AuthResult>('/auth/login', { account, password }),
  register: (account: string, password: string) => http.post<AuthResult>('/auth/register', { account, password }),
  // 已登录用户把微信绑定到当前账号 / 或给微信账号补设密码。
  bindWechat: (code: string) => http.post<User>('/auth/bind-wechat', { code }),
  bindPassword: (account: string, password: string) => http.post<User>('/auth/bind-password', { account, password }),
  getProfile: () => http.get<User>('/profile'),
  updateProfile: (patch: Partial<User>) => http.put<User>('/profile', patch),

  /* ---- 2. 食物库 ---- */
  searchFoods: (params: { q?: string; category?: string; scope?: string; cursor?: string; limit?: number }) =>
    http.get<{ items: Food[]; nextCursor?: string }>('/foods', params),
  getFood: (id: string) => http.get<Food>(`/foods/${id}`),
  createFood: (food: Partial<Food>) => http.post<Food>('/foods', food),
  getMyFoods: () => http.get<{ groups: any[]; foods: Food[] }>('/foods/mine'),

  /* ---- 3. 饮食记录 ---- */
  listDietLogs: (date: string) => http.get<DietLog[]>('/diet-logs', { date }),
  addDietLog: (p: { foodId: string; grams: number; mealType: MealType; recordedAt?: string }) => http.post<DietLog>('/diet-logs', p),
  updateDietLog: (id: string, patch: Partial<DietLog>) => http.put<DietLog>(`/diet-logs/${id}`, patch),
  deleteDietLog: (id: string) => http.del<{ ok: true }>(`/diet-logs/${id}`),

  /* ---- 4. 动作库 ---- */
  listExercises: (params?: { part?: BodyPart; type?: string; q?: string }) => http.get<Exercise[]>('/exercises', params),
  createExercise: (ex: Partial<Exercise>) => http.post<Exercise>('/exercises', ex),

  /* ---- 5. 训练记录 ---- */
  listTrainingLogs: (date: string) => http.get<TrainingLog[]>('/training-logs', { date }),
  // 引导训练里「完成一组」即调它落库 —— 逐组保存，断开不丢。
  addTrainingLog: (p: { exerciseId: string; sets?: StrengthSet[]; cardio?: any; recordedAt?: string }) => http.post<TrainingLog>('/training-logs', p),
  updateTrainingLog: (id: string, patch: Partial<TrainingLog>) => http.put<TrainingLog>(`/training-logs/${id}`, patch),
  deleteTrainingLog: (id: string) => http.del<{ ok: true }>(`/training-logs/${id}`),

  /* ---- 6. 日志聚合（首页/历史）---- */
  getJournal: (date: string, kind: 'all' | 'diet' | 'training' = 'all') => http.get<{ summary: DailySummary; items: JournalItem[] }>('/journal', { date, kind }),
  getDailySummary: (date: string) => http.get<DailySummary>('/journal/summary', { date }),
  getHistory: (days = 7) => http.get<{ days: Array<{ date: string; weekday: string; summary: DailySummary; items: JournalItem[] }> }>('/journal/history', { days }),

  /* ---- 7. 小队 ---- */
  getMyTeams: () => http.get<Team[]>('/teams/mine'),
  createTeam: (team: { name: string; description?: string }) => http.post<Team>('/teams', team),   // 返回含 8 位 inviteCode
  joinTeam: (inviteCode: string) => http.post<Team>('/teams/join', { inviteCode }),
  getTeam: (id: string) => http.get<{ team: Team; members: TeamMember[] }>(`/teams/${id}`),
  getTeamFeed: (id: string, params?: { cursor?: string; limit?: number }) => http.get<{ items: TeamFeedItem[]; nextCursor?: string }>(`/teams/${id}/feed`, params),
  checkIn: (teamId: string) => http.post<CheckIn>(`/teams/${teamId}/checkin`),
  likeFeed: (teamId: string, itemId: string, liked: boolean) => http.post<{ likeCount: number; liked: boolean }>(`/teams/${teamId}/feed/${itemId}/like`, { liked }),
  nudgeMember: (teamId: string, userId: string) => http.post<{ ok: true }>(`/teams/${teamId}/nudge`, { userId }),
  getLeaderboard: (teamId: string, period: 'week' | 'month' = 'week') => http.get<Array<{ userId: string; nickname: string; avatarUrl?: string; streakDays: number; score: number; rank: number }>>(`/teams/${teamId}/leaderboard`, { period }),
  getJoinRequests: (teamId: string) => http.get<Array<{ id: string; userId: string; nickname: string; avatarUrl?: string; createdAt: string }>>(`/teams/${teamId}/requests`),   // 仅队长可见
  reviewJoinRequest: (teamId: string, requestId: string, approve: boolean) => http.post<{ ok: true }>(`/teams/${teamId}/requests/${requestId}/review`, { approve }),

  /* ---- 8. 公告 ---- */
  getAnnouncements: (teamId?: string) => http.get<any[]>('/announcements', { teamId }),

  /* ---- 9. 计划 ---- */
  getMyTrainingPlans: () => http.get<{ items: TrainingPlan[]; activeTrainingPlanId?: string }>('/plans/training/mine'),
  getMyDietPlans: () => http.get<{ items: DietPlan[]; activeDietPlanId?: string }>('/plans/diet/mine'),
  getTrainingPresets: () => http.get<TrainingPlan[]>('/plans/training/presets'),
  getDietPresets: () => http.get<DietPlan[]>('/plans/diet/presets'),
  getCommunityPlans: (type: 'training' | 'diet', params?: { sort?: string; cursor?: string; limit?: number }) => http.get<{ items: any[]; nextCursor?: string }>(`/plans/${type}/community`, params),
  saveTrainingPlan: (plan: TrainingPlan) => plan.id && plan.ownership === 'custom' ? http.put<TrainingPlan>(`/plans/training/${plan.id}`, plan) : http.post<TrainingPlan>('/plans/training', plan),
  saveDietPlan: (plan: DietPlan) => plan.id && plan.ownership === 'custom' ? http.put<DietPlan>(`/plans/diet/${plan.id}`, plan) : http.post<DietPlan>('/plans/diet', plan),
  deleteTrainingPlan: (id: string) => http.del<{ ok: true }>(`/plans/training/${id}`),
  deleteDietPlan: (id: string) => http.del<{ ok: true }>(`/plans/diet/${id}`),
  activateTrainingPlan: (id: string) => http.post<UserActivePlans>(`/plans/training/${id}/activate`),
  activateDietPlan: (id: string) => http.post<UserActivePlans>(`/plans/diet/${id}/activate`),
  copyPlan: (type: 'training' | 'diet', id: string) => http.post<TrainingPlan | DietPlan>(`/plans/${type}/${id}/copy`),
  getTodayPlanTarget: (date: string) => http.get<TodayPlanTarget>('/plans/today', { date })
}

export type Api = typeof api
