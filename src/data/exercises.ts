/* 动作库（前端本地兜底）。真实项目从 api.listExercises({part}) 拉，
 * 返回带真实 exerciseId；这里的结构与之对齐，用于计划→引导训练的默认带入。 */
import type { BodyPart } from '@/api/types'

export interface LibExercise {
  exerciseId?: string
  name: string
  part: BodyPart
  sets: number
  reps: number
  weight: number
  unit?: string   // '秒' | '分钟'；无则按「次」
}

export const EXERCISE_LIB: Record<string, LibExercise[]> = {
  胸: [ { name: '平板杠铃卧推', part: '胸', sets: 4, reps: 8, weight: 60 }, { name: '上斜哑铃卧推', part: '胸', sets: 3, reps: 10, weight: 22.5 }, { name: '蝴蝶机夹胸', part: '胸', sets: 3, reps: 12, weight: 40 } ],
  背: [ { name: '高位下拉', part: '背', sets: 4, reps: 10, weight: 45 }, { name: '杠铃划船', part: '背', sets: 3, reps: 10, weight: 50 } ],
  腿: [ { name: '杠铃深蹲', part: '腿', sets: 4, reps: 8, weight: 80 }, { name: '腿举', part: '腿', sets: 3, reps: 12, weight: 120 } ],
  肩: [ { name: '站姿杠铃推举', part: '肩', sets: 4, reps: 10, weight: 30 }, { name: '哑铃侧平举', part: '肩', sets: 3, reps: 15, weight: 10 } ],
  手臂: [ { name: '杠铃弯举', part: '手臂', sets: 3, reps: 10, weight: 25 }, { name: '绳索下压', part: '手臂', sets: 3, reps: 12, weight: 30 } ],
  核心: [ { name: '卷腹', part: '核心', sets: 3, reps: 20, weight: 0 }, { name: '平板支撑', part: '核心', sets: 3, reps: 45, weight: 0, unit: '秒' } ],
  有氧: [ { name: '跑步机快走', part: '有氧', sets: 1, reps: 30, weight: 0, unit: '分钟' } ]
}

export function buildWorkout(parts: BodyPart[]): LibExercise[] {
  const out: LibExercise[] = []
  ;(parts || []).forEach((p) => (EXERCISE_LIB[p] || []).slice(0, 2).forEach((e) => out.push({ ...e })))
  return out.length ? out : [{ name: '自由训练', part: '胸', sets: 3, reps: 10, weight: 20 }]
}
