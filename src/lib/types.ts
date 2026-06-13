export type Role = "teacher" | "student";

export interface Profile {
  id: string;
  name: string;
  role: Role;
  student_id: string | null;
}

export interface CourseSlot {
  id: number;
  weekday: number;
  start_slot: number;
  end_slot: number;
  course_name: string;
}

export interface DutySlot {
  slot_number: number;
  slot_name: string;
  start_time: string;
  end_time: string;
}

export interface DutyAssignment {
  id: number;
  weekday: number;
  slot_number: number;
  user_id: string;
  student_name?: string;
  student_id?: string;
}

export const WEEKDAY_NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
export const DUTY_SLOTS: DutySlot[] = [
  { slot_number: 1, slot_name: "早班", start_time: "08:00", end_time: "10:00" },
  { slot_number: 2, slot_name: "午班", start_time: "10:00", end_time: "12:00" },
  { slot_number: 3, slot_name: "下午班", start_time: "14:00", end_time: "16:00" },
  { slot_number: 4, slot_name: "晚班", start_time: "16:00", end_time: "18:00" },
];
