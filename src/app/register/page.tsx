"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const body: Record<string, string> = { email, password, name, role };
    if (role === "student" && studentId) body.student_id = studentId;

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "注册失败");
      return;
    }

    router.push("/login?registered=true");
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleRegister} className="w-full max-w-md bg-white p-8 rounded-xl shadow-lg">
        <h1 className="text-2xl font-bold text-center mb-6">创建账号</h1>
        {error && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded">{error}</div>}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">姓名</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full border rounded-lg px-3 py-2" required />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">角色</label>
          <select value={role} onChange={(e) => setRole(e.target.value as "student" | "teacher")}
            className="w-full border rounded-lg px-3 py-2">
            <option value="student">学生</option>
            <option value="teacher">教师</option>
          </select>
        </div>

        {role === "student" && (
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">学号（选填）</label>
            <input type="text" value={studentId} onChange={(e) => setStudentId(e.target.value)}
              className="w-full border rounded-lg px-3 py-2" />
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">邮箱</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded-lg px-3 py-2" required />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-1">密码</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-lg px-3 py-2" required minLength={6} />
        </div>

        <button type="submit" disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? "注册中..." : "注册"}
        </button>

        <p className="mt-4 text-center text-sm text-gray-500">
          已有账号？<a href="/login" className="text-blue-600 hover:underline ml-1">登录</a>
        </p>
      </form>
    </div>
  );
}
