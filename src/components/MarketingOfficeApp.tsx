"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Bot,
  CalendarDays,
  Clapperboard,
  Compass,
  Cuboid,
  KanbanSquare,
  LayoutDashboard,
  Palette,
  Rocket,
  Search,
} from "lucide-react";
import {
  KanbanColumnKey,
  KanbanTaskDTO,
  ProjectDTO,
  TabKey,
} from "@/types/office";
import { TopNav } from "./TopNav";
import { AutopilotSidebar } from "./AutopilotSidebar";
import { TaskModal } from "./TaskModal";
import { OverviewTab } from "./tabs/OverviewTab";
import { Office3DTab } from "./tabs/Office3DTab";
import { StrategyTab } from "./tabs/StrategyTab";
import { CalendarTab } from "./tabs/CalendarTab";
import { KanbanTab } from "./tabs/KanbanTab";
import { AnalyticsTab } from "./tabs/AnalyticsTab";
import { AutopilotTab } from "./tabs/AutopilotTab";
import { CompetitorSpyTab } from "./tabs/CompetitorSpyTab";
import { CreativeStudioTab } from "./tabs/CreativeStudioTab";
import { StoryboardTab } from "./tabs/StoryboardTab";
import { AdOpsCenterTab } from "./tabs/AdOpsCenterTab";
import { AISettingsModal } from "./AISettingsModal";
import { exportProjectTasksToCSV } from "@/lib/export-utils";
import type { LiveCompetitorResult } from "@/lib/competitor-spy";
import { LaunchGameBriefModal } from "./office3d/LaunchGameBriefModal";
import { ApprovalReviewModal } from "./office3d/ApprovalReviewModal";

interface MarketingOfficeAppProps {
  initialProjects: ProjectDTO[];
}

export function MarketingOfficeApp({
  initialProjects,
}: MarketingOfficeAppProps) {
  const [projects, setProjects] = useState<ProjectDTO[]>(initialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    initialProjects[0]?.id || ""
  );
  // Mở thẳng Văn phòng 3D làm màn hình trung tâm mặc định!
  const [activeTab, setActiveTab] = useState<TabKey>("office3d");
  // Thu gọn thanh kỹ thuật bên phải mặc định để giao diện thoáng, dễ nhìn (mở bất cứ lúc nào bằng nút 14 Agents)
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>("ALL");
  const [studioInitialTask, setStudioInitialTask] =
    useState<KanbanTaskDTO | null>(null);
  const [storyboardInitialAsset, setStoryboardInitialAsset] = useState<{
    imageUrl: string;
    title: string;
  } | null>(null);

  // Task Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<KanbanTaskDTO | null>(null);
  const [defaultColumn, setDefaultColumn] = useState<KanbanColumnKey>("IDEA");
  const [defaultDate, setDefaultDate] = useState<string>("");
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<string>("");
  const [savingTask, setSavingTask] = useState(false);

  // Live AI Worker & Modals state
  const [executingAgentId, setExecutingAgentId] = useState<string | null>(null);
  const [executingTaskId, setExecutingTaskId] = useState<string | null>(null);
  const [regeneratingImageTaskId, setRegeneratingImageTaskId] = useState<
    string | null
  >(null);
  const [launchModalOpen, setLaunchModalOpen] = useState(false);
  const [launchingBrief, setLaunchingBrief] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalInitialTaskId, setApprovalInitialTaskId] = useState<
    string | null
  >(null);
  const [processingApproval, setProcessingApproval] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [hasCustomAIKey, setHasCustomAIKey] = useState(false);

  React.useEffect(() => {
    fetch("/api/ai/settings")
      .then((r) => r.json())
      .then((d) => setHasCustomAIKey(Boolean(d.hasGeminiKey || d.hasOpenaiKey)))
      .catch(() => {});
  }, []);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0];

  const replaceProjectInState = (updatedProject: ProjectDTO) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
    );
  };

  if (!activeProject) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8 text-sm text-slate-600">
        Chưa có dữ liệu chiến dịch Game. Vui lòng chạy seed database.
      </div>
    );
  }

  const pendingTasks = activeProject.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  );

  const primaryTabs: {
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }[] = [
    {
      key: "office3d",
      label: "1. Văn Phòng 3D",
      icon: <Cuboid className="h-3.5 w-3.5" />,
    },
    {
      key: "studio",
      label: "2. Xưởng Ảnh & Font",
      icon: <Palette className="h-3.5 w-3.5" />,
      badge:
        activeProject.gameAssets && activeProject.gameAssets.length > 0
          ? activeProject.gameAssets.length
          : undefined,
    },
    {
      key: "storyboard",
      label: "3. Storyboard Video",
      icon: <Clapperboard className="h-3.5 w-3.5" />,
      badge:
        activeProject.storyboards && activeProject.storyboards.length > 0
          ? activeProject.storyboards.length
          : undefined,
    },
    {
      key: "strategy",
      label: "4. Tài Liệu GDD",
      icon: <Compass className="h-3.5 w-3.5" />,
      badge:
        activeProject.documents && activeProject.documents.length > 0
          ? activeProject.documents.length
          : undefined,
    },
    {
      key: "competitors",
      label: "5. Soi Đối Thủ",
      icon: <Search className="h-3.5 w-3.5" />,
    },
    {
      key: "adops",
      label: "6. Set Camp & ROAS",
      icon: <Rocket className="h-3.5 w-3.5" />,
      badge:
        activeProject.dataSource && activeProject.dataSource !== "DEMO"
          ? "Live"
          : undefined,
    },
  ];

  const extraTabs: {
    key: TabKey;
    label: string;
  }[] = [
    {
      key: "kanban",
      label: `📋 Bảng Việc Kanban (${activeProject.tasks.length})`,
    },
    {
      key: "calendar",
      label: "📅 Lịch LiveOps",
    },
    {
      key: "overview",
      label: "📌 Tổng Quan Chiến Dịch",
    },
    {
      key: "autopilot",
      label: "🤖 Cấu Hình 14 Nhân Viên AI",
    },
  ];

  const handleRenameProject = async (projectId: string, newName: string) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    });
    const data = await res.json();
    if (res.ok && data.project) {
      replaceProjectInState(data.project);
      showToast(`✏️ Đã đổi tên dự án thành "${newName}"!`);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Không thể xóa dự án.");
      return;
    }
    const remaining = projects.filter((p) => p.id !== projectId);
    setProjects(remaining);
    if (remaining[0]) {
      setActiveProjectId(remaining[0].id);
    }
    showToast("🗑️ Đã xóa dự án Game thử nghiệm!");
  };

  const handleBulkApproveTasks = async (taskIds: string[]) => {
    setProcessingApproval(true);
    try {
      let latestProject: ProjectDTO | null = null;
      for (const tId of taskIds) {
        const res = await fetch(`/api/tasks/${tId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ column: "SCHEDULED" }),
        });
        const d = await res.json();
        if (res.ok && d.project) latestProject = d.project;
      }
      if (latestProject) {
        replaceProjectInState(latestProject);
      }
      setApprovalModalOpen(false);
      showToast(
        `✅ Đã phê duyệt hàng loạt ${taskIds.length} mẫu Creative đưa vào gói Set Camp Ads!`
      );
    } finally {
      setProcessingApproval(false);
    }
  };

  const handleSelectProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setSelectedAgentFilter("ALL");
  };

  const handleOpenCreateTask = (
    col: KanbanColumnKey = "IDEA",
    dateStr = "",
    assigneeId = ""
  ) => {
    setEditingTask(null);
    setDefaultColumn(col);
    setDefaultDate(dateStr);
    setDefaultAssigneeId(assigneeId);
    setModalOpen(true);
  };

  const handleOpenEditTask = (task: KanbanTaskDTO) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleOpenApprovalModal = (taskId?: string) => {
    setApprovalInitialTaskId(taskId || null);
    setApprovalModalOpen(true);
  };

  /**
   * Luồng thực thi AI thực tế kết hợp chuyển động nhân vật 3D:
   * 1) Chuyển thẻ sang Đang sản xuất (IN_PROGRESS) -> Nhân vật 3D đi bộ dọc hành lang về bàn ngồi gõ phím.
   * 2) Gọi /api/ai/execute-task sinh kịch bản Hook 3s / Gameplay / ASO / QA Score thật.
   * 3) Tự động chuyển thẻ sang Chờ duyệt (PENDING_APPROVAL) -> Nhân vật 3D cầm hồ sơ đi sang Bàn Kiểm Duyệt Trung Tâm!
   */
  const handleExecuteAITask = async (
    task: KanbanTaskDTO,
    feedbackNote?: string
  ) => {
    const targetAgentId =
      task.assigneeId ||
      activeProject.agents.find((a) => a.code === "copywriter")?.id ||
      null;

    setExecutingAgentId(targetAgentId);
    setExecutingTaskId(task.id);

    try {
      // Bước 1: Điều nhân vật 3D đi bộ về đúng bàn làm việc của bộ phận mình
      const step1 = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          channel: task.channel,
          column: "IN_PROGRESS",
          assigneeId: targetAgentId,
        }),
      });
      const step1Data = await step1.json();
      if (step1.ok && step1Data.project) {
        replaceProjectInState(step1Data.project);
      }
      showToast(
        "⚡ AI Agent đang đi về bàn sản xuất Creative & kiểm tra QA Policy..."
      );

      // Giữ tối thiểu 1.8s để quan sát rõ nhân vật ngồi làm việc tại bàn trước khi mang hồ sơ đi nộp
      const [execRes] = await Promise.all([
        fetch("/api/ai/execute-task", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: task.id, feedbackNote }),
        }),
        new Promise((resolve) => setTimeout(resolve, 1800)),
      ]);

      const execData = await execRes.json();
      if (execRes.ok && execData.project) {
        replaceProjectInState(execData.project);
        if (execData.task && editingTask && editingTask.id === task.id) {
          setEditingTask(execData.task);
        }
        showToast(
          `✅ Đã tạo sản phẩm thật (${execData.providerUsed || "Live AI"})! Hồ sơ đã chuyển sang Bàn Kiểm Duyệt.`
        );
      } else {
        showToast(execData.error || "Không thể tạo nội dung lúc này.");
      }
    } catch (err) {
      console.error(err);
      showToast("Không thể thực thi tác vụ AI.");
    } finally {
      setExecutingAgentId(null);
      setExecutingTaskId(null);
    }
  };

  const handleRegenerateImage = async (taskId: string) => {
    setRegeneratingImageTaskId(taskId);
    try {
      showToast("🎨 Designer Agent đang vẽ hình Creative 9:16 thật...");
      const res = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        replaceProjectInState(data.project);
        if (data.task && editingTask && editingTask.id === taskId) {
          setEditingTask(data.task);
        }
        showToast("🖼️ Đã tạo xong hình Creative thật và lưu vào hồ sơ!");
      }
    } catch (err) {
      console.error(err);
      showToast("Không thể tạo hình Creative.");
    } finally {
      setRegeneratingImageTaskId(null);
    }
  };

  const handleSaveCompetitor = async (comp: LiveCompetitorResult) => {
    const res = await fetch("/api/competitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...comp,
        projectId: activeProject.id,
      }),
    });
    const data = await res.json();
    if (res.ok && data.project) {
      replaceProjectInState(data.project);
      showToast(`🕵️ Đã lưu hình & hồ sơ Store thật của "${comp.title}"!`);
    }
  };

  const handleDeleteCompetitor = async (compId: string) => {
    const res = await fetch(`/api/competitors/${compId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok && data.project) {
      replaceProjectInState(data.project);
      showToast("Đã xóa hồ sơ đối thủ khỏi bảng theo dõi");
    }
  };

  const handleCreateCounterAdTask = async (
    compTitle: string,
    referenceScreenshot: string,
    store: string
  ) => {
    const designer = activeProject.agents.find((a) => a.code === "designer");
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: activeProject.id,
        title: `Dựng Hook & Endcard 9:16 vượt CTR đối thủ "${compTitle}"`,
        description: `Phân tích hình Screenshot thực tế trên ${store} của ${compTitle} và thiết kế mẫu Playable/Hook nổi bật hơn.`,
        imageUrl: referenceScreenshot,
        imageType: "COMPETITOR_REF",
        imagePrompt: `Ảnh Screenshot thật từ ${store} của đối thủ ${compTitle}`,
        column: "IN_PROGRESS",
        channel: "TikTok Game Ads",
        priority: "HIGH",
        assigneeId: designer?.id || "",
        creditsCost: 35,
        scheduledAt: "2026-12-20",
      }),
    });
    const data = await res.json();
    if (res.ok && data.project) {
      replaceProjectInState(data.project);
      setActiveTab("kanban");
      showToast(
        `⚔️ Đã đính kèm ảnh thật của "${compTitle}" và giao Designer bắt tay thiết kế!`
      );
    }
  };

  const handleApproveCreative = async (taskId: string, editedDraft: string) => {
    setProcessingApproval(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          column: "SCHEDULED",
          contentDraft: editedDraft,
        }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        replaceProjectInState(data.project);
        showToast(
          "🚀 Đã phê duyệt Creative & chuyển sang Trạm Phát Hành Đa Kênh!"
        );
        const remaining = data.project.tasks.filter(
          (t: KanbanTaskDTO) => t.column === "PENDING_APPROVAL"
        );
        if (remaining.length === 0) {
          setApprovalModalOpen(false);
        }
      }
    } finally {
      setProcessingApproval(false);
    }
  };

  const handleRequestAIRevision = async (
    taskId: string,
    feedbackNote: string
  ) => {
    const task = activeProject.tasks.find((t) => t.id === taskId);
    if (!task) return;
    setApprovalModalOpen(false);
    await handleExecuteAITask(task, feedbackNote);
  };

  const handleLaunchNewGameBrief = async (payload: {
    gameName: string;
    genre: string;
    campaignName: string;
    coreGameplay: string;
    targetAudience: string;
    kpiGoal: string;
    budget: string;
  }) => {
    setLaunchingBrief(true);
    try {
      const res = await fetch("/api/ai/launch-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        setProjects((prev) => [...prev, data.project]);
        setActiveProjectId(data.project.id);
        setActiveTab("office3d");
        setLaunchModalOpen(false);
        showToast(
          `🎮 Đã khởi chạy chiến dịch quảng bá "${data.project.name}" cho toàn bộ 14 AI Agents!`
        );
      }
    } catch (err) {
      console.error(err);
      showToast("Không thể tạo chiến dịch Game mới.");
    } finally {
      setLaunchingBrief(false);
    }
  };

  const handleSaveTask = async (payload: {
    id?: string;
    title: string;
    description: string;
    contentDraft: string;
    imageUrl?: string | null;
    imageType?: string | null;
    column: string;
    channel: string;
    priority: string;
    assigneeId: string;
    creditsCost: number;
    scheduledAt: string;
    qaScore: number | null;
    qaNote: string;
  }) => {
    setSavingTask(true);
    try {
      const isEdit = Boolean(payload.id);
      const url = isEdit ? `/api/tasks/${payload.id}` : "/api/tasks";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          projectId: activeProject.id,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi lưu thẻ");

      if (data.project) {
        replaceProjectInState(data.project);
      }
      setModalOpen(false);
      showToast(
        isEdit
          ? "Đã cập nhật nhiệm vụ & đồng bộ vị trí nhân vật 3D"
          : "Đã giao việc mới! Nhân vật 3D đang di chuyển theo nhiệm vụ."
      );
    } catch (err) {
      console.error(err);
      showToast("Không thể lưu thẻ công việc.");
    } finally {
      setSavingTask(false);
    }
  };

  const handleMoveColumn = async (
    taskId: string,
    nextColumn: KanbanColumnKey
  ) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ column: nextColumn }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        replaceProjectInState(data.project);
        showToast("Đã chuyển trạng thái Kanban & điều chuyển nhân vật 3D");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setSavingTask(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.project) {
        replaceProjectInState(data.project);
        setModalOpen(false);
        showToast("Đã xóa thẻ việc & cập nhật trạng thái nhân vật 3D");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingTask(false);
    }
  };

  const handleSaveProjectStrategy = async (
    projectId: string,
    payload: Partial<ProjectDTO>
  ) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.project) {
      replaceProjectInState(data.project);
      showToast("Đã lưu Chiến lược Quảng bá Game");
    }
  };

  const handleToggleAutopilot = async (agentId: string, nextVal: boolean) => {
    const res = await fetch(`/api/agents/${agentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autopilotEnabled: nextVal }),
    });
    const data = await res.json();
    if (res.ok && data.project) {
      replaceProjectInState(data.project);
      showToast(
        nextVal
          ? "Đã bật Autopilot cho AI Agent"
          : "Đã chuyển về chế độ chờ Sếp phê duyệt"
      );
    }
  };

  const handleJumpToAgentTasks = (agentId: string) => {
    setSelectedAgentFilter(agentId);
    setActiveTab("kanban");
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <TopNav
        projects={projects}
        activeProject={activeProject}
        onSelectProject={handleSelectProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onOpenNewTask={() => handleOpenCreateTask("IN_PROGRESS")}
        onOpenLaunchGameModal={() => setLaunchModalOpen(true)}
        onOpenAISettings={() => setAiSettingsOpen(true)}
        hasCustomAIKey={hasCustomAIKey}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />

      <div className="flex flex-1 flex-col lg:flex-row">
        <main className="min-w-0 flex-1 px-4 py-2.5 lg:px-5">
          {/* Thanh Menu 5 Bước 1 Dòng Duy Nhất (Không Bị Rớt Dòng Ở 1440px!) */}
          <nav
            aria-label="Hệ thống Tabs quản trị Văn phòng Game Marketing"
            className="mb-3 flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-1">
              {primaryTabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-1.5 text-[11.5px] font-bold transition ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center pr-0.5">
              <select
                aria-label="Mở các bảng quản lý chi tiết khác"
                value={
                  extraTabs.some((t) => t.key === activeTab) ? activeTab : ""
                }
                onChange={(e) => {
                  if (e.target.value) {
                    setActiveTab(e.target.value as TabKey);
                  }
                }}
                className={`w-[116px] truncate rounded-xl border px-2 py-1.5 text-[11.5px] font-bold outline-none transition ${
                  extraTabs.some((t) => t.key === activeTab)
                    ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <option value="">⚙️ Khác...</option>
                {extraTabs.map((et) => (
                  <option key={et.key} value={et.key}>
                    {et.label}
                  </option>
                ))}
              </select>
            </div>
          </nav>

          {activeTab === "office3d" && (
            <Office3DTab
              project={activeProject}
              hasCustomAIKey={hasCustomAIKey}
              onOpenAISettings={() => setAiSettingsOpen(true)}
              executingAgentId={executingAgentId}
              executingTaskId={executingTaskId}
              regeneratingImageTaskId={regeneratingImageTaskId}
              onProjectUpdated={replaceProjectInState}
              onExecuteAITask={(t) => handleExecuteAITask(t)}
              onRegenerateImage={handleRegenerateImage}
              onOpenApprovalModal={handleOpenApprovalModal}
              onOpenDocumentUpload={() => setActiveTab("strategy")}
              onOpenBannerEditorWithImage={(task) => {
                setStudioInitialTask(task);
                setActiveTab("studio");
              }}
              onOpenAdOpsTab={() => setActiveTab("adops")}
              onApproveTaskQuick={async (tId) => {
                const target = activeProject.tasks.find((x) => x.id === tId);
                await handleApproveCreative(tId, target?.contentDraft || "");
              }}
              onDeleteTaskQuick={handleDeleteTask}
              onShowToast={showToast}
              onOpenCreateTaskForAgent={(agentId) =>
                handleOpenCreateTask("IN_PROGRESS", "", agentId)
              }
              onJumpToAgentKanban={handleJumpToAgentTasks}
            />
          )}

          {activeTab === "adops" && (
            <AdOpsCenterTab
              project={activeProject}
              onProjectUpdated={replaceProjectInState}
              onShowToast={showToast}
              onJumpToCreateVisuals={() => setActiveTab("office3d")}
            />
          )}

          {activeTab === "studio" && (
            <CreativeStudioTab
              project={activeProject}
              initialTask={studioInitialTask}
              onProjectUpdated={replaceProjectInState}
              onShowToast={showToast}
              onOpenStoryboardWithAsset={(imageUrl, title) => {
                setStoryboardInitialAsset({ imageUrl, title });
                setActiveTab("storyboard");
              }}
            />
          )}

          {activeTab === "storyboard" && (
            <StoryboardTab
              project={activeProject}
              initialAsset={storyboardInitialAsset}
              onProjectUpdated={replaceProjectInState}
              onShowToast={showToast}
            />
          )}

          {activeTab === "competitors" && (
            <CompetitorSpyTab
              project={activeProject}
              onSaveCompetitor={handleSaveCompetitor}
              onDeleteCompetitor={handleDeleteCompetitor}
              onProjectUpdated={replaceProjectInState}
              onJumpToOfficeShelf={() => setActiveTab("office3d")}
              onShowToast={showToast}
            />
          )}

          {activeTab === "overview" && (
            <OverviewTab
              project={activeProject}
              onSelectTab={setActiveTab}
              onApproveTask={async (taskId) => handleOpenApprovalModal(taskId)}
              onEditTask={handleOpenEditTask}
              onCreateTaskInCol={(col) => handleOpenCreateTask(col)}
            />
          )}

          {activeTab === "strategy" && (
            <StrategyTab
              project={activeProject}
              onSaveProject={handleSaveProjectStrategy}
              onProjectReplaced={replaceProjectInState}
              onNewProjectCreated={(newProj) => {
                setProjects((prev) => [...prev, newProj]);
                setActiveProjectId(newProj.id);
              }}
              onJumpToOfficeShelf={() => setActiveTab("office3d")}
              onShowToast={showToast}
            />
          )}

          {activeTab === "calendar" && (
            <CalendarTab
              tasks={activeProject.tasks}
              onOpenTask={handleOpenEditTask}
              onCreateOnDate={(dateStr) =>
                handleOpenCreateTask("SCHEDULED", dateStr)
              }
            />
          )}

          {activeTab === "kanban" && (
            <KanbanTab
              tasks={activeProject.tasks}
              agents={activeProject.agents}
              selectedAgentFilter={selectedAgentFilter}
              executingTaskId={executingTaskId}
              onChangeAgentFilter={setSelectedAgentFilter}
              onOpenCreate={(col) => handleOpenCreateTask(col)}
              onOpenEdit={handleOpenEditTask}
              onMoveColumn={handleMoveColumn}
              onDeleteTask={handleDeleteTask}
              onExecuteAITask={(t) => handleExecuteAITask(t)}
              onOpenApprovalModal={(tId) => handleOpenApprovalModal(tId)}
              onExportExcelCSV={() => {
                exportProjectTasksToCSV(activeProject);
                showToast("📊 Đã tải file Kế hoạch & Kịch bản (.CSV mở bằng Excel)!");
              }}
            />
          )}

          {activeTab === "analytics" && (
            <AnalyticsTab
              metrics={activeProject.metrics}
              healthScore={activeProject.healthScore}
              projectName={activeProject.name}
              dataSource={activeProject.dataSource}
              onOpenRealConnections={() => setActiveTab("adops")}
            />
          )}

          {activeTab === "autopilot" && (
            <AutopilotTab
              agents={activeProject.agents}
              tasks={activeProject.tasks}
              onToggleAutopilot={handleToggleAutopilot}
              onJumpToAgentTasks={handleJumpToAgentTasks}
            />
          )}
        </main>

        {sidebarOpen && (
          <AutopilotSidebar
            agents={activeProject.agents}
            onToggleAutopilot={handleToggleAutopilot}
            onJumpToAgentTasks={handleJumpToAgentTasks}
          />
        )}
      </div>

      {/* Modals */}
      <TaskModal
        open={modalOpen}
        task={editingTask}
        defaultColumn={defaultColumn}
        defaultDate={defaultDate}
        defaultAssigneeId={defaultAssigneeId}
        agents={activeProject.agents}
        saving={savingTask}
        gameName={activeProject.name}
        regeneratingImage={
          Boolean(editingTask && regeneratingImageTaskId === editingTask.id)
        }
        runningAIText={
          Boolean(editingTask && executingTaskId === editingTask.id)
        }
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onRegenerateImage={handleRegenerateImage}
        onRunAIText={(t) => handleExecuteAITask(t)}
      />

      <AISettingsModal
        open={aiSettingsOpen}
        onClose={() => setAiSettingsOpen(false)}
        onUpdated={(hasKey) => setHasCustomAIKey(hasKey)}
      />

      <LaunchGameBriefModal
        open={launchModalOpen}
        launching={launchingBrief}
        onClose={() => setLaunchModalOpen(false)}
        onLaunch={handleLaunchNewGameBrief}
      />

      <ApprovalReviewModal
        open={approvalModalOpen}
        project={activeProject}
        pendingTasks={pendingTasks}
        initialTaskId={approvalInitialTaskId}
        processing={processingApproval}
        regeneratingImageTaskId={regeneratingImageTaskId}
        onClose={() => setApprovalModalOpen(false)}
        onApproveAndSchedule={handleApproveCreative}
        onBulkApproveAll={handleBulkApproveTasks}
        onOpenInBannerStudio={(task) => {
          setStudioInitialTask(task);
          setActiveTab("studio");
        }}
        onRequestAIRevision={handleRequestAIRevision}
        onRegenerateImage={handleRegenerateImage}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-cyan-500/40 bg-slate-950 px-4 py-2 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
