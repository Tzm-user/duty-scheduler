import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import TeacherClient from "./teacher-client";

export default async function TeacherPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.role !== "teacher") redirect("/student");

  const { data: students } = await supabase
    .from("profiles")
    .select("id, name, student_id")
    .eq("role", "student")
    .order("name");

  const { data: assignments } = await supabase
    .from("duty_assignments")
    .select("*, profiles!inner(name, student_id)")
    .order("weekday")
    .order("slot_number");

  return <TeacherClient students={students || []} initialAssignments={assignments || []} />;
}
