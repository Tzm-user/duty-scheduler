import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

interface StudentBusy {
  user_id: string;
  busy_slots: { weekday: number; slot_number: number }[];
}

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.role !== "teacher") {
    return NextResponse.json({ error: "仅教师可生成排班" }, { status: 403 });
  }

  // 获取所有学生
  const { data: students } = await supabase
    .from("profiles")
    .select("id, name, student_id")
    .eq("role", "student");

  if (!students || students.length === 0) {
    return NextResponse.json({ error: "没有学生" }, { status: 400 });
  }

  // 获取所有学生课表
  const { data: allCourses } = await supabase.from("course_schedules").select("*");

  // 构建繁忙时间表
  const busyMap = new Map<string, Set<string>>();
  if (allCourses) {
    for (const c of allCourses) {
      if (!busyMap.has(c.user_id)) busyMap.set(c.user_id, new Set());
      const set = busyMap.get(c.user_id)!;
      for (let slot = c.start_slot; slot <= c.end_slot; slot++) {
        set.add(`${c.weekday}-${slot}`);
      }
    }
  }

  // 获取已有排班
  const { data: existingDuties } = await supabase.from("duty_assignments").select("*");

  // 每个时段已有排班计数
  const slotFilled = new Map<string, number>();
  if (existingDuties) {
    for (const d of existingDuties) {
      const key = `${d.weekday}-${d.slot_number}`;
      slotFilled.set(key, (slotFilled.get(key) || 0) + 1);
    }
  }

  // 每个学生本周已排班次数
  const studentDutyCount = new Map<string, number>();
  if (existingDuties) {
    for (const d of existingDuties) {
      studentDutyCount.set(d.user_id, (studentDutyCount.get(d.user_id) || 0) + 1);
    }
  }

  const newAssignments: { weekday: number; slot_number: number; user_id: string; assigned_by: string }[] = [];

  // 贪心算法：为每个空值班时段安排有空的学生
  for (let weekday = 1; weekday <= 5; weekday++) {
    for (let slot = 1; slot <= 4; slot++) {
      const key = `${weekday}-${slot}`;
      const filled = slotFilled.get(key) || 0;
      if (filled >= 2) continue; // 已满

      const need = 2 - filled;

      // 找出该时段有空且本周值班次数少的学生
      const candidates = students
        .filter((s) => {
          const busy = busyMap.get(s.id);
          return !busy || !busy.has(key);
        })
        .sort((a, b) => (studentDutyCount.get(a.id) || 0) - (studentDutyCount.get(b.id) || 0));

      for (let i = 0; i < Math.min(need, candidates.length); i++) {
        const s = candidates[i];
        newAssignments.push({
          weekday,
          slot_number: slot,
          user_id: s.id,
          assigned_by: user.id,
        });
        studentDutyCount.set(s.id, (studentDutyCount.get(s.id) || 0) + 1);
        slotFilled.set(key, (slotFilled.get(key) || 0) + 1);
      }
    }
  }

  if (newAssignments.length === 0) {
    return NextResponse.json({ message: "所有时段已排满或无可安排的学生", assignments: [] });
  }

  const { error } = await supabase.from("duty_assignments").insert(newAssignments);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // 返回完整排班
  const { data: fullSchedule } = await supabase
    .from("duty_assignments")
    .select("*, profiles!inner(name, student_id)")
    .order("weekday")
    .order("slot_number");

  return NextResponse.json({
    message: `成功生成 ${newAssignments.length} 条排班`,
    assignments: fullSchedule || [],
  });
}
