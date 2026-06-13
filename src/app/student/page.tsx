import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import StudentClient from "./student-client";

export default async function StudentPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.role !== "student") redirect("/teacher");

  const { data: assignments } = await supabase
    .from("duty_assignments")
    .select("*, profiles!inner(name, student_id)")
    .eq("user_id", user.id)
    .order("weekday")
    .order("slot_number");

  const { data: courses } = await supabase
    .from("course_schedules")
    .select("*")
    .eq("user_id", user.id);

  return <StudentClient profile={profile} initialAssignments={assignments || []} initialCourses={courses || []} />;
}
