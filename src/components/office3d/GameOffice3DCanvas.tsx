"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { AgentDTO, ProjectDTO } from "@/types/office";
import { OfficeArchitecture3D } from "./OfficeArchitecture3D";
import { AgentCharacter3D } from "./AgentCharacter3D";
import { OFFICE_ZONES_3D, resolveAgentTargets } from "./officeLayout";

interface CameraRigProps {
  focusZoneKey: string | null;
  controlsRef: React.RefObject<any>;
}

const DEFAULT_PANORAMA_ZOOM = 31;

function CameraRig({ focusZoneKey, controlsRef }: CameraRigProps) {
  const { camera } = useThree();
  const isTransitioningRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      if (!focusZoneKey) return;
    }
    isTransitioningRef.current = true;
  }, [focusZoneKey]);

  useFrame((_, delta) => {
    if (!controlsRef.current || !isTransitioningRef.current) return;
    const zone = OFFICE_ZONES_3D.find((z) => z.key === focusZoneKey);
    const targetVec = zone
      ? new THREE.Vector3(...zone.cameraTarget)
      : new THREE.Vector3(0, 0.35, 0.1);
    const desiredZoom = zone ? zone.zoom : DEFAULT_PANORAMA_ZOOM;

    controlsRef.current.target.lerp(targetVec, Math.min(1, delta * 6));

    let zoomSettled = true;
    if (camera instanceof THREE.OrthographicCamera) {
      if (Math.abs(camera.zoom - desiredZoom) > 0.2) {
        camera.zoom = THREE.MathUtils.lerp(
          camera.zoom,
          desiredZoom,
          Math.min(1, delta * 5)
        );
        camera.updateProjectionMatrix();
        zoomSettled = false;
      } else {
        camera.zoom = desiredZoom;
        camera.updateProjectionMatrix();
      }
    }

    const targetSettled =
      controlsRef.current.target.distanceTo(targetVec) < 0.04;
    controlsRef.current.update();

    if (zoomSettled && targetSettled) {
      isTransitioningRef.current = false;
    }
  });

  return null;
}

export interface GameOffice3DCanvasProps {
  project: ProjectDTO;
  selectedAgentId: string | null;
  selectedZoneKey: string | null;
  cameraFocusZone: string | null;
  executingAgentId: string | null;
  labelMode: "COMPACT" | "FULL" | "HIDDEN";
  onSelectAgent: (agent: AgentDTO | null) => void;
  onSelectZone: (zoneKey: string | null) => void;
  onOpenApprovalQueue: () => void;
}

export default function GameOffice3DCanvas({
  project,
  selectedAgentId,
  selectedZoneKey,
  cameraFocusZone,
  executingAgentId,
  labelMode,
  onSelectAgent,
  onSelectZone,
  onOpenApprovalQueue,
}: GameOffice3DCanvasProps) {
  const controlsRef = useRef<any>(null);

  const pendingCount = project.tasks.filter(
    (t) => t.column === "PENDING_APPROVAL"
  ).length;
  const approvedCount = project.tasks.filter(
    (t) => t.column === "SCHEDULED" || t.column === "PUBLISHED"
  ).length;

  const agentTargets = useMemo(
    () => resolveAgentTargets(project.agents, executingAgentId),
    [project.agents, executingAgentId]
  );

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      orthographic
      gl={{ preserveDrawingBuffer: true }}
      camera={{
        position: [19, 17.5, 19],
        zoom: DEFAULT_PANORAMA_ZOOM,
        near: -60,
        far: 160,
      }}
      onPointerMissed={() => {
        onSelectAgent(null);
      }}
    >
      {/* Nền Indigo-Twilight dịu mắt làm nổi bật Sa bàn gỗ ấm & nhân vật Pastel */}
      <color attach="background" args={["#1e1b4b"]} />

      {/* Chiếu sáng Cozy Pixar / Nintendo Diorama: Nắng vàng ấm + Ánh trời xanh dịu */}
      <ambientLight intensity={1.05} color="#fff7ed" />
      <hemisphereLight args={["#fef3c7", "#312e81", 0.75]} />
      <directionalLight
        position={[15, 25, 13]}
        intensity={1.55}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-bias={-0.0005}
      />

      {/* Kiến trúc Cozy Game Studio 6 Phòng ban + Quầy Trà Sữa / Máy Gacha / Hoa Anh Đào */}
      <OfficeArchitecture3D
        pendingCount={pendingCount}
        approvedCount={approvedCount}
        isAtRisk={project.status === "AT_RISK"}
        selectedZone={selectedZoneKey}
        showZoneSigns={labelMode !== "HIDDEN"}
        onSelectZone={(zKey) => {
          onSelectAgent(null);
          onSelectZone(zKey);
        }}
        onOpenApprovalQueue={onOpenApprovalQueue}
      />

      {/* 14 Nhân viên Chibi dễ thương đi lại & làm việc thật */}
      {project.agents.map((agent) => {
        const target = agentTargets[agent.id];
        if (!target) return null;
        return (
          <AgentCharacter3D
            key={agent.id}
            agent={agent}
            target={target}
            isSelected={selectedAgentId === agent.id}
            isExecutingAI={executingAgentId === agent.id}
            labelMode={labelMode}
            onSelect={(a) => {
              onSelectZone(null);
              onSelectAgent(a);
            }}
          />
        );
      })}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        minZoom={19}
        maxZoom={95}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.22}
      />
      <CameraRig focusZoneKey={cameraFocusZone} controlsRef={controlsRef} />
    </Canvas>
  );
}
