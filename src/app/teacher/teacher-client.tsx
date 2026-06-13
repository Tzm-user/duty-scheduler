"use client";

import { useState } from "react";
import { WEEKDAY_NAMES, DUTY_SLOTS } from "@/lib/types";

interface Student {
  id: string;
  name: string;
  student_id: string | null;
}

interface Assignment {
  id: number;
  weekday: number;
  slot_number: number;
  user_id: string;
  profiles: { name: string; student_id: string | null };
}

export default function TeacherClient({
  students,
  initialAssignments,
}: {
  students: Student[];
  initialAssignments: Assignment[];
}) {
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setMessage("");
    const res = await fetch("/api/schedule/generate", { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setMessage(data.message || "生成成功");
      const fresh = await fetch("/api/schedule").then((r) => r.json());
      setAssignments(fresh.assignments || []);
    } else {
      setMessage(data.error || "生成失败");
    }
  };

  const handleClear = async () => {
    if (!confirm("确定清空所有排班？")) return;
    const res = await fetch("/api/schedule/delete", { method: "DELETE" });
    if (res.ok) {
      setAssignments([]);
      setMessage("已清空所有排班");
    }
  };

  const handleRemoveOne = async (id: number) => {
    const res = await fetch(`/api/schedule/delete?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setAssignments((prev) => prev.filter((a) => a.id !== id));
    }
  };

  // 构建 7天 x 4时段 表格
  const getCell = (weekday: number, slot: number) =>
    assignments.filter((a) => a.weekday === weekday && a.slot_number === slot);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">教师端 - 值班管理</h1>
          <p className="text-gray-500 text-sm mt-1">学生总数: {students.length}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "生成中..." : "AI 生成排班"}
          </button>
          <button
            onClick={handleClear}
            className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600"
          >
            清空排班
          </button>
        </div>
      </div>

      {message && (
        <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg">{message}</div>
      )}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-3 text-left">时段</th>
              {WEEKDAY_NAMES.slice(1, 6).map((name) => (
                <th key={name} className="p-3 text-center">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DUTY_SLOTS.map((slot) => (
              <tr key={slot.slot_number} className="border-t">
                <td className="p-3 font-medium whitespace-nowrap">
                  {slot.slot_name}<br />
                  <span className="text-xs text-gray-400">{slot.start_time}-{slot.end_time}</span>
                </td>
                {[1, 2, 3, 4, 5].map((wd) => {
                  const cell = getCell(wd, slot.slot_number);
                  return (
                    <td key={wd} className="p-2 text-center align-top">
                      {cell.length === 0 ? (
                        <span className="text-gray-300">空缺</span>
                      ) : (
                        cell.map((a) => (
                          <div key={a.id} className="mb-1 bg-green-50 rounded px-2 py-1 text-xs relative group">
                            <span>{a.profiles.name}</span>
                            {a.profiles.student_id && (
                              <span className="text-gray-400 ml-1">({a.profiles.student_id})</span>
                            )}
                            <button
                              onClick={() => handleRemoveOne(a.id)}
                              className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 text-[10px] leading-4 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              ×
                            </button>
                          </div>
                        ))
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
