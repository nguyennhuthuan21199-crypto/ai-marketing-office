import { AgentDTO } from "@/types/office";

export interface Point3D {
  x: number;
  z: number;
  rotY: number;
  pose: "SIT" | "STAND" | "APPROVAL" | "LOUNGE";
}

export interface ZoneFloorDef {
  key: string;
  title: string;
  subtitle: string;
  center: [number, number]; // [x, z]
  size: [number, number]; // [width, depth]
  color: string;
  cameraTarget: [number, number, number];
  zoom: number;
}

export const OFFICE_ZONES_3D: ZoneFloorDef[] = [
  {
    key: "STRATEGY",
    title: "1. Phòng Chiến Lược UA",
    subtitle: "CMO & LiveOps Planner",
    center: [-8.8, -5.2],
    size: [6.6, 5.4],
    color: "#6366f1",
    cameraTarget: [-8.8, 0, -5.2],
    zoom: 52,
  },
  {
    key: "CREATIVE",
    title: "2. Studio Game Ads",
    subtitle: "Hook 3s · ASO · Key Art · Gameplay VFX",
    center: [0.0, -5.2],
    size: [8.6, 5.4],
    color: "#ec4899",
    cameraTarget: [0, 0, -5.2],
    zoom: 48,
  },
  {
    key: "ANALYTICS",
    title: "6. Phòng Telemetry & ROAS",
    subtitle: "CPI · CTR · Retention D1/D7",
    center: [8.8, -5.2],
    size: [6.6, 5.4],
    color: "#a855f7",
    cameraTarget: [8.8, 0, -5.2],
    zoom: 52,
  },
  {
    key: "APPROVAL",
    title: "3. Bàn Kiểm Duyệt Trung Tâm",
    subtitle: "QA Policy & Phê duyệt Human-in-the-loop",
    center: [-1.2, 0.3],
    size: [5.8, 3.6],
    color: "#f59e0b",
    cameraTarget: [-1.2, 0, 0.3],
    zoom: 55,
  },
  {
    key: "PUBLISHING",
    title: "4. Trạm Phát Hành & Streamer",
    subtitle: "Multi-channel · Giftcode · KOL · Discord",
    center: [-8.4, 5.3],
    size: [7.4, 5.2],
    color: "#3b82f6",
    cameraTarget: [-8.4, 0, 5.3],
    zoom: 50,
  },
  {
    key: "OPTIMIZATION",
    title: "5. Hologram UA Core",
    subtitle: "Bidding CPI/tROAS & Playable IPM",
    center: [1.8, 5.3],
    size: [6.4, 5.2],
    color: "#06b6d4",
    cameraTarget: [1.8, 0, 5.3],
    zoom: 52,
  },
  {
    key: "LOUNGE",
    title: "Arcade & Coffee Lounge",
    subtitle: "Khu giải lao khi Agent rảnh",
    center: [9.2, 5.3],
    size: [5.8, 5.2],
    color: "#10b981",
    cameraTarget: [9.2, 0, 5.3],
    zoom: 52,
  },
];

// Tọa độ ghế ngồi làm việc chính xác của từng Agent trong 14 AI Agents (khớp với vị trí bàn 3D!)
export const AGENT_WORKSTATIONS: Record<string, Point3D> = {
  // Zone 1: Phòng Chiến Lược UA (bàn họp chiến thuật trung tâm [-8.8, -5.2])
  cmo: { x: -10.2, z: -5.2, rotY: Math.PI / 2, pose: "SIT" },
  planner: { x: -7.4, z: -5.2, rotY: -Math.PI / 2, pose: "SIT" },

  // Zone 2: Studio Creative & Game Ads (4 bàn đôi [-2.6, -6.2], [2.6, -6.2], [-2.6, -4.0], [2.6, -4.0])
  copywriter: { x: -2.4, z: -5.8, rotY: Math.PI, pose: "SIT" },
  seo: { x: 2.4, z: -5.8, rotY: Math.PI, pose: "SIT" },
  designer: { x: -2.4, z: -3.6, rotY: Math.PI, pose: "SIT" },
  video: { x: 2.4, z: -3.6, rotY: Math.PI, pose: "SIT" },

  // Zone 3: Bàn Kiểm Duyệt Trung Tâm ([-1.2, 0.3])
  qa: { x: -1.2, z: -0.55, rotY: 0, pose: "SIT" },

  // Zone 4: Trạm Phát Hành & Streamer ([-10.4, 4.3], [-6.6, 4.3], [-10.4, 6.5], [-6.6, 6.5])
  publisher: { x: -10.3, z: 4.5, rotY: Math.PI, pose: "SIT" },
  email: { x: -6.7, z: 4.5, rotY: Math.PI, pose: "SIT" },
  kol: { x: -10.3, z: 6.7, rotY: Math.PI, pose: "SIT" },
  community: { x: -6.7, z: 6.7, rotY: Math.PI, pose: "SIT" },

  // Zone 5: Trung Tâm Hologram UA Core ([0.0, 5.3] và [3.6, 5.3] xoay mặt vào trụ Hologram [1.8, 5.3])
  ads: { x: -0.1, z: 5.3, rotY: Math.PI / 2, pose: "SIT" },
  cro: { x: 3.7, z: 5.3, rotY: -Math.PI / 2, pose: "SIT" },

  // Zone 6: Phòng Telemetry & ROAS ([8.8, -5.4])
  analyst: { x: 8.8, z: -4.9, rotY: Math.PI, pose: "SIT" },
};

// Các vị trí đứng xếp hàng quanh Bàn Kiểm Duyệt Trung Tâm khi Agent có bài PENDING_APPROVAL
const APPROVAL_QUEUE_SPOTS: Point3D[] = [
  { x: -3.2, z: 0.4, rotY: Math.PI / 2, pose: "APPROVAL" },
  { x: 0.8, z: 0.4, rotY: -Math.PI / 2, pose: "APPROVAL" },
  { x: -2.3, z: 1.55, rotY: Math.PI, pose: "APPROVAL" },
  { x: -0.1, z: 1.55, rotY: Math.PI, pose: "APPROVAL" },
  { x: -3.0, z: -0.7, rotY: Math.PI / 3, pose: "APPROVAL" },
  { x: 0.6, z: -0.7, rotY: -Math.PI / 3, pose: "APPROVAL" },
];

// Các vị trí nghỉ ngơi uống cà phê / xem máy điện tử thùng tại khu Arcade & Coffee Lounge
const LOUNGE_SPOTS: Point3D[] = [
  { x: 7.6, z: 4.5, rotY: Math.PI / 4, pose: "LOUNGE" },
  { x: 8.9, z: 4.2, rotY: 0, pose: "LOUNGE" },
  { x: 10.6, z: 4.4, rotY: -Math.PI / 3, pose: "LOUNGE" },
  { x: 7.8, z: 6.3, rotY: Math.PI / 2, pose: "LOUNGE" },
  { x: 9.4, z: 6.5, rotY: Math.PI, pose: "LOUNGE" },
  { x: 10.8, z: 6.1, rotY: -Math.PI / 2, pose: "LOUNGE" },
  { x: 8.4, z: 5.4, rotY: 0.4, pose: "LOUNGE" },
];

/**
 * Xác định tọa độ đích 3D thực tế của từng Agent dựa 100% trên trạng thái Kanban:
 * - WORKING / JUST_FINISHED (hoặc đang chạy AI): Ngồi tại đúng bàn chuyên môn của bộ phận mình.
 * - WAITING_APPROVAL: QA ngồi trực tại Bàn Kiểm Duyệt, các Agent khác cầm hồ sơ đứng quanh Bàn Kiểm Duyệt.
 * - IDLE: Đi sang khu Arcade & Coffee Lounge nghỉ ngơi.
 */
export function resolveAgentTargets(
  agents: AgentDTO[],
  executingAgentId?: string | null
): Record<string, Point3D> {
  const targets: Record<string, Point3D> = {};
  let approvalIdx = 0;
  let loungeIdx = 0;

  for (const agent of agents) {
    const desk = AGENT_WORKSTATIONS[agent.code] || {
      x: 0,
      z: 0,
      rotY: 0,
      pose: "STAND",
    };

    if (executingAgentId === agent.id || agent.status === "WORKING") {
      targets[agent.id] = desk;
    } else if (agent.status === "WAITING_APPROVAL") {
      if (agent.code === "qa") {
        targets[agent.id] = desk;
      } else {
        const spot =
          APPROVAL_QUEUE_SPOTS[approvalIdx % APPROVAL_QUEUE_SPOTS.length];
        approvalIdx++;
        targets[agent.id] = spot;
      }
    } else if (agent.status === "JUST_FINISHED") {
      targets[agent.id] = desk;
    } else {
      const spot = LOUNGE_SPOTS[loungeIdx % LOUNGE_SPOTS.length];
      loungeIdx++;
      targets[agent.id] = spot;
    }
  }

  return targets;
}

/**
 * Tính đường đi theo hành lang văn phòng (Waypoint Pathfinding)
 * giúp nhân vật 3D đi dọc lối đi chính (z = -1.9 hoặc z = 2.1), không đi xuyên tường kính/bàn họp.
 */
export function computeCorridorPath(
  from: { x: number; z: number },
  to: { x: number; z: number }
): { x: number; z: number }[] {
  const dx = Math.abs(to.x - from.x);
  const dz = Math.abs(to.z - from.z);

  if (dx + dz < 2.2) {
    return [{ x: to.x, z: to.z }];
  }

  const waypoints: { x: number; z: number }[] = [];
  const fromHallZ = from.z < 0 ? -1.95 : 2.15;
  const toHallZ = to.z < 0 ? -1.95 : 2.15;

  // Bước 1: Đi từ ghế ra hành lang gần nhất
  waypoints.push({ x: from.x, z: fromHallZ });

  // Bước 2: Nếu đổi nửa trên <-> nửa dưới văn phòng, đi vòng qua lối mở hành lang (x = 4.6 hoặc x = -4.8)
  if (fromHallZ !== toHallZ) {
    const crossX = (from.x + to.x) / 2 >= 0 ? 4.8 : -4.8;
    waypoints.push({ x: crossX, z: fromHallZ });
    waypoints.push({ x: crossX, z: toHallZ });
  }

  // Bước 3: Đi dọc hành lang tới ngang vị trí phòng đích
  waypoints.push({ x: to.x, z: toHallZ });

  // Bước 4: Rẽ vào đúng ghế/vị trí đích
  waypoints.push({ x: to.x, z: to.z });

  return waypoints;
}
