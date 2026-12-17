"use client";

import React, { useState } from "react";
import { Gamepad2, Lock, ShieldCheck } from "lucide-react";

export default function StudioLoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Mật khẩu chưa chính xác.");
        setLoading(false);
        return;
      }
      window.location.href = "/";
    } catch {
      setError("Lỗi kết nối tới máy chủ.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/95 p-7 shadow-2xl backdrop-blur">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              3D Game UA & Marketing Studio
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">
              Mở Khóa Văn Phòng AI Online
            </h1>
          </div>
        </div>

        <p className="mb-5 text-xs leading-relaxed text-slate-600">
          Văn phòng đang được bảo vệ bằng mật khẩu riêng (
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-indigo-700">
            STUDIO_ACCESS_PASSWORD
          </code>
          ) để ngăn người lạ sử dụng API Key hoặc xem báo cáo quảng cáo của bạn.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Mật khẩu / Mã PIN Quản trị
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu bạn đã đặt trên Vercel..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? "Đang mở cửa Văn phòng 3D..." : "Vào Văn Phòng 3D"}
          </button>
        </form>
      </div>
    </main>
  );
}
