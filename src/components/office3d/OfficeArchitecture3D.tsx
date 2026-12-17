"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { OFFICE_ZONES_3D } from "./officeLayout";

interface OfficeArchitecture3DProps {
  pendingCount: number;
  approvedCount: number;
  isAtRisk: boolean;
  selectedZone: string | null;
  showZoneSigns: boolean;
  onSelectZone: (zoneKey: string) => void;
  onOpenApprovalQueue: () => void;
}

/** Bàn làm việc Gỗ Sồi + Khung Trắng + Ghế Gaming Pastel & Cây Sen Đá Mini */
function CozyGamingDesk({
  position,
  rotationY = 0,
  accentColor = "#ec4899",
  dualMonitor = true,
}: {
  position: [number, number, number];
  rotationY?: number;
  accentColor?: string;
  dualMonitor?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Mặt bàn gỗ sồi bo góc ấm áp */}
      <RoundedBox
        args={[1.7, 0.09, 0.86]}
        radius={0.04}
        smoothness={3}
        position={[0, 0.72, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f6ad55" roughness={0.55} />
      </RoundedBox>

      {/* Dải đèn LED RGB gầm bàn */}
      <mesh position={[0, 0.67, 0.39]}>
        <boxGeometry args={[1.52, 0.025, 0.03]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Chân bàn sơn trắng kem tinh tế */}
      <RoundedBox
        args={[0.08, 0.7, 0.72]}
        radius={0.03}
        position={[-0.73, 0.35, 0]}
        castShadow
      >
        <meshStandardMaterial color="#f8fafc" />
      </RoundedBox>
      <RoundedBox
        args={[0.08, 0.7, 0.72]}
        radius={0.03}
        position={[0.73, 0.35, 0]}
        castShadow
      >
        <meshStandardMaterial color="#f8fafc" />
      </RoundedBox>

      {/* Màn hình viền trắng hiện đại + Giao diện Game rực rỡ */}
      {dualMonitor ? (
        <>
          <group position={[-0.37, 1.05, -0.22]} rotation={[0, 0.18, 0]}>
            <RoundedBox args={[0.66, 0.42, 0.05]} radius={0.02} castShadow>
              <meshStandardMaterial color="#f8fafc" />
            </RoundedBox>
            <mesh position={[0, 0, 0.028]}>
              <planeGeometry args={[0.6, 0.36]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={0.75}
              />
            </mesh>
          </group>
          <group position={[0.37, 1.05, -0.22]} rotation={[0, -0.18, 0]}>
            <RoundedBox args={[0.66, 0.42, 0.05]} radius={0.02} castShadow>
              <meshStandardMaterial color="#f8fafc" />
            </RoundedBox>
            <mesh position={[0, 0, 0.028]}>
              <planeGeometry args={[0.6, 0.36]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#0284c7"
                emissiveIntensity={0.7}
              />
            </mesh>
          </group>
        </>
      ) : (
        <group position={[0, 1.05, -0.2]}>
          <RoundedBox args={[0.8, 0.44, 0.05]} radius={0.025} castShadow>
            <meshStandardMaterial color="#f8fafc" />
          </RoundedBox>
          <mesh position={[0, 0, 0.028]}>
            <planeGeometry args={[0.73, 0.38]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      )}

      {/* Bàn phím cơ trắng + Pad chuột Pastel */}
      <mesh position={[0, 0.77, 0.13]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.72, 0.28]} />
        <meshStandardMaterial color={accentColor} transparent opacity={0.35} />
      </mesh>
      <RoundedBox
        args={[0.44, 0.03, 0.16]}
        radius={0.01}
        position={[-0.05, 0.78, 0.13]}
      >
        <meshStandardMaterial color="#ffffff" />
      </RoundedBox>

      {/* Chậu sen đá mini xinh xắn trên góc bàn */}
      <group position={[0.66, 0.81, -0.22]}>
        <mesh>
          <cylinderGeometry args={[0.065, 0.05, 0.09, 12]} />
          <meshStandardMaterial color="#fef08a" />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color="#34d399" />
        </mesh>
      </group>

      {/* Ghế Gaming Pastel bo tròn có gối tựa cổ */}
      <group position={[0, 0, 0.62]}>
        <RoundedBox
          args={[0.52, 0.1, 0.5]}
          radius={0.04}
          position={[0, 0.42, 0]}
          castShadow
        >
          <meshStandardMaterial color="#ffffff" />
        </RoundedBox>
        <RoundedBox
          args={[0.48, 0.62, 0.1]}
          radius={0.045}
          position={[0, 0.76, 0.22]}
          castShadow
        >
          <meshStandardMaterial color={accentColor} roughness={0.5} />
        </RoundedBox>
        {/* Gối tựa lưng trắng nhỏ */}
        <RoundedBox
          args={[0.26, 0.12, 0.06]}
          radius={0.03}
          position={[0, 0.94, 0.17]}
        >
          <meshStandardMaterial color="#ffffff" />
        </RoundedBox>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.42, 10]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.04, 12]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
      </group>
    </group>
  );
}

/** Cây xanh tròn trĩnh dễ thương phong cách Animal Crossing */
function CozyTreePlant({
  position,
  sakura = false,
  scale = 1,
}: {
  position: [number, number, number];
  sakura?: boolean;
  scale?: number;
}) {
  const leafMain = sakura ? "#f9a8d4" : "#34d399";
  const leafLight = sakura ? "#fbcfe8" : "#6ee7b7";
  const leafDark = sakura ? "#f472b6" : "#10b981";

  return (
    <group position={position} scale={scale}>
      {/* Chậu gốm trắng - gỗ */}
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.48, 16]} />
        <meshStandardMaterial color="#fff7ed" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.47, 0]}>
        <torusGeometry args={[0.27, 0.03, 10, 20]} />
        <meshStandardMaterial color="#fdba74" />
      </mesh>
      {/* Thân gỗ */}
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.48, 10]} />
        <meshStandardMaterial color="#92400e" />
      </mesh>
      {/* Tán lá bông tròn mềm mại */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.42, 18, 18]} />
        <meshStandardMaterial color={leafMain} roughness={0.65} />
      </mesh>
      <mesh position={[0.24, 1.18, 0.12]} castShadow>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color={leafLight} roughness={0.65} />
      </mesh>
      <mesh position={[-0.22, 0.98, -0.1]} castShadow>
        <sphereGeometry args={[0.26, 16, 16]} />
        <meshStandardMaterial color={leafDark} roughness={0.65} />
      </mesh>
    </group>
  );
}

/** Trạm Hologram UA Core với cột biểu đồ 3D chuyển động & vòng sáng đôi */
function LivelyHologramCore({
  position,
  isAtRisk,
}: {
  position: [number, number, number];
  isAtRisk: boolean;
}) {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const crystalRef = useRef<THREE.Mesh>(null);
  const barsRef = useRef<THREE.Group>(null);

  const coreColor = isAtRisk ? "#f59e0b" : "#06b6d4";
  const subColor = isAtRisk ? "#fb7185" : "#a855f7";

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.95;
      ring1Ref.current.rotation.x = Math.PI / 2 + Math.sin(t * 1.5) * 0.18;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 1.3;
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 1.6;
      crystalRef.current.position.y = 1.52 + Math.sin(t * 2.6) * 0.1;
    }
    if (barsRef.current) {
      barsRef.current.rotation.y += delta * 0.5;
      barsRef.current.children.forEach((child, i) => {
        const s = 0.65 + Math.sin(t * 3 + i * 1.3) * 0.35;
        child.scale.y = s;
      });
    }
  });

  return (
    <group position={position}>
      {/* Bệ trắng viền vàng-cyan sang trọng */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.22, 0.36, 28]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.96, 32]} />
        <meshStandardMaterial
          color={coreColor}
          emissive={coreColor}
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* Luồng sáng Hologram trong suốt */}
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.62, 0.86, 1.85, 24, 1, true]} />
        <meshStandardMaterial
          color={coreColor}
          emissive={coreColor}
          emissiveIntensity={0.65}
          transparent
          opacity={0.16}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Các cột biểu đồ ROAS 3D bay lơ lửng bên trong Hologram */}
      <group ref={barsRef} position={[0, 0.85, 0]}>
        {[0, 1, 2, 3].map((i) => {
          const angle = (i * Math.PI) / 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.42, 0.2, Math.sin(angle) * 0.42]}
            >
              <boxGeometry args={[0.12, 0.55, 0.12]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? coreColor : subColor}
                emissive={i % 2 === 0 ? coreColor : subColor}
                emissiveIntensity={1.4}
              />
            </mesh>
          );
        })}
      </group>

      <mesh ref={ring1Ref} position={[0, 1.42, 0]}>
        <torusGeometry args={[0.84, 0.032, 12, 36]} />
        <meshStandardMaterial
          color={coreColor}
          emissive={coreColor}
          emissiveIntensity={1.8}
        />
      </mesh>
      <mesh
        ref={ring2Ref}
        position={[0, 1.42, 0]}
        rotation={[Math.PI / 3, 0, 0]}
      >
        <torusGeometry args={[0.6, 0.025, 12, 32]} />
        <meshStandardMaterial
          color={subColor}
          emissive={subColor}
          emissiveIntensity={1.5}
        />
      </mesh>

      <mesh ref={crystalRef} position={[0, 1.52, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={coreColor}
          emissiveIntensity={1.9}
        />
      </mesh>

      <pointLight
        position={[0, 1.6, 0]}
        color={coreColor}
        intensity={2.6}
        distance={7}
      />
    </group>
  );
}

/** Ngôi sao Cúp Vàng xoay nhẹ trên Bàn Kiểm Duyệt Trung Tâm */
function FloatingApprovalStar() {
  const starRef = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (starRef.current) {
      starRef.current.rotation.y += delta * 1.4;
      starRef.current.position.y =
        1.32 + Math.sin(state.clock.elapsedTime * 2.5) * 0.07;
    }
  });
  return (
    <mesh ref={starRef} position={[0, 1.32, 0]} castShadow>
      <octahedronGeometry args={[0.24, 0]} />
      <meshStandardMaterial
        color="#fde047"
        emissive="#f59e0b"
        emissiveIntensity={1.2}
        metalness={0.4}
        roughness={0.2}
      />
    </mesh>
  );
}

export function OfficeArchitecture3D({
  pendingCount,
  approvedCount,
  isAtRisk,
  selectedZone,
  showZoneSigns,
  onSelectZone,
  onOpenApprovalQueue,
}: OfficeArchitecture3DProps) {
  return (
    <group>
      {/* Hạt sáng lung linh bay nhẹ nhàng khắp không gian Văn phòng */}
      <Sparkles
        count={65}
        scale={[24, 5, 16]}
        position={[0, 2.2, 0]}
        size={2.8}
        speed={0.35}
        color="#fde68a"
      />

      {/* ================================================================= */}
      {/* ĐẾ DIORAMA GỖ ÓC CHÓ & SÀN GỖ SỒI ẤM ÁP                          */}
      {/* ================================================================= */}
      {/* Đế gỗ dày bên dưới như bàn sa bàn mô hình cao cấp */}
      <RoundedBox
        args={[26.6, 0.45, 18.6]}
        radius={0.18}
        smoothness={4}
        position={[0, -0.34, 0]}
      >
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </RoundedBox>

      {/* Mặt sàn gỗ Birch / Kem Sáng ấm áp */}
      <RoundedBox
        args={[25.8, 0.24, 17.8]}
        radius={0.1}
        smoothness={4}
        position={[0, -0.11, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#fef9ec" roughness={0.75} />
      </RoundedBox>

      {/* Lối đi hành lang lát gạch kem nhạt có chấm đèn dẫn đường */}
      <mesh position={[0, 0.012, -1.95]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[23.8, 1.05]} />
        <meshStandardMaterial color="#fde68a" transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.012, 2.15]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[23.8, 1.05]} />
        <meshStandardMaterial color="#fde68a" transparent opacity={0.45} />
      </mesh>

      {/* ================================================================= */}
      {/* THẢM LÔNG MỀM BO TRÒN CHO 6 BỘ PHẬN + KHU BOBA & ARCADE LOUNGE     */}
      {/* ================================================================= */}
      {OFFICE_ZONES_3D.map((z) => {
        const isSelected = selectedZone === z.key;
        return (
          <group key={z.key} position={[z.center[0], 0.02, z.center[1]]}>
            <RoundedBox
              args={[z.size[0], 0.04, z.size[1]]}
              radius={0.18}
              smoothness={3}
              receiveShadow
              onClick={(e) => {
                e.stopPropagation();
                onSelectZone(z.key);
              }}
            >
              <meshStandardMaterial
                color={z.color}
                transparent
                opacity={isSelected ? 0.34 : 0.19}
                roughness={0.9}
              />
            </RoundedBox>

            {/* Viền chỉ khâu sáng quanh thảm */}
            <mesh position={[0, 0.025, -z.size[1] / 2 + 0.06]}>
              <boxGeometry args={[z.size[0] - 0.3, 0.02, 0.07]} />
              <meshStandardMaterial
                color={z.color}
                emissive={z.color}
                emissiveIntensity={isSelected ? 1.2 : 0.45}
              />
            </mesh>

            {/* Biển tên Khu vực bo tròn xinh xắn */}
            {showZoneSigns && z.key !== "APPROVAL" && (
              <Html
                position={[0, 2.45, -z.size[1] / 2 + 0.3]}
                center
                zIndexRange={[8, 0]}
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectZone(z.key);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectZone(z.key);
                  }}
                  className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md backdrop-blur transition hover:scale-105"
                >
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: z.color }}
                  />
                  {z.title}
                </button>
              </Html>
            )}
          </group>
        );
      })}

      {/* ================================================================= */}
      {/* TƯỜNG CUTAWAY KEM ẤM + ỐP GỖ + CỬA SỔ NẮNG + TRANH POSTER NEON     */}
      {/* ================================================================= */}
      {/* Tường sau kem sáng */}
      <RoundedBox
        args={[25.8, 3.1, 0.22]}
        radius={0.08}
        position={[0, 1.55, -8.8]}
        receiveShadow
      >
        <meshStandardMaterial color="#fff7ed" roughness={0.65} />
      </RoundedBox>
      {/* Ốp chân tường gỗ sồi */}
      <mesh position={[0, 0.45, -8.67]}>
        <boxGeometry args={[25.5, 0.9, 0.05]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.7} />
      </mesh>

      {/* 3 Khung Cửa Sổ Lớn Đón Ánh Nắng Hoàng Hôn / Bầu Trời */}
      {[-8.8, 0, 8.8].map((wx, idx) => (
        <group key={idx} position={[wx, 1.85, -8.66]}>
          <RoundedBox args={[4.4, 1.65, 0.08]} radius={0.04}>
            <meshStandardMaterial color="#92400e" />
          </RoundedBox>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[4.1, 1.4]} />
            <meshStandardMaterial
              color={idx === 1 ? "#bae6fd" : "#fed7aa"}
              emissive={idx === 1 ? "#38bdf8" : "#fb923c"}
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      ))}

      {/* Tường trái + Tranh Poster Game đóng khung Neon */}
      <RoundedBox
        args={[0.22, 3.1, 17.8]}
        radius={0.08}
        position={[-12.8, 1.55, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#fff7ed" roughness={0.65} />
      </RoundedBox>
      <mesh position={[-12.67, 0.45, 0]}>
        <boxGeometry args={[0.05, 0.9, 17.5]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.7} />
      </mesh>

      {/* 3 Khung Poster Game Art phát sáng treo trên tường trái */}
      {[
        { z: -5.2, c: "#818cf8" },
        { z: 0.2, c: "#f472b6" },
        { z: 5.2, c: "#22d3ee" },
      ].map((poster, i) => (
        <group
          key={i}
          position={[-12.65, 1.85, poster.z]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <RoundedBox args={[2.1, 1.35, 0.06]} radius={0.03}>
            <meshStandardMaterial color="#1e1b4b" />
          </RoundedBox>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[1.92, 1.18]} />
            <meshStandardMaterial
              color={poster.c}
              emissive={poster.c}
              emissiveIntensity={0.7}
            />
          </mesh>
        </group>
      ))}

      {/* Vách kính khung gỗ sang trọng ngăn giữa 3 phòng phía trên */}
      <group position={[-5.1, 1.25, -5.3]}>
        <mesh>
          <boxGeometry args={[0.08, 2.5, 5.1]} />
          <meshStandardMaterial
            color="#bae6fd"
            transparent
            opacity={0.35}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.12, 0.08, 5.15]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
      </group>
      <group position={[4.9, 1.25, -5.3]}>
        <mesh>
          <boxGeometry args={[0.08, 2.5, 5.1]} />
          <meshStandardMaterial
            color="#bae6fd"
            transparent
            opacity={0.35}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.12, 0.08, 5.15]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* TRẠM 1: PHÒNG CHIẾN LƯỢC UA (-8.8, -5.2)                           */}
      {/* ================================================================= */}
      <group position={[-8.8, 0, -5.2]}>
        {/* Bàn họp Oval Gỗ Sồi Bo Tròn */}
        <RoundedBox
          args={[2.25, 0.11, 1.42]}
          radius={0.05}
          position={[0, 0.74, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#d97706" roughness={0.5} />
        </RoundedBox>
        <RoundedBox
          args={[1.1, 0.72, 0.65]}
          radius={0.08}
          position={[0, 0.36, 0]}
          castShadow
        >
          <meshStandardMaterial color="#fef3c7" />
        </RoundedBox>
        {/* Sa bàn Chiến thuật phát sáng giữa bàn họp */}
        <mesh position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.45, 0.85]} />
          <meshStandardMaterial
            color="#818cf8"
            emissive="#6366f1"
            emissiveIntensity={0.85}
          />
        </mesh>
        {/* Kệ sách & Cúp Vàng Game Of The Year sát vách */}
        <group position={[-2.4, 0, -2.1]}>
          <RoundedBox
            args={[1.2, 1.8, 0.42]}
            radius={0.04}
            position={[0, 0.9, 0]}
            castShadow
          >
            <meshStandardMaterial color="#b45309" />
          </RoundedBox>
          {[-0.35, -0.12, 0.12, 0.34].map((bx, bi) => (
            <mesh key={bi} position={[bx, 1.25, 0.05]}>
              <boxGeometry args={[0.16, 0.38, 0.28]} />
              <meshStandardMaterial
                color={["#f472b6", "#38bdf8", "#4ade80", "#facc15"][bi]}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================================================================= */}
      {/* TRẠM 2: STUDIO CREATIVE & GAME ADS (4 Bàn Đôi + Tượng Mascot Cute)  */}
      {/* ================================================================= */}
      <CozyGamingDesk
        position={[-2.4, 0, -6.4]}
        accentColor="#ec4899"
        dualMonitor
      />
      <CozyGamingDesk
        position={[2.4, 0, -6.4]}
        accentColor="#14b8a6"
        dualMonitor
      />
      <CozyGamingDesk
        position={[-2.4, 0, -4.2]}
        accentColor="#f59e0b"
        dualMonitor
      />
      <CozyGamingDesk
        position={[2.4, 0, -4.2]}
        accentColor="#f43f5e"
        dualMonitor
      />

      {/* Tượng Linh Vật Slime / Mascot Game siêu đáng yêu giữa Studio Creative */}
      <group position={[0, 0, -6.9]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.48, 0.44, 20]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.68, 0]} scale={[1.1, 0.9, 1.1]} castShadow>
          <sphereGeometry args={[0.34, 20, 20]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} />
        </mesh>
        {/* Mắt của tượng Mascot */}
        <mesh position={[-0.11, 0.7, 0.32]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.11, 0.7, 0.32]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* TRẠM 3: BÀN KIỂM DUYỆT CREATIVE TRUNG TÂM (-1.2, 0.3)             */}
      {/* ================================================================= */}
      <group
        position={[-1.2, 0, 0.3]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenApprovalQueue();
        }}
      >
        {/* Quầy Đảo Tròn Đá Trắng Viền Vàng Gold Sang Trọng */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.48, 1.56, 0.9, 28]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[1.55, 1.55, 0.08, 28]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.65}
          />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 0.08, 28]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={0.5}
          />
        </mesh>

        <FloatingApprovalStar />

        <Html position={[0, 2.22, 0]} center zIndexRange={[14, 0]}>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onOpenApprovalQueue();
            }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenApprovalQueue();
            }}
            className="pointer-events-auto whitespace-nowrap rounded-2xl border-2 border-amber-300 bg-slate-900/95 px-3.5 py-1.5 text-left text-white shadow-xl backdrop-blur transition hover:scale-105"
          >
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
              ⭐ Bàn Kiểm Duyệt Creative
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] font-black">
              <span className="text-amber-300">
                ⏳ Chờ duyệt: {pendingCount}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-emerald-400">
                ✓ Đã duyệt: {approvedCount}
              </span>
            </div>
          </button>
        </Html>
      </group>

      {/* ================================================================= */}
      {/* TRẠM 4: TRẠM PHÁT HÀNH & GÓC STREAMER LUNG LINH (-8.4, 5.3)        */}
      {/* ================================================================= */}
      <CozyGamingDesk
        position={[-10.3, 0, 3.9]}
        accentColor="#3b82f6"
        dualMonitor
      />
      <CozyGamingDesk
        position={[-6.7, 0, 3.9]}
        accentColor="#06b6d4"
        dualMonitor={false}
      />
      {/* Góc Streamer Hồng Neon + Đèn Ring Light Đôi */}
      <CozyGamingDesk
        position={[-10.3, 0, 6.1]}
        accentColor="#f472b6"
        dualMonitor
      />
      <group position={[-10.3, 1.55, 5.72]}>
        <mesh>
          <torusGeometry args={[0.24, 0.03, 10, 24]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#f472b6"
            emissiveIntensity={1.6}
          />
        </mesh>
        <pointLight color="#f472b6" intensity={1.2} distance={3.5} />
      </group>
      <CozyGamingDesk
        position={[-6.7, 0, 6.1]}
        accentColor="#22c55e"
        dualMonitor={false}
      />

      {/* ================================================================= */}
      {/* TRẠM 5: TRUNG TÂM TỐI ƯU UA & HOLOGRAM AI (1.8, 5.3)              */}
      {/* ================================================================= */}
      <LivelyHologramCore position={[1.8, 0, 5.3]} isAtRisk={isAtRisk} />
      <CozyGamingDesk
        position={[-0.7, 0, 5.3]}
        rotationY={Math.PI / 2}
        accentColor="#0ea5e9"
        dualMonitor
      />
      <CozyGamingDesk
        position={[4.3, 0, 5.3]}
        rotationY={-Math.PI / 2}
        accentColor="#38bdf8"
        dualMonitor
      />

      {/* ================================================================= */}
      {/* TRẠM 6: PHÒNG TELEMETRY & PHÂN TÍCH ROAS (8.8, -5.2)               */}
      {/* ================================================================= */}
      <CozyGamingDesk
        position={[8.8, 0, -5.5]}
        accentColor="#a855f7"
        dualMonitor
      />
      {/* Tủ Server Trắng Neon Hiện Đại */}
      <group position={[11.1, 0, -6.7]}>
        <RoundedBox
          args={[0.88, 2.15, 0.78]}
          radius={0.07}
          position={[0, 1.07, 0]}
          castShadow
        >
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </RoundedBox>
        {[0.45, 0.85, 1.25, 1.65].map((yPos, i) => (
          <mesh key={i} position={[0, yPos, 0.4]}>
            <planeGeometry args={[0.64, 0.1]} />
            <meshStandardMaterial
              color="#a855f7"
              emissive={i % 2 === 0 ? "#c084fc" : "#22d3ee"}
              emissiveIntensity={1.4}
            />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* KHU GIẢI LAO: QUẦY TRÀ SỮA BOBA, MÁY GACHA, ARCADE ĐÔI & SOFA     */}
      {/* ================================================================= */}
      <group position={[9.2, 0, 5.3]}>
        {/* Sofa Pastel San Hô êm ái + Gối ôm đủ màu */}
        <RoundedBox
          args={[2.5, 0.44, 0.92]}
          radius={0.14}
          position={[-0.8, 0.28, 0.95]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#fda4af" roughness={0.75} />
        </RoundedBox>
        <RoundedBox
          args={[2.5, 0.5, 0.24]}
          radius={0.1}
          position={[-0.8, 0.64, 1.3]}
          castShadow
        >
          <meshStandardMaterial color="#fb7185" roughness={0.75} />
        </RoundedBox>
        {/* Gối tựa nhỏ xinh trên Sofa */}
        {[-1.55, -0.8, -0.05].map((px, pi) => (
          <RoundedBox
            key={pi}
            args={[0.32, 0.28, 0.14]}
            radius={0.06}
            position={[px, 0.6, 1.12]}
            rotation={[0.2, 0.15 * (pi - 1), 0]}
          >
            <meshStandardMaterial
              color={["#fde047", "#ffffff", "#38bdf8"][pi]}
            />
          </RoundedBox>
        ))}

        {/* Bàn trà gỗ tròn + Khay bánh ngọt */}
        <mesh position={[-0.75, 0.34, -0.05]} castShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.08, 22]} />
          <meshStandardMaterial color="#fbbf24" />
        </mesh>
        <mesh position={[-0.75, 0.17, -0.05]}>
          <cylinderGeometry args={[0.08, 0.22, 0.34, 14]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>

        {/* Máy Điện Tử Thùng Arcade Pastel Cyan & Hồng */}
        <group position={[1.85, 0, -1.4]} rotation={[0, -Math.PI / 4, 0]}>
          <RoundedBox
            args={[0.88, 1.92, 0.78]}
            radius={0.08}
            position={[0, 0.96, 0]}
            castShadow
          >
            <meshStandardMaterial color="#6366f1" />
          </RoundedBox>
          <mesh position={[0, 1.25, 0.4]}>
            <planeGeometry args={[0.68, 0.54]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#22d3ee"
              emissiveIntensity={1.4}
            />
          </mesh>
          <mesh position={[0, 1.76, 0.4]}>
            <planeGeometry args={[0.72, 0.2]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#facc15"
              emissiveIntensity={1.3}
            />
          </mesh>
        </group>

        {/* Máy Quay Trứng Gacha Capsule Dễ Thương! */}
        <group position={[0.75, 0, -1.85]}>
          <RoundedBox
            args={[0.58, 0.82, 0.58]}
            radius={0.06}
            position={[0, 0.41, 0]}
            castShadow
          >
            <meshStandardMaterial color="#f43f5e" />
          </RoundedBox>
          <mesh position={[0, 1.12, 0]}>
            <sphereGeometry args={[0.34, 18, 18]} />
            <meshStandardMaterial
              color="#ffffff"
              transparent
              opacity={0.42}
              roughness={0.1}
            />
          </mesh>
          {/* Các quả bóng Gacha nhiều màu bên trong lồng kính */}
          {[
            [-0.1, 1.02, 0.08, "#fde047"],
            [0.12, 1.05, -0.05, "#38bdf8"],
            [0, 1.16, 0.1, "#f472b6"],
            [-0.08, 1.14, -0.1, "#4ade80"],
          ].map(([gx, gy, gz, gc], gi) => (
            <mesh key={gi} position={[gx as number, gy as number, gz as number]}>
              <sphereGeometry args={[0.085, 10, 10]} />
              <meshStandardMaterial color={gc as string} />
            </mesh>
          ))}
        </group>

        {/* Quầy Trà Sữa Boba & Cà Phê Ấm Cúng + Đèn Thả Trần Vàng Ấm */}
        <RoundedBox
          args={[1.45, 1.04, 0.68]}
          radius={0.07}
          position={[1.7, 0.52, 1.1]}
          castShadow
        >
          <meshStandardMaterial color="#f59e0b" roughness={0.6} />
        </RoundedBox>
        <RoundedBox
          args={[1.52, 0.08, 0.74]}
          radius={0.03}
          position={[1.7, 1.06, 1.1]}
        >
          <meshStandardMaterial color="#ffffff" />
        </RoundedBox>
        <RoundedBox
          args={[0.44, 0.38, 0.36]}
          radius={0.04}
          position={[1.7, 1.28, 1.1]}
          castShadow
        >
          <meshStandardMaterial color="#fca5a5" />
        </RoundedBox>
        <pointLight
          position={[1.5, 2.2, 0.9]}
          color="#fde68a"
          intensity={1.8}
          distance={5}
        />
      </group>

      {/* ================================================================= */}
      {/* CÂY HOA ANH ĐÀO SAKURA HỒNG & CÂY XANH QUANH VĂN PHÒNG             */}
      {/* ================================================================= */}
      <CozyTreePlant position={[11.7, 0, 2.7]} sakura scale={1.18} />
      <CozyTreePlant position={[-11.8, 0, -7.8]} sakura scale={1.08} />
      <CozyTreePlant position={[-4.5, 0, -7.8]} scale={0.95} />
      <CozyTreePlant position={[4.4, 0, -7.8]} scale={0.95} />
      <CozyTreePlant position={[-11.8, 0, 2.7]} scale={1.05} />
      <CozyTreePlant position={[5.6, 0, 2.8]} sakura scale={0.92} />
    </group>
  );
}
