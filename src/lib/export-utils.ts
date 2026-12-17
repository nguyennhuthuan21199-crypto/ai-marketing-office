import { KanbanTaskDTO, KANBAN_COLUMNS, ProjectDTO } from "@/types/office";

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadTaskMarkdown(task: KanbanTaskDTO, gameName: string) {
  const colLabel =
    KANBAN_COLUMNS.find((c) => c.key === task.column)?.label || task.column;
  const md = `# ${task.title}

- **Dự án Game:** ${gameName}
- **Kênh triển khai:** ${task.channel}
- **Bộ phận phụ trách:** ${task.assignee ? `${task.assignee.role} (${task.assignee.name})` : "Chưa gán"}
- **Trạng thái:** ${colLabel}
- **Lịch dự kiến:** ${task.scheduledAt || "Chưa ấn định"}
${task.qaScore !== null ? `- **Điểm QA Policy:** ${task.qaScore}/100 (${task.qaNote || ""})` : ""}
${task.imageUrl ? `- **File Hình Creative:** ${window.location.origin}${task.imageUrl}` : ""}

---

## Yêu cầu / Brief Hạng mục
${task.description || "(Không có mô tả thêm)"}

---

## Sản phẩm Thực thi Chi tiết (Kịch bản / Ad Copy / ASO / Cấu hình)
${task.contentDraft || "(Chưa có nội dung)"}
`;

  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = task.title
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u1EF9]+/gi, "-")
    .slice(0, 48);
  a.href = url;
  a.download = `ho-so-${slug || "game-ua"}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = String(val ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export function exportProjectTasksToCSV(project: ProjectDTO) {
  const headers = [
    "STT",
    "Cột Trạng Thái",
    "Kênh Game UA",
    "Mức Ưu Tiên",
    "Tiêu Đề Công Việc",
    "Bộ Phận Phụ Trách",
    "Lịch Lên Camp",
    "Điểm QA",
    "Mô Tả Yêu Cầu",
    "Nội Dung Sản Phẩm Thực Thi (Kịch Bản / Copy / ASO)",
    "Đường Dẫn Hình Creative",
  ];

  const rows = project.tasks.map((t, idx) => {
    const colLabel =
      KANBAN_COLUMNS.find((c) => c.key === t.column)?.label || t.column;
    const imgFull = t.imageUrl
      ? t.imageUrl.startsWith("http")
        ? t.imageUrl
        : `${window.location.origin}${t.imageUrl}`
      : "";
    return [
      idx + 1,
      colLabel,
      t.channel,
      t.priority,
      t.title,
      t.assignee ? `${t.assignee.role} (${t.assignee.name})` : "",
      t.scheduledAt || "",
      t.qaScore ?? "",
      t.description,
      t.contentDraft || "",
      imgFull,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  // Thêm UTF-8 BOM (\uFEFF) để Microsoft Excel đọc tiếng Việt có dấu chuẩn 100%
  const csvContent = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ke-hoach-ua-${project.slug}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
