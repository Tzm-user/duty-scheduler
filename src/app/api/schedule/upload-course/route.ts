import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json();
  const { courses }: { courses: { weekday: number; start_slot: number; end_slot: number; course_name: string }[] } = body;

  if (!courses || !Array.isArray(courses)) {
    return NextResponse.json({ error: "课表数据格式错误" }, { status: 400 });
  }

  await supabase.from("course_schedules").delete().eq("user_id", user.id);

  const rows = courses.map((c) => ({
    user_id: user.id,
    weekday: c.weekday,
    start_slot: c.start_slot,
    end_slot: c.end_slot,
    course_name: c.course_name,
  }));

  const { error } = await supabase.from("course_schedules").insert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ success: true, count: rows.length });
}
