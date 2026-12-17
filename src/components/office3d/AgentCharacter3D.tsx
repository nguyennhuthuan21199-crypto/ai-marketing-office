"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { AGENT_STATUS_META, AgentDTO } from "@/types/office";
import { computeCorridorPath, Point3D } from "./officeLayout";

interface AgentCharacter3DProps {
  agent: AgentDTO;
  target: Point3D;
  isSelected: boolean;
  isExecutingAI: boolean;
  labelMode: "COMPACT" | "FULL" | "HIDDEN";
  onSelect: (agent: AgentDTO) => void;
}

interface ChibiStyleProfile {
  hairColor: string;
  hairStyle: "BUNS" | "PONYTAIL" | "SPIKY" | "BOB" | "BEANIE" | "PARTED";
  accessory: "CAT_HEADSET" | "PRO_HEADSET" | "GLASSES" | "BERET" | "CROWN" | "VISOR";
  skinColor: string;
  pantsColor: string;
}

const ROLE_CHIBI_PROFILES: Record<string, ChibiStyleProfile> = {
  cmo: {
    hairColor: "#1e1b4b",
    hairStyle: "PARTED",
    accessory: "CROWN",
    skinColor: "#ffe4d6",
    pantsColor: "#1e293b",
  },
  planner: {
    hairColor: "#7c2d12",
    hairStyle: "PONYTAIL",
    accessory: "GLASSES",
    skinColor: "#ffedd5",
    pantsColor: "#334155",
  },
  copywriter: {
    hairColor: "#db2777",
    hairStyle: "BUNS",
    accessory: "CAT_HEADSET",
    skinColor: "#ffe4e6",
    pantsColor: "#312e81",
  },
  seo: {
    hairColor: "#0f172a",
    hairStyle: "SPIKY",
    accessory: "GLASSES",
    skinColor: "#fde68a",
    pantsColor: "#1e293b",
  },
  designer: {
    hairColor: "#b45309",
    hairStyle: "BOB",
    accessory: "BERET",
    skinColor: "#ffedd5",
    pantsColor: "#3730a3",
  },
  video: {
    hairColor: "#4c1d95",
    hairStyle: "BUNS",
    accessory: "CAT_HEADSET",
    skinColor: "#ffe4d6",
    pantsColor: "#1e293b",
  },
  qa: {
    hairColor: "#1e293b",
    hairStyle: "BOB",
    accessory: "GLASSES",
    skinColor: "#ffedd5",
    pantsColor: "#064e3b",
  },
  publisher: {
    hairColor: "#1d4ed8",
    hairStyle: "SPIKY",
    accessory: "PRO_HEADSET",
    skinColor: "#ffe4d6",
    pantsColor: "#1e293b",
  },
  email: {
    hairColor: "#9a3412",
    hairStyle: "PONYTAIL",
    accessory: "GLASSES",
    skinColor: "#ffe4e6",
    pantsColor: "#334155",
  },
  kol: {
    hairColor: "#f472b6",
    hairStyle: "BUNS",
    accessory: "CAT_HEADSET",
    skinColor: "#ffe4e6",
    pantsColor: "#4c1d95",
  },
  community: {
    hairColor: "#115e59",
    hairStyle: "BEANIE",
    accessory: "PRO_HEADSET",
    skinColor: "#ffedd5",
    pantsColor: "#1e293b",
  },
  ads: {
    hairColor: "#0f172a",
    hairStyle: "SPIKY",
    accessory: "VISOR",
    skinColor: "#ffe4d6",
    pantsColor: "#0f172a",
  },
  cro: {
    hairColor: "#6d28d9",
    hairStyle: "BOB",
    accessory: "VISOR",
    skinColor: "#ffe4e6",
    pantsColor: "#334155",
  },
  analyst: {
    hairColor: "#312e81",
    hairStyle: "PARTED",
    accessory: "GLASSES",
    skinColor: "#ffedd5",
    pantsColor: "#1e1b4b",
  },
};

export function AgentCharacter3D({
  agent,
  target,
  isSelected,
  isExecutingAI,
  labelMode,
  onSelect,
}: AgentCharacter3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const workSparkRef = useRef<THREE.Group>(null);

  const posRef = useRef<{ x: number; z: number }>({
    x: target.x,
    z: target.z,
  });
  const rotYRef = useRef<number>(target.rotY);
  const waypointsRef = useRef<{ x: number; z: number }[]>([]);
  const prevTargetRef = useRef<{ x: number; z: number }>({
    x: target.x,
    z: target.z,
  });

  const [isWalking, setIsWalking] = useState(false);
  const [hovered, setHovered] = useState(false);

  const profile = useMemo<ChibiStyleProfile>(
    () =>
      ROLE_CHIBI_PROFILES[agent.code] || {
        hairColor: "#3b2219",
        hairStyle: "BOB",
        accessory: "PRO_HEADSET",
        skinColor: "#ffe4d6",
        pantsColor: "#1e293b",
      },
    [agent.code]
  );

  useEffect(() => {
    const dist = Math.hypot(
      target.x - prevTargetRef.current.x,
      target.z - prevTargetRef.current.z
    );
    if (dist > 0.15) {
      prevTargetRef.current = { x: target.x, z: target.z };
      const path = computeCorridorPath(posRef.current, {
        x: target.x,
        z: target.z,
      });
      waypointsRef.current = path;
      setIsWalking(true);
    }
  }, [target.x, target.z]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime + agent.sortOrder * 0.7;
    const clampedDelta = Math.min(delta, 0.05);

    const queue = waypointsRef.current;
    let currentlyMoving = false;

    if (queue.length > 0) {
      const wp = queue[0];
      const dx = wp.x - posRef.current.x;
      const dz = wp.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);
      const speed = 3.6;

      if (dist <= speed * clampedDelta) {
        posRef.current.x = wp.x;
        posRef.current.z = wp.z;
        queue.shift();
      } else {
        currentlyMoving = true;
        posRef.current.x += (dx / dist) * speed * clampedDelta;
        posRef.current.z += (dz / dist) * speed * clampedDelta;

        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - rotYRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rotYRef.current += diff * Math.min(1, clampedDelta * 12);
      }
    }

    if (!currentlyMoving && queue.length === 0) {
      if (isWalking) setIsWalking(false);
      let diff = target.rotY - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * Math.min(1, clampedDelta * 10);
    }

    groupRef.current.position.set(posRef.current.x, 0, posRef.current.z);
    groupRef.current.rotation.y = rotYRef.current;

    if (
      bodyRef.current &&
      headRef.current &&
      leftArmRef.current &&
      rightArmRef.current &&
      leftLegRef.current &&
      rightLegRef.current
    ) {
      if (currentlyMoving) {
        // Bước đi Chibi nảy vui nhộn + nghiêng đầu dễ thương
        const phase = t * 12;
        bodyRef.current.position.y = Math.abs(Math.sin(phase)) * 0.09;
        bodyRef.current.rotation.z = Math.sin(phase) * 0.05;
        headRef.current.rotation.z = Math.sin(phase) * 0.08;
        headRef.current.rotation.y = 0;
        leftLegRef.current.rotation.x = Math.sin(phase) * 0.65;
        rightLegRef.current.rotation.x = -Math.sin(phase) * 0.65;
        leftArmRef.current.rotation.x = -Math.sin(phase) * 0.55;
        rightArmRef.current.rotation.x = Math.sin(phase) * 0.55;
      } else if (target.pose === "SIT") {
        // Ngồi ghế xoay gõ phím chăm chú + gật gù theo nhịp nhạc
        bodyRef.current.position.y = -0.11;
        bodyRef.current.rotation.z = 0;
        headRef.current.rotation.z = Math.sin(t * 3.2) * 0.05;
        headRef.current.rotation.y = Math.sin(t * 1.8) * 0.08;
        leftLegRef.current.rotation.x = -0.95;
        rightLegRef.current.rotation.x = -0.95;

        const typingSpeed = isExecutingAI
          ? 24
          : agent.status === "WORKING"
          ? 14
          : 2.5;
        const typingAmp =
          isExecutingAI || agent.status === "WORKING" ? 0.22 : 0.04;
        leftArmRef.current.rotation.x =
          -0.8 + Math.sin(t * typingSpeed) * typingAmp;
        rightArmRef.current.rotation.x =
          -0.8 + Math.cos(t * typingSpeed) * typingAmp;
      } else if (target.pose === "APPROVAL") {
        // Đứng háo hức ôm bảng vàng Creative ở Bàn Kiểm Duyệt
        bodyRef.current.position.y = Math.abs(Math.sin(t * 2.6)) * 0.035;
        bodyRef.current.rotation.z = 0;
        headRef.current.rotation.z = Math.sin(t * 2.2) * 0.06;
        headRef.current.rotation.y = Math.sin(t * 1.5) * 0.1;
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = -0.65;
        rightArmRef.current.rotation.x = -0.75;
      } else {
        // Đứng chill uống trà sữa / cà phê ở khu Arcade & Boba Lounge
        bodyRef.current.position.y = Math.sin(t * 2.0) * 0.025;
        bodyRef.current.rotation.z = Math.sin(t * 1.4) * 0.03;
        headRef.current.rotation.z = Math.sin(t * 1.8) * 0.06;
        headRef.current.rotation.y = Math.sin(t * 1.1) * 0.16;
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = 0.08;
        rightArmRef.current.rotation.x = -0.58 + Math.sin(t * 2.2) * 0.08;
      }
    }

    if (auraRef.current) {
      auraRef.current.rotation.z += clampedDelta * 2.4;
    }
    if (workSparkRef.current) {
      workSparkRef.current.rotation.y += clampedDelta * 2.0;
      workSparkRef.current.position.y = 1.68 + Math.sin(t * 4) * 0.06;
    }
  });

  const stMeta = AGENT_STATUS_META[agent.status] ?? AGENT_STATUS_META.IDLE;
  const shouldShowBadge =
    labelMode !== "HIDDEN" || hovered || isSelected || isExecutingAI;

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(agent);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {/* Bóng đổ tròn mềm dưới chân như mô hình Toy / Nintendo */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 20]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.22} />
      </mesh>

      {/* Vòng sáng pastel dưới chân khi chọn hoặc đang chạy AI */}
      {(isSelected || hovered || isExecutingAI) && (
        <mesh
          ref={auraRef}
          position={[0, 0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.36, 0.5, 28]} />
          <meshStandardMaterial
            color={isExecutingAI ? "#22d3ee" : agent.avatarColor}
            emissive={isExecutingAI ? "#22d3ee" : agent.avatarColor}
            emissiveIntensity={1.5}
          />
        </mesh>
      )}

      {/* Hiệu ứng sao lấp lánh trên đầu khi đang ngồi gõ máy làm Creative */}
      {!isWalking && (agent.status === "WORKING" || isExecutingAI) && (
        <group ref={workSparkRef} position={[0, 1.68, 0]}>
          <mesh position={[0.28, 0.05, 0]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#facc15"
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh position={[-0.26, -0.02, 0.1]}>
            <octahedronGeometry args={[0.045, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      )}

      {/* =================================================================== */}
      {/* CƠ THỂ NHÂN VẬT CHIBI DỄ THƯƠNG                                    */}
      {/* =================================================================== */}
      <group ref={bodyRef}>
        {/* Áo Hoodie bo tròn mềm mại */}
        <RoundedBox
          args={[0.44, 0.46, 0.32]}
          radius={0.13}
          smoothness={4}
          position={[0, 0.66, 0]}
          castShadow
        >
          <meshStandardMaterial color={agent.avatarColor} roughness={0.45} />
        </RoundedBox>

        {/* Cổ áo trắng & Thẻ đeo nhân viên Studio trước ngực */}
        <mesh position={[0, 0.87, 0.03]}>
          <torusGeometry args={[0.12, 0.03, 8, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </mesh>
        <RoundedBox
          args={[0.11, 0.14, 0.02]}
          radius={0.02}
          position={[0.06, 0.67, 0.165]}
        >
          <meshStandardMaterial color="#f8fafc" />
        </RoundedBox>
        <mesh position={[0.06, 0.7, 0.178]}>
          <planeGeometry args={[0.07, 0.04]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* ================================================================= */}
        {/* ĐẦU CHIBI TO TRÒN MỊN, MẮT LONG LANH & MÁ HỒNG KAWAI               */}
        {/* ================================================================= */}
        <group ref={headRef} position={[0, 1.18, 0]}>
          {/* Khuôn mặt tròn bầu bĩnh */}
          <mesh castShadow scale={[1.05, 0.96, 0.98]}>
            <sphereGeometry args={[0.27, 24, 24]} />
            <meshStandardMaterial color={profile.skinColor} roughness={0.55} />
          </mesh>

          {/* Đôi tai nhỏ xinh */}
          <mesh position={[-0.27, -0.02, 0]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color={profile.skinColor} />
          </mesh>
          <mesh position={[0.27, -0.02, 0]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color={profile.skinColor} />
          </mesh>

          {/* Đôi mắt to tròn đen láy + đốm sáng trắng long lanh */}
          <group position={[-0.095, -0.01, 0.24]}>
            <mesh scale={[0.85, 1.1, 0.5]}>
              <sphereGeometry args={[0.042, 14, 14]} />
              <meshBasicMaterial color="#1e1b4b" />
            </mesh>
            {/* Đốm sáng catchlight trong mắt */}
            <mesh position={[0.014, 0.016, 0.02]}>
              <sphereGeometry args={[0.013, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
          <group position={[0.095, -0.01, 0.24]}>
            <mesh scale={[0.85, 1.1, 0.5]}>
              <sphereGeometry args={[0.042, 14, 14]} />
              <meshBasicMaterial color="#1e1b4b" />
            </mesh>
            <mesh position={[0.014, 0.016, 0.02]}>
              <sphereGeometry args={[0.013, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>

          {/* Hai má ửng hồng dễ thương */}
          <mesh position={[-0.155, -0.065, 0.225]} rotation={[0, -0.35, 0]}>
            <circleGeometry args={[0.042, 14]} />
            <meshBasicMaterial color="#fb7185" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0.155, -0.065, 0.225]} rotation={[0, 0.35, 0]}>
            <circleGeometry args={[0.042, 14]} />
            <meshBasicMaterial color="#fb7185" transparent opacity={0.55} />
          </mesh>

          {/* Miệng cười nhỏ xinh */}
          <mesh position={[0, -0.085, 0.256]} rotation={[0.1, 0, Math.PI]}>
            <torusGeometry args={[0.026, 0.007, 8, 14, Math.PI]} />
            <meshBasicMaterial color="#be123c" />
          </mesh>

          {/* =============================================================== */}
          {/* KIỂU TÓC 3D RIÊNG BIỆT CHO TỪNG NHÂN VIÊN                       */}
          {/* =============================================================== */}
          {/* Nền tóc ôm đầu + mái trước */}
          <mesh position={[0, 0.055, -0.02]} scale={[1.09, 1.0, 1.06]} castShadow>
            <sphereGeometry
              args={[0.272, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]}
            />
            <meshStandardMaterial color={profile.hairColor} roughness={0.65} />
          </mesh>
          {/* Tóc mái dễ thương trước trán */}
          <RoundedBox
            args={[0.36, 0.09, 0.12]}
            radius={0.04}
            position={[0, 0.13, 0.21]}
            rotation={[0.2, 0, 0]}
          >
            <meshStandardMaterial color={profile.hairColor} roughness={0.65} />
          </RoundedBox>

          {/* Biến thể kiểu tóc */}
          {profile.hairStyle === "BUNS" && (
            <>
              <mesh position={[-0.22, 0.22, -0.02]} castShadow>
                <sphereGeometry args={[0.105, 14, 14]} />
                <meshStandardMaterial color={profile.hairColor} />
              </mesh>
              <mesh position={[0.22, 0.22, -0.02]} castShadow>
                <sphereGeometry args={[0.105, 14, 14]} />
                <meshStandardMaterial color={profile.hairColor} />
              </mesh>
            </>
          )}

          {profile.hairStyle === "PONYTAIL" && (
            <mesh
              position={[0, 0.08, -0.29]}
              rotation={[-0.45, 0, 0]}
              castShadow
            >
              <capsuleGeometry args={[0.075, 0.18, 8, 14]} />
              <meshStandardMaterial color={profile.hairColor} />
            </mesh>
          )}

          {profile.hairStyle === "BOB" && (
            <>
              <RoundedBox
                args={[0.1, 0.24, 0.24]}
                radius={0.045}
                position={[-0.25, -0.03, 0.02]}
              >
                <meshStandardMaterial color={profile.hairColor} />
              </RoundedBox>
              <RoundedBox
                args={[0.1, 0.24, 0.24]}
                radius={0.045}
                position={[0.25, -0.03, 0.02]}
              >
                <meshStandardMaterial color={profile.hairColor} />
              </RoundedBox>
            </>
          )}

          {profile.hairStyle === "SPIKY" && (
            <>
              <mesh position={[0, 0.28, 0.04]} rotation={[0.25, 0, 0]}>
                <coneGeometry args={[0.08, 0.16, 8]} />
                <meshStandardMaterial color={profile.hairColor} />
              </mesh>
              <mesh position={[-0.1, 0.26, 0]} rotation={[0.1, 0, 0.35]}>
                <coneGeometry args={[0.07, 0.14, 8]} />
                <meshStandardMaterial color={profile.hairColor} />
              </mesh>
              <mesh position={[0.1, 0.26, 0]} rotation={[0.1, 0, -0.35]}>
                <coneGeometry args={[0.07, 0.14, 8]} />
                <meshStandardMaterial color={profile.hairColor} />
              </mesh>
            </>
          )}

          {profile.hairStyle === "BEANIE" && (
            <group position={[0, 0.14, -0.01]}>
              <mesh scale={[1.12, 0.75, 1.12]}>
                <sphereGeometry args={[0.27, 18, 18]} />
                <meshStandardMaterial color="#f97316" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.21, 0]}>
                <sphereGeometry args={[0.065, 12, 12]} />
                <meshStandardMaterial color="#fed7aa" />
              </mesh>
            </group>
          )}

          {/* =============================================================== */}
          {/* PHỤ KIỆN ĐẶC TRƯNG THEO BỘ PHẬN GAME MARKETING                  */}
          {/* =============================================================== */}
          {/* 1. Tai nghe Tai Mèo RGB cực cute cho Creative & Streamer */}
          {profile.accessory === "CAT_HEADSET" && (
            <group>
              <mesh position={[0, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.295, 0.022, 10, 24, Math.PI]} />
                <meshStandardMaterial color="#fbcfe8" />
              </mesh>
              {/* 2 Tai mèo hồng phát sáng */}
              <mesh position={[-0.17, 0.31, 0.02]} rotation={[0, 0, 0.28]}>
                <coneGeometry args={[0.07, 0.13, 4]} />
                <meshStandardMaterial
                  color="#f472b6"
                  emissive="#ec4899"
                  emissiveIntensity={0.6}
                />
              </mesh>
              <mesh position={[0.17, 0.31, 0.02]} rotation={[0, 0, -0.28]}>
                <coneGeometry args={[0.07, 0.13, 4]} />
                <meshStandardMaterial
                  color="#f472b6"
                  emissive="#ec4899"
                  emissiveIntensity={0.6}
                />
              </mesh>
              {/* Chụp tai RGB */}
              <mesh position={[-0.29, -0.01, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.085, 0.085, 0.06, 16]} />
                <meshStandardMaterial
                  color="#fdf2f8"
                  emissive="#f472b6"
                  emissiveIntensity={0.5}
                />
              </mesh>
              <mesh position={[0.29, -0.01, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.085, 0.085, 0.06, 16]} />
                <meshStandardMaterial
                  color="#fdf2f8"
                  emissive="#f472b6"
                  emissiveIntensity={0.5}
                />
              </mesh>
            </group>
          )}

          {/* 2. Tai nghe Pro Gaming Cyan */}
          {profile.accessory === "PRO_HEADSET" && (
            <group>
              <mesh position={[-0.29, -0.01, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
                <meshStandardMaterial
                  color="#0f172a"
                  emissive="#22d3ee"
                  emissiveIntensity={0.8}
                />
              </mesh>
              <mesh position={[0.29, -0.01, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
                <meshStandardMaterial
                  color="#0f172a"
                  emissive="#22d3ee"
                  emissiveIntensity={0.8}
                />
              </mesh>
            </group>
          )}

          {/* 3. Mũ Beret Họa sĩ Art Director */}
          {profile.accessory === "BERET" && (
            <group position={[0.05, 0.24, 0.02]} rotation={[0.1, 0, -0.18]}>
              <mesh scale={[1.15, 0.42, 1.15]} castShadow>
                <sphereGeometry args={[0.24, 18, 18]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.11, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.06, 8]} />
                <meshStandardMaterial color="#78350f" />
              </mesh>
            </group>
          )}

          {/* 4. Vương miện nhỏ vàng cho CMO Lead */}
          {profile.accessory === "CROWN" && (
            <mesh position={[0, 0.29, 0.03]} castShadow>
              <cylinderGeometry args={[0.12, 0.09, 0.1, 6]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={0.45}
                metalness={0.6}
                roughness={0.25}
              />
            </mesh>
          )}

          {/* 5. Kính Holo Visor cho UA Performance & CRO */}
          {profile.accessory === "VISOR" && (
            <RoundedBox
              args={[0.42, 0.1, 0.08]}
              radius={0.03}
              position={[0, 0.0, 0.24]}
            >
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#06b6d4"
                emissiveIntensity={0.9}
                transparent
                opacity={0.78}
              />
            </RoundedBox>
          )}

          {/* 6. Gọng kính tròn tri thức cho Planner / ASO / QA / Analyst */}
          {profile.accessory === "GLASSES" && (
            <group position={[0, -0.005, 0.262]}>
              <mesh position={[-0.095, 0, 0]}>
                <torusGeometry args={[0.058, 0.008, 8, 18]} />
                <meshStandardMaterial color="#334155" metalness={0.6} />
              </mesh>
              <mesh position={[0.095, 0, 0]}>
                <torusGeometry args={[0.058, 0.008, 8, 18]} />
                <meshStandardMaterial color="#334155" metalness={0.6} />
              </mesh>
              <mesh position={[0, 0.005, 0]}>
                <boxGeometry args={[0.07, 0.01, 0.01]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
            </group>
          )}
        </group>

        {/* Tay trái bo tròn + bàn tay mũm mĩm */}
        <group ref={leftArmRef} position={[-0.27, 0.82, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.068, 0.18, 8, 12]} />
            <meshStandardMaterial color={agent.avatarColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.27, 0]}>
            <sphereGeometry args={[0.062, 12, 12]} />
            <meshStandardMaterial color={profile.skinColor} />
          </mesh>
        </group>

        {/* Tay phải + Đạo cụ siêu xinh (Bảng hồ sơ sao vàng hoặc Ly trà sữa trân châu!) */}
        <group ref={rightArmRef} position={[0.27, 0.82, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.068, 0.18, 8, 12]} />
            <meshStandardMaterial color={agent.avatarColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.27, 0]}>
            <sphereGeometry args={[0.062, 12, 12]} />
            <meshStandardMaterial color={profile.skinColor} />
          </mesh>

          {/* Đứng ở Bàn Kiểm Duyệt: Ôm Bảng Creative Vàng Phát Sáng */}
          {!isWalking && target.pose === "APPROVAL" && (
            <RoundedBox
              args={[0.28, 0.36, 0.04]}
              radius={0.03}
              position={[-0.14, -0.26, 0.22]}
              rotation={[-0.45, 0, 0]}
            >
              <meshStandardMaterial
                color="#fef08a"
                emissive="#f59e0b"
                emissiveIntensity={0.85}
              />
            </RoundedBox>
          )}

          {/* Đứng ở Khu Giải Lao: Cầm Ly Trà Sữa Trân Châu có ống hút hồng! */}
          {!isWalking && target.pose === "LOUNGE" && (
            <group position={[0, -0.28, 0.16]}>
              <mesh>
                <cylinderGeometry args={[0.065, 0.05, 0.15, 14]} />
                <meshStandardMaterial color="#fde68a" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.08, 0]}>
                <sphereGeometry
                  args={[0.065, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
                />
                <meshStandardMaterial
                  color="#ffffff"
                  transparent
                  opacity={0.75}
                />
              </mesh>
              <mesh position={[0.015, 0.13, 0]} rotation={[0, 0, -0.2]}>
                <cylinderGeometry args={[0.01, 0.01, 0.11, 8]} />
                <meshStandardMaterial color="#f43f5e" />
              </mesh>
            </group>
          )}
        </group>

        {/* Chân trái + Giày Sneaker đế trắng cute */}
        <group ref={leftLegRef} position={[-0.11, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.18, 8, 12]} />
            <meshStandardMaterial color={profile.pantsColor} />
          </mesh>
          <RoundedBox
            args={[0.15, 0.09, 0.21]}
            radius={0.04}
            position={[0, -0.34, 0.03]}
            castShadow
          >
            <meshStandardMaterial color="#ffffff" />
          </RoundedBox>
        </group>

        {/* Chân phải + Giày Sneaker đế trắng cute */}
        <group ref={rightLegRef} position={[0.11, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.18, 8, 12]} />
            <meshStandardMaterial color={profile.pantsColor} />
          </mesh>
          <RoundedBox
            args={[0.15, 0.09, 0.21]}
            radius={0.04}
            position={[0, -0.34, 0.03]}
            castShadow
          >
            <meshStandardMaterial color="#ffffff" />
          </RoundedBox>
        </group>
      </group>

      {/* Nhãn tên nổi gọn gàng, xinh xắn phía trên đầu (không che mất khuôn mặt Chibi!) */}
      {shouldShowBadge && (
        <Html position={[0, 1.88, 0]} center zIndexRange={[12, 0]}>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelect(agent);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(agent);
            }}
            className={`pointer-events-auto flex flex-col items-center rounded-full border px-2.5 py-0.5 text-left shadow-md backdrop-blur transition ${
              isExecutingAI
                ? "border-cyan-300 bg-cyan-950/95 text-cyan-100 ring-2 ring-cyan-400/50"
                : isSelected
                ? "border-indigo-400 bg-slate-900 text-white ring-2 ring-indigo-500/40"
                : "border-white/90 bg-white/90 text-slate-800 hover:scale-105 hover:border-indigo-300"
            }`}
          >
            <div className="flex items-center gap-1 whitespace-nowrap text-[9.5px] font-extrabold">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isExecutingAI ? "animate-ping bg-cyan-400" : stMeta.dotClass
                }`}
              />
              <span>
                {labelMode === "COMPACT" && !hovered && !isSelected
                  ? agent.name
                  : `${agent.name} · ${agent.role}`}
              </span>
            </div>

            {(labelMode === "FULL" ||
              hovered ||
              isSelected ||
              isExecutingAI ||
              isWalking) && (
              <div
                className={`max-w-[155px] truncate text-[8.5px] font-semibold ${
                  isExecutingAI
                    ? "text-cyan-300"
                    : isSelected
                    ? "text-slate-300"
                    : "text-slate-500"
                }`}
              >
                {isExecutingAI
                  ? "⚡ Đang làm Creative..."
                  : isWalking
                  ? "🚶 Đang chạy lon ton..."
                  : stMeta.shortLabel}
              </div>
            )}
          </button>
        </Html>
      )}
    </group>
  );
}
