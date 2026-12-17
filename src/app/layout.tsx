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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Anton&family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@600;700;800;900&family=Chakra+Petch:wght@700&family=Montserrat:wght@700;800;900&family=Noto+Serif:wght@700;900&family=Oswald:wght@700&display=swap"
        />
        <script src="https://js.puter.com/v2/" async />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
