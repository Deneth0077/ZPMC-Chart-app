'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, RoundedBox, QuadraticBezierLine, Environment } from '@react-three/drei';
import { useOrgStore } from '@/store/useOrgStore';
import { 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  User, 
  Users, 
  UserCircle,
  Briefcase, 
  Wrench, 
  ShieldAlert, 
  Coins, 
  Network,
  Settings,
  Shield,
  DollarSign,
  Building2,
  Zap,
  Truck,
  Clock
} from 'lucide-react';

// Spacing scale: Map React Flow pixel coordinates down to Three.js units
const SCALE = 0.01;

// Colors mapping matching the required spec
const categoryColors: Record<string, { primary: string; pale: string; icon: any }> = {
  'Executive': { primary: '#1e3a5f', pale: '#1e3a5f', icon: UserCircle },
  'Engineering': { primary: '#0f9b8e', pale: '#e6f7f5', icon: Settings },
  'HR & Administration': { primary: '#7c3aed', pale: '#f3effd', icon: Users },
  'HSE': { primary: '#f97316', pale: '#fef3e8', icon: Shield },
  'Finance': { primary: '#2563eb', pale: '#eaf2fe', icon: DollarSign }
};

// Helper to determine depth of a node in the tree hierarchy
const getNodeDepth = (nodeId: string, nodeMap: Map<string, any>): number => {
  let depth = 0;
  let curr = nodeMap.get(nodeId);
  const visited = new Set<string>();
  while (curr && curr.data?.parentId && !visited.has(curr.id)) {
    visited.add(curr.id);
    depth++;
    curr = nodeMap.get(curr.data.parentId);
  }
  return depth;
};

// Helper to trace back parent branch for color propagation
const getBranchColors = (nodeId: string, nodeMap: Map<string, any>) => {
  let curr = nodeMap.get(nodeId);
  const visited = new Set<string>();
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    const deptType = curr.data?.departmentType;
    if (deptType && categoryColors[deptType]) {
      return categoryColors[deptType];
    }
    if (!curr.data?.parentId) break;
    curr = nodeMap.get(curr.data.parentId);
  }
  return { primary: '#6366f1', pale: '#e0e7ff', icon: Network };
};

// Helper to parse count from title (e.g. "Mason 02" -> 2 Masons) or data count
const getCount = (title: string, count?: number) => {
  if (count && count > 0) return count;
  const match = title.match(/\d+$/);
  return match ? parseInt(match[0], 10) : null;
};

const getCleanTitle = (title: string) => {
  return title.replace(/\s*\d+$/, '');
};

// Map Lucide icons dynamically
const getIconComponent = (iconName?: string) => {
  switch (iconName) {
    case 'Users': return Users;
    case 'User': return User;
    case 'UserCircle': return UserCircle;
    case 'Settings': return Settings;
    case 'Shield': return Shield;
    case 'DollarSign': return DollarSign;
    case 'Building2': return Building2;
    case 'Zap': return Zap;
    case 'Wrench': return Wrench;
    case 'Truck': return Truck;
    case 'Clock': return Clock;
    case 'Briefcase': return Briefcase;
    case 'ShieldAlert': return ShieldAlert;
    case 'Coins': return Coins;
    default: return Network;
  }
};

// 3D Connector component rendering bezier tubes with animated light pulses
interface ConnectorProps {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  depth: number;
  isDashed: boolean;
}

function ThreeConnector({ start, end, color, depth, isDashed }: ConnectorProps) {
  const pulseRef = useRef<THREE.Mesh>(null);
  
  // Bezier curve control point pulling slightly forward
  const mid = useMemo(() => {
    return [
      (start[0] + end[0]) / 2,
      (start[1] + end[1]) / 2,
      (start[2] + end[2]) / 2 + 0.1
    ] as [number, number, number];
  }, [start, end]);

  const entranceDelay = depth * 0.22;

  useFrame((state) => {
    if (!pulseRef.current) return;
    const elapsed = state.clock.getElapsedTime();
    
    // Pulse animation traveling along curve from t = 0 to 1
    const duration = 1.0;
    const progress = (elapsed - entranceDelay) % 3.0; // Loops every 3 seconds
    const t = Math.max(0, Math.min(1, progress / duration));
    
    if (t > 0 && t < 1) {
      pulseRef.current.visible = true;
      const omt = 1 - t;
      const x = omt * omt * start[0] + 2 * omt * t * mid[0] + t * t * end[0];
      const y = omt * omt * start[1] + 2 * omt * t * mid[1] + t * t * end[1];
      const z = omt * omt * start[2] + 2 * omt * t * mid[2] + t * t * end[2];
      pulseRef.current.position.set(x, y, z);
    } else {
      pulseRef.current.visible = false;
    }
  });

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={mid}
        color={color}
        lineWidth={1.5}
        dashed={isDashed}
        dashScale={8}
        gapSize={0.05}
        transparent
        opacity={0.5}
      />
      {/* Light pulse */}
      <mesh ref={pulseRef} visible={false}>
        <sphereGeometry args={[0.035, 16, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

// 3D Org Chart Node Component
interface NodeProps {
  node: any;
  nodeMap: Map<string, any>;
  isSelected: boolean;
  isReadOnly: boolean;
  isMatched: boolean;
  isSearchActive: boolean;
  theme: string;
  onSelect: (id: string) => void;
  onToggleCollapse: (id: string) => void;
  onInspectDetails: (id: string) => void;
  onAddChild: (id: string) => void;
  onDeleteNode: (id: string) => void;
}

function ThreeOrgNode({
  node,
  nodeMap,
  isSelected,
  isReadOnly,
  isMatched,
  isSearchActive,
  theme,
  onSelect,
  onToggleCollapse,
  onInspectDetails,
  onAddChild,
  onDeleteNode
}: NodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const x = node.position.x * SCALE;
  const y = -node.position.y * SCALE;
  const depth = useMemo(() => getNodeDepth(node.id, nodeMap), [node.id, nodeMap]);
  const z = -depth * 0.35; // Tier elevation layering depth

  const colors = useMemo(() => getBranchColors(node.id, nodeMap), [node.id, nodeMap]);

  // Entrance staggered rising and scaling animation
  const entranceDelay = depth * 0.18;
  const isReducedMotion = useMemo(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const elapsed = state.clock.getElapsedTime();
    
    // Scale and Y position transitions
    let ease = 1.0;
    if (!isReducedMotion) {
      const t = Math.max(0, Math.min(1, (elapsed - entranceDelay) / 0.8));
      ease = 1 - Math.pow(1 - t, 3); // easeOutCubic
    }
    
    const currentY = THREE.MathUtils.lerp(y - 1.5, y, ease);
    groupRef.current.position.y = currentY;
    groupRef.current.scale.setScalar(ease);

    // Hover Lift (Z offset increase) & Tilt reactions
    if (ease >= 1) {
      const targetZ = z + (hovered ? 0.35 : 0);
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.12);
      
      // Tilt smooth transition
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, hovered ? tilt.x : 0, 0.1);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, hovered ? tilt.y : 0, 0.1);
    }
  });

  // Handle pointer tracking for custom tilt effect
  const handlePointerMove = (e: any) => {
    e.stopPropagation();
    if (!groupRef.current) return;
    const local = groupRef.current.worldToLocal(e.point.clone());
    // Rotate cards slightly in response to relative mouse hover
    setTilt({
      x: -local.y * 0.45,
      y: local.x * 0.45
    });
  };

  // Node dimensions based on visual style variations
  const variant = node.data.styleVariant || 'sub-unit';
  const width = variant === 'stacked-item' ? 2.0 
              : variant === 'team-header' ? 2.4 
              : variant === 'logo' ? 1.6 
              : 2.6;
  const height = variant === 'stacked-item' ? 0.52 
               : variant === 'team-header' ? 0.54 
               : variant === 'logo' ? 0.48 
               : 0.75;
  const cardDepth = variant === 'stacked-item' ? 0.04 
                  : variant === 'team-header' ? 0.06 
                  : 0.08;

  // Physical material properties for realistic 3D glassmorphic styling
  const isExecutive = variant === 'executive';
  const isTeamHeader = variant === 'team-header';
  const isLogo = variant === 'logo';

  const materialProps = useMemo(() => {
    if (isExecutive) {
      return {
        roughness: 0.18,
        metalness: 0.5,
        color: new THREE.Color('#1E3A5F'),
        emissive: new THREE.Color('#1E3A5F'),
        emissiveIntensity: hovered ? 0.25 : 0.0,
      };
    } else if (isTeamHeader) {
      return {
        roughness: 0.2,
        metalness: 0.3,
        color: new THREE.Color(colors.primary),
        emissive: new THREE.Color(colors.primary),
        emissiveIntensity: hovered ? 0.25 : 0.0,
      };
    } else if (isLogo) {
      return {
        roughness: 0.5,
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0.0, // Frame is fully transparent for vector logo
      };
    } else {
      // transmissive glass card look
      const tint = variant === 'department' ? colors.primary : colors.pale;
      return {
        color: new THREE.Color(tint),
        transmission: 0.85,
        opacity: 1,
        transparent: true,
        roughness: 0.14,
        metalness: 0.1,
        thickness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        ior: 1.5,
        emissive: new THREE.Color(colors.primary),
        emissiveIntensity: hovered ? 0.22 : 0.0,
      };
    }
  }, [isExecutive, isTeamHeader, isLogo, colors, hovered, variant]);

  // Handle icon selection
  const NodeIcon = getIconComponent(node.data.icon);
  const color = colors.primary;

  // Dimming evaluation for search querying
  const dimClass = isSearchActive && !isMatched ? 'opacity-15 blur-[0.5px] scale-95 pointer-events-none' : 'opacity-100';
  const isDark = theme === 'dark' || theme === 'glass';

  return (
    <group ref={groupRef} position={[x, y, z]}>
      {/* 3D Glass / Solid Card Mesh */}
      <RoundedBox
        args={[width, height, cardDepth]}
        radius={0.06}
        smoothness={4}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
        onPointerMove={handlePointerMove}
      >
        {isExecutive || isTeamHeader ? (
          <meshStandardMaterial {...materialProps} />
        ) : isLogo ? (
          <meshBasicMaterial {...materialProps} />
        ) : (
          <meshPhysicalMaterial {...materialProps} />
        )}
      </RoundedBox>

      {/* Raised 3D Circle for department head icon badge */}
      {!isExecutive && !isTeamHeader && !isLogo && variant === 'department' && (
        <mesh position={[-1.0, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.03, 32]} />
          <meshStandardMaterial color={colors.primary} roughness={0.15} metalness={0.2} />
        </mesh>
      )}

      {/* Floating HTML Layer Overlay (CSS3D transformed directly onto mesh) */}
      <Html
        transform
        scale={0.01}
        distanceFactor={0}
        zIndexRange={[10, 50]}
        pointerEvents="auto"
        className={`select-none pointer-events-auto transition-all duration-300 ${dimClass}`}
      >
        <div 
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (node.data.hasChildren) {
              onToggleCollapse(node.id);
            }
          }}
          className={`relative flex items-center justify-center font-sans ${
            isSelected 
              ? 'ring-3.5 ring-indigo-500 rounded-xl scale-[1.01]' 
              : 'hover:scale-[1.005]'
          } ${
            isExecutive 
              ? `w-[260px] h-[75px] text-white rounded-xl ${hovered ? 'executive-glow-hover' : 'executive-glow'}` 
              : variant === 'department'
              ? 'w-[260px] h-[75px] rounded-xl border border-transparent'
              : variant === 'team-header'
              ? 'w-[240px] h-[54px] rounded-xl'
              : variant === 'logo'
              ? 'w-[160px] h-[48px]'
              : 'w-[200px] h-[52px]'
          }`}
          style={{ 
            cursor: isLogo ? 'default' : 'pointer'
          }}
        >
          {/* Executive Nodes Details */}
          {isExecutive && (
            <div className="flex items-center gap-3 w-full h-full p-4">
              <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center border border-white/20 shrink-0">
                <NodeIcon className="h-5 w-5 text-white" />
              </div>
              <div className="flex-grow min-w-0 text-left">
                <div className="font-extrabold text-[14px] leading-tight truncate text-white">
                  {node.data.title}
                </div>
                {node.data.manager && (
                  <div className="text-[10px] text-slate-300 font-bold mt-0.5 truncate leading-none">
                    {node.data.manager}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Department Head Glass Card Contents */}
          {!isExecutive && variant === 'department' && (
            <div className="flex items-center gap-3 w-full h-full p-4 text-left">
              {/* Overlay icon inside raised cylinder */}
              <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 border border-white/30 bg-transparent">
                <NodeIcon className="h-5 w-5 text-white" />
              </div>
              <div className="flex-grow min-w-0">
                <div style={{ color }} className="font-black text-[13.5px] leading-tight truncate">
                  {node.data.title}
                </div>
                {node.data.manager && (
                  <div className={`text-[10px] font-bold mt-0.5 truncate leading-none ${isDark ? 'text-slate-350' : 'text-slate-600'}`}>
                    {node.data.manager}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sub unit (mid-level) content */}
          {variant === 'sub-unit' && (
            <div className="w-full h-full flex flex-col justify-center items-center px-4 text-center">
              <div style={{ color }} className="font-black text-[13px] leading-snug text-center truncate max-w-full">
                {node.data.title}
              </div>
              {node.data.manager && (
                <div className={`text-[9.5px] font-extrabold mt-1 truncate max-w-full ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {node.data.manager}
                </div>
              )}
            </div>
          )}

          {/* Team Header card */}
          {isTeamHeader && (
            <div className="flex flex-col w-full h-full justify-between overflow-hidden rounded-xl">
              <div
                style={{ backgroundColor: color }}
                className={`flex-1 px-3 py-1.5 text-white font-extrabold text-[12px] text-center flex items-center justify-center gap-1.5 ${
                  node.data.manager ? 'rounded-t-[11px]' : 'rounded-[11px]'
                }`}
              >
                <NodeIcon className="h-3.5 w-3.5 shrink-0 text-white" />
                <span className="truncate">{node.data.title}</span>
              </div>
              {node.data.manager && (
                <div className={`h-5 px-3 flex items-center justify-center text-[9px] font-black border-t border-slate-200/20 rounded-b-[11px] ${
                  isDark ? 'bg-slate-900/50 text-slate-400' : 'bg-slate-100/50 text-slate-655'
                }`}>
                  {node.data.manager}
                </div>
              )}
            </div>
          )}

          {/* Stacked roles (Leaf with Prominent Counts) */}
          {variant === 'stacked-item' && (
            (() => {
              const count = getCount(node.data.title, node.data.employeeCount);
              const displayTitle = count ? getCleanTitle(node.data.title) : node.data.title;
              return (
                <div className="w-full h-full flex items-center justify-between px-3">
                  <div className="flex flex-col justify-center text-left min-w-0 flex-1">
                    <div className={`font-extrabold text-[11px] leading-tight truncate ${isDark ? 'text-slate-150' : 'text-slate-800'}`}>
                      {displayTitle}
                    </div>
                    {node.data.manager && (
                      <div className={`text-[8.5px] font-semibold mt-0.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {node.data.manager}
                      </div>
                    )}
                  </div>
                  {count !== null && (
                    <div 
                      style={{ backgroundColor: `${color}18`, color }}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ml-1.5"
                    >
                      {count}
                    </div>
                  )}
                </div>
              );
            })()
          )}

          {/* Logo node content */}
          {isLogo && (
            <div className="flex items-center justify-center w-full h-full bg-white border border-slate-200/80 rounded-2xl px-4 py-2 shadow-sm pointer-events-none">
              <svg className="h-6.5 w-auto" viewBox="0 0 160 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M 10 18 C 10 8, 90 8, 90 18 C 90 28, 10 28, 10 18 Z" stroke="#1c3d70" strokeWidth="1.2" fill="white" />
                <path d="M 12 13 C 30 9, 70 9, 88 13" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
                <path d="M 12 23 C 30 27, 70 27, 88 23" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
                <path d="M 30 9 C 40 13, 40 23, 30 27" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
                <path d="M 70 9 C 60 13, 60 23, 70 27" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
                <path d="M 50 8 V 28" stroke="#1c3d70" strokeWidth="0.8" fill="none" />
                <rect x="22" y="11" width="56" height="14" rx="7" fill="#1c3d70" />
                <text x="50" y="22" fill="white" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="9" fontStyle="italic" textAnchor="middle">ZPMC</text>
                <text x="100" y="24" fill="#1c3d70" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="15" letterSpacing="1">LANKA</text>
              </svg>
            </div>
          )}

          {/* Quick Collapse button below card */}
          {!isLogo && node.data.hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse(node.id);
              }}
              className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-5.5 w-5.5 rounded-full bg-white border border-slate-200 hover:border-slate-350 text-slate-500 hover:text-slate-800 flex items-center justify-center transition shadow-xs cursor-pointer z-20 hover:scale-110"
              title={node.data.isCollapsed ? 'Expand branch' : 'Collapse branch'}
            >
              {node.data.isCollapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {/* Hover actions panel at the top (for edit layout / inspection details) */}
          {!isLogo && hovered && (
            <div 
              className="absolute -top-6.5 left-1/2 -translate-x-1/2 bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 flex items-center gap-1.5 shadow-md z-30 animate-in fade-in slide-in-from-bottom-1 duration-100"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => onInspectDetails(node.id)}
                className="px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition cursor-pointer"
              >
                Inspect
              </button>

              {!isReadOnly && (
                <>
                  <button
                    onClick={() => onAddChild(node.id)}
                    className="px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-450 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded transition cursor-pointer"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete node "${node.data.title}"?`)) {
                        onDeleteNode(node.id);
                      }
                    }}
                    className="px-1.5 py-0.5 text-[9px] font-bold text-red-650 dark:text-red-450 hover:bg-red-50 dark:hover:bg-red-950/20 rounded transition cursor-pointer"
                  >
                    Del
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}

// Subtle atmospheric background geometric floating particle field
function FloatingParticles({ count = 150 }) {
  const pointsRef = useRef<THREE.Points>(null);
  
  const [positions, velocities] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 36;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 3; // spread in background depth
      
      vel.push(
        (Math.random() - 0.5) * 0.012,
        (Math.random() - 0.5) * 0.012,
        (Math.random() - 0.5) * 0.008
      );
    }
    return [pos, vel];
  }, [count]);

  useFrame(() => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    
    for (let i = 0; i < count; i++) {
      arr[i * 3] += velocities[i * 3];
      arr[i * 3 + 1] += velocities[i * 3 + 1];
      arr[i * 3 + 2] += velocities[i * 3 + 2];
      
      if (Math.abs(arr[i * 3]) > 18) velocities[i * 3] *= -1;
      if (Math.abs(arr[i * 3 + 1]) > 13) velocities[i * 3 + 1] *= -1;
      if (Math.abs(arr[i * 3 + 2]) > 6) velocities[i * 3 + 2] *= -1;
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        color="#818cf8"
        transparent
        opacity={0.35}
        depthWrite={false}
      />
    </points>
  );
}

// CameraController responsible for bounds fitting & damping dollies to clicked branches
function CameraController({ bounds, selectedNodeId, nodeMap }: any) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  
  const [targetPos, setTargetPos] = useState(new THREE.Vector3(0, 0, 15));
  const [targetLookAt, setTargetLookAt] = useState(new THREE.Vector3(0, 0, 0));
  const isInteracting = useRef(false);

  useEffect(() => {
    isInteracting.current = false; // reset interaction blocks on selection/bounds updates
    
    if (selectedNodeId) {
      const node = nodeMap.get(selectedNodeId);
      if (node) {
        const x = node.position.x * SCALE;
        const y = -node.position.y * SCALE;
        const depth = getNodeDepth(selectedNodeId, nodeMap);
        const z = -depth * 0.35;
        
        // Dolly close to selected card, looking slightly down
        setTargetLookAt(new THREE.Vector3(x, y, z));
        setTargetPos(new THREE.Vector3(x, y + 0.8, z + 3.2));
      }
    } else if (bounds) {
      // Fit full chart bounds
      const tLook = new THREE.Vector3(bounds.centerX, bounds.centerY, bounds.centerZ);
      const tPos = new THREE.Vector3(
        bounds.centerX,
        bounds.centerY + Math.max(bounds.width * 0.22, 1.2),
        Math.max(bounds.maxDim * 0.95, 8.5)
      );
      setTargetLookAt(tLook);
      setTargetPos(tPos);
    }
  }, [selectedNodeId, bounds, nodeMap]);

  useFrame(() => {
    if (isInteracting.current) return;
    
    // Smooth camera damping
    camera.position.lerp(targetPos, 0.05);
    
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAt, 0.05);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      maxPolarAngle={Math.PI / 2.15} // Prevents looking below tree level
      minPolarAngle={Math.PI / 7}    // Prevents directly overhead views
      minDistance={1.5}
      maxDistance={38}
      onStart={() => {
        isInteracting.current = true;
      }}
    />
  );
}

export default function OrgChart3D() {
  const {
    nodes,
    edges,
    selectedNodeId,
    setSelectedNodeId,
    toggleCollapse,
    deleteNode,
    role,
    theme,
    searchQuery,
    filterDeptType,
    filterEmployeeMin,
    filterEmployeeMax
  } = useOrgStore();

  const isReadOnly = role === 'Viewer';

  // State handles for Quick Dialog Actions
  const [activeParentId, setActiveParentId] = useState<string | undefined>(undefined);
  
  // Custom trigger hook for LeftSidebar Add reporting nodes
  const triggerAddChild = (id: string) => {
    setSelectedNodeId(id);
    // Trigger Sidebar / global action add reporting child
    setTimeout(() => {
      const actionBtn = document.querySelector('[class*="Add Reporting Child"]') as HTMLButtonElement;
      if (actionBtn) {
        actionBtn.click();
      }
    }, 100);
  };

  const nodeMap = useMemo(() => {
    const map = new Map<string, any>();
    nodes.forEach(n => map.set(n.id, n));
    return map;
  }, [nodes]);

  // Compute bounding box metrics
  const bounds = useMemo(() => {
    if (nodes.length === 0) return null;
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    nodes.forEach(n => {
      const x = n.position.x * SCALE;
      const y = -n.position.y * SCALE;
      const d = getNodeDepth(n.id, nodeMap);
      const z = -d * 0.35;

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    });

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const width = maxX - minX;
    const height = maxY - minY;
    
    return {
      centerX,
      centerY,
      centerZ,
      width,
      height,
      maxDim: Math.max(width, height)
    };
  }, [nodes, nodeMap]);

  // Evaluate matching constraints for dimming/filtering
  const isSearchActive = !!searchQuery || !!filterDeptType || filterEmployeeMin !== null || filterEmployeeMax !== null;

  const matchesSearch = (data: any) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      data.title?.toLowerCase().includes(q) ||
      data.manager?.toLowerCase().includes(q) ||
      data.departmentType?.toLowerCase().includes(q)
    );
  };

  const matchesDept = (data: any) => {
    if (!filterDeptType) return true;
    return data.departmentType === filterDeptType;
  };

  const matchesEmployeeRange = (data: any) => {
    const count = data.employeeCount || 0;
    if (filterEmployeeMin !== null && count < filterEmployeeMin) return false;
    if (filterEmployeeMax !== null && count > filterEmployeeMax) return false;
    return true;
  };

  const getFilteredStatus = (n: any) => {
    return matchesSearch(n.data) && matchesDept(n.data) && matchesEmployeeRange(n.data);
  };

  // 3D Bezier line coordinates
  const threeConnectors = useMemo(() => {
    return edges
      .map(edge => {
        const parent = nodeMap.get(edge.source);
        const child = nodeMap.get(edge.target);
        if (!parent || !child) return null;

        const x1 = parent.position.x * SCALE;
        const y1 = -parent.position.y * SCALE;
        const d1 = getNodeDepth(parent.id, nodeMap);
        const z1 = -d1 * 0.35;

        const x2 = child.position.x * SCALE;
        const y2 = -child.position.y * SCALE;
        const d2 = getNodeDepth(child.id, nodeMap);
        const z2 = -d2 * 0.35;

        // Visual layout dimension adjustments for connectors anchor points
        const parentVariant = parent.data?.styleVariant || 'sub-unit';
        const childVariant = child.data?.styleVariant || 'sub-unit';
        
        const parentH = parentVariant === 'stacked-item' ? 0.52 : parentVariant === 'team-header' ? 0.54 : 0.75;
        const childH = childVariant === 'stacked-item' ? 0.52 : childVariant === 'team-header' ? 0.54 : 0.75;

        const isDashed = !!edge.style?.strokeDasharray;
        const color = edge.style?.stroke || '#cbd5e1';

        return {
          id: edge.id,
          start: [x1, y1 - parentH / 2, z1] as [number, number, number],
          end: [x2, y2 + childH / 2, z2] as [number, number, number],
          color,
          depth: d1,
          isDashed
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);
  }, [edges, nodeMap]);

  return (
    <div className="w-full h-full relative bg-slate-50 dark:bg-slate-950 transition-colors duration-300 font-sans">
      
      {/* Styles for glassmorphic cards and glows */}
      <style dangerouslySetInnerHTML={{ __html: `
        .executive-glow {
          box-shadow: 0 0 16px rgba(99, 102, 241, 0.45), inset 0 0 8px rgba(255, 255, 255, 0.15);
          border: 1.5px solid rgba(99, 102, 241, 0.6);
        }
        .executive-glow-hover {
          box-shadow: 0 0 26px rgba(99, 102, 241, 0.75), inset 0 0 10px rgba(255, 255, 255, 0.25);
          border: 1.8px solid rgba(99, 102, 241, 0.9);
        }
        .text-slate-350 {
          color: #cbd5e1b0;
        }
        .text-slate-655 {
          color: #475569e0;
        }
      `}} />

      {/* Primary 3D WebGL Canvas */}
      <Canvas 
        camera={{ fov: 48, position: [0, 2, 14] }}
        onPointerMissed={() => setSelectedNodeId(null)}
      >
        <ambientLight intensity={theme === 'dark' ? 0.45 : 0.65} />
        
        {/* soft directional lighting to give physics based materials depth */}
        <directionalLight 
          position={[6, 12, 10]} 
          intensity={theme === 'dark' ? 1.0 : 1.4} 
        />
        
        <pointLight position={[-8, -8, 8]} intensity={0.3} />

        {/* Dynamic environment map preset for reflections */}
        <Environment preset="apartment" />

        {/* Floating atmospheric background particles */}
        <FloatingParticles count={140} />

        {/* 3D Connector lines */}
        {threeConnectors.map(conn => (
          <ThreeConnector
            key={conn.id}
            start={conn.start}
            end={conn.end}
            color={conn.color}
            depth={conn.depth}
            isDashed={conn.isDashed}
          />
        ))}

        {/* 3D Org Nodes */}
        {nodes.map(node => (
          <ThreeOrgNode
            key={node.id}
            node={node}
            nodeMap={nodeMap}
            isSelected={selectedNodeId === node.id}
            isReadOnly={isReadOnly}
            isMatched={getFilteredStatus(node)}
            isSearchActive={isSearchActive}
            theme={theme}
            onSelect={setSelectedNodeId}
            onToggleCollapse={toggleCollapse}
            onInspectDetails={setSelectedNodeId}
            onAddChild={triggerAddChild}
            onDeleteNode={deleteNode}
          />
        ))}

        {/* Camera movement and damping */}
        <CameraController bounds={bounds} selectedNodeId={selectedNodeId} nodeMap={nodeMap} />
      </Canvas>

      {/* Floating Toolbar controls overlay (Bottom Right) */}
      <div className="absolute bottom-5 right-5 z-20 flex flex-col gap-2 shadow-xs select-none">
        <button
          onClick={() => setSelectedNodeId(null)}
          className="w-8 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center font-black text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer text-[9px] shadow-sm"
          title="Reset Camera / Fit View"
        >
          FIT
        </button>
      </div>

    </div>
  );
}
