"use client";

import { useState } from "react";
import { WEEKDAY_NAMES, DUTY_SLOTS } from "@/lib/types";

interface Profile {
  name: string;
  student_id: string | null;
}

interface Assignment {
  id: number;
  weekday: number;
  slot_number: number;
}

interface Course {
  id: number;
  weekday: number;
  start_slot: number;
  end_slot: number;
  course_name: string;
}

export default function StudentClient({
  profile,
  initialAssignments,
  initialCourses,
}: {
  profile: Profile;
  initialAssignments: Assignment[];
  initialCourses: Course[];
}) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [editing, setEditing] = useState(false);
  const [courseGrid, setCourseGrid] = useState<boolean[][]>(
    Array.from({ length: 7 }, () => Array(4).fill(false))
  );
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const initGrid = () => {
    const grid = Array.from({ length: 7 }, () => Array(4).fill(false));
    courses.forEach((c) => {
      for (let s = c.start_slot; s <= c.end_slot; s++) {
        grid[c.weekday] = grid[c.weekday] || [];
        grid[c.weekday][s - 1] = true;
      }
    });
    setCourseGrid(grid);
    setEditing(true);
  };

  const toggleSlot = (weekday: number, slotIndex: number) => {
    const newGrid = courseGrid.map((row) => [...row]);
    newGrid[weekday][slotIndex] = !newGrid[weekday][slotIndex];
    setCourseGrid(newGrid);
  };

  const saveCourses = async () => {
    setSaving(true);
    setMessage("");

    const courseList: { weekday: number; start_slot: number; end_slot: number; course_name: string }[] = [];
    for (let wd = 0; wd < 7; wd++) {
      let inBlock = false;
      let start = 0;
      for (let s = 0; s < 4; s++) {
        if (courseGrid[wd][s] && !inBlock) {
          inBlock = true;
          start = s + 1;
        }
        if (!courseGrid[wd][s] && inBlock) {
          inBlock = false;
          courseList.push({ weekday: wd, start_slot: start, end_slot: s, course_name: "课程" });
        }
      }
      if (inBlock) {
        courseList.push({ weekday: wd, start_slot: start, end_slot: 4, course_name: "课程" });
      }
    }

    const res = await fetch("/api/schedule/upload-course", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courses: courseList }),
    });

    const data = await res.json();
    setSaving(false);

    if (res.ok) {
      setMessage(`课表已保存（${data.count} 个时段）`);
      setEditing(false);
      // 刷新
      const fresh = await fetch("/api/schedule").then((r) => r.json());
    } else {
      setMessage(data.error || "保存失败");
    }
  };

  const getDutyForSlot = (weekday: number, slot: number) =>
    initialAssignments.find((a) => a.weekday === weekday && a.slot_number === slot);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">学生端</h1>
      <p className="text-gray-500 mb-6">
        {profile.name} {profile.student_id ? `(${profile.student_id})` : ""}
      </p>

      {message && (
        <div className={`mb-4 p-3 rounded-lg ${message.includes("失败") ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
          {message}
        </div>
      )}

      {/* 我的值班 */}
      <section className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">我的值班</h2>
        {initialAssignments.length === 0 ? (
          <p className="text-gray-400">暂无值班安排</p>
        ) : (
          <div className="space-y-2">
            {initialAssignments.map((a) => {
              const slot = DUTY_SLOTS.find((s) => s.slot_number === a.slot_number);
              return (
                <div key={a.id} className="flex items-center gap-4 bg-blue-50 rounded-lg px-4 py-2">
                  <span className="font-medium">{WEEKDAY_NAMES[a.weekday]}</span>
                  <span className="text-blue-600">{slot?.slot_name} ({slot?.start_time}-{slot?.end_time})</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 我的课表 */}
      <section className="bg-white rounded-xl shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">我的课表</h2>
          {!editing ? (
            <button onClick={initGrid} className="text-blue-600 hover:underline text-sm">
              编辑课表
            </button>
          ) : (
            <button onClick={saveCourses} disabled={saving}
              className="bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
              {saving ? "保存中..." : "保存课表"}
            </button>
          )}
        </div>

        {editing ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="p-2"></th>
                  {DUTY_SLOTS.map((s) => (
                    <th key={s.slot_number} className="p-2 text-center text-xs">{s.slot_name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEEKDAY_NAMES.map((name, wd) => (
                  <tr key={wd} className="border-t">
                    <td className="p-2 font-medium text-xs">{name}</td>
                    {[0, 1, 2, 3].map((si) => (
                      <td key={si} className="p-1 text-center">
                        <button
                          onClick={() => toggleSlot(wd, si)}
                          className={`w-full h-10 rounded border-2 transition-colors ${
                            courseGrid[wd]?.[si]
                              ? "bg-red-100 border-red-400 text-red-600"
                              : "bg-gray-50 border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          {courseGrid[wd]?.[si] ? "有课" : "空闲"}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">
            {courses.length > 0 ? `已设置 ${courses.length} 个课程时段` : "未设置课表，点击编辑课表开始"}
          </p>
        )}
      </section>
    </div>
  );
}
