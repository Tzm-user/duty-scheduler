import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  const query = supabase
    .from("duty_assignments")
    .select("*, profiles!inner(name, student_id)");

  if (profile && profile.role === "student") {
    query.eq("user_id", user.id);
  }

  const { data } = await query.order("weekday").order("slot_number");

  return NextResponse.json({ assignments: data || [] });
}
