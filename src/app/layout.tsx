import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Văn Phòng AI Agent Marketing 3D | Data-Driven Operations",
  description:
    "Nền tảng quản trị và vận hành phòng Marketing tự động hóa bằng 14 AI Agents kết hợp Kanban, Lịch nội dung, Analytics & Human-in-the-loop.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
