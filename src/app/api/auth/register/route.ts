import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { email, password, name, role, student_id } = await req.json();

  if (!email || !password || !name || !role) {
    return NextResponse.json({ error: "缺少必填字段" }, { status: 400 });
  }

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError || !authData.user) {
    return NextResponse.json({ error: authError?.message || "注册失败" }, { status: 400 });
  }

  const { error: profileError } = await supabase.from("profiles").insert({
    id: authData.user.id,
    name,
    role,
    student_id: role === "student" ? student_id || null : null,
  });

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, user: authData.user });
}
