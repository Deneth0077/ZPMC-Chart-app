'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Rotate3d, RefreshCw } from 'lucide-react';

interface ThreeModelViewerProps {
  departmentType: string;
  title: string;
  color: string;
}

export default function ThreeModelViewer({ departmentType, title, color }: ThreeModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;

    // Get current container size
    const width = container.clientWidth || 280;
    const height = 180;

    // 1. Scene & Group Setup
    const scene = new THREE.Scene();
    
    // Transparent or deep slate background matching properties panel style
    scene.background = new THREE.Color('#0f172a'); // Tailored deep dark slate bg for neon pop contrast
    scene.fog = new THREE.FogExp2('#0f172a', 0.08);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    // 3. Renderer Setup
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 4. Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    // Directional studio light
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    // Point Light 1: Blue/Cyan neon accent from the left
    const pointLight1 = new THREE.PointLight(0x06b6d4, 1.8, 15);
    pointLight1.position.set(-4, 2, 3);
    scene.add(pointLight1);

    // Point Light 2: Purple/Pink neon accent from the right
    const pointLight2 = new THREE.PointLight(0xd946ef, 1.5, 15);
    pointLight2.position.set(4, -1, 3);
    scene.add(pointLight2);

    // Build the 3D model geometry dynamically
    buildModelGeometry(departmentType, title, color, modelGroup);

    // Center modelGroup relative to children bounds
    const box = new THREE.Box3().setFromObject(modelGroup);
    const center = new THREE.Vector3();
    box.getCenter(center);
    modelGroup.position.sub(center);

    // Add a subtle grid base platform below the model
    const gridHelper = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
    gridHelper.position.y = -1.8;
    scene.add(gridHelper);

    // 5. Interaction variables
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let targetRotationY = 0;
    let targetRotationX = 0;
    let autoRotateTime = 0;

    // Reset rotation trigger helper
    const resetRotation = () => {
      targetRotationX = 0;
      targetRotationY = 0;
      modelGroup.rotation.set(0, 0, 0);
    };

    const handleMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = {
        x: e.clientX,
        y: e.clientY
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const deltaMove = {
        x: e.clientX - previousMousePosition.x,
        y: e.clientY - previousMousePosition.y
      };

      // Apply rotation on group
      modelGroup.rotation.y += deltaMove.x * 0.007;
      modelGroup.rotation.x += deltaMove.y * 0.007;

      // Restrict rotation X to avoid flipping upside down
      modelGroup.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, modelGroup.rotation.x));

      previousMousePosition = {
        x: e.clientX,
        y: e.clientY
      };
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    // Touch support for mobile devices
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        isDragging = true;
        previousMousePosition = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging || !e.touches[0]) return;

      const deltaMove = {
        x: e.touches[0].clientX - previousMousePosition.x,
        y: e.touches[0].clientY - previousMousePosition.y
      };

      modelGroup.rotation.y += deltaMove.x * 0.008;
      modelGroup.rotation.x += deltaMove.y * 0.008;
      modelGroup.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, modelGroup.rotation.x));

      previousMousePosition = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    };

    // Register event listeners directly on canvas to limit drag scope
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', handleMouseUp);

    // 6. Animation loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Auto-rotation when not dragging
      if (!isDragging) {
        autoRotateTime += 0.005;
        // Slowly float up and down
        modelGroup.position.y = (box.getCenter(new THREE.Vector3()).y - center.y) + Math.sin(autoRotateTime * 2) * 0.08;
        
        // Auto-spin
        modelGroup.rotation.y += 0.006;
        
        // Return X rotation slowly to a nice flat angle
        modelGroup.rotation.x += (0.15 - modelGroup.rotation.x) * 0.02;
      }

      renderer.render(scene, camera);
    };

    animate();

    // 7. Resize Handler
    const handleResize = () => {
      const newWidth = container.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    // 8. Clean up resources on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleMouseUp);

      // Recursive cleanup of scene elements, geometries, and materials to prevent leaks
      modelGroup.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry) object.geometry.dispose();
          if (Array.isArray(object.material)) {
            object.material.forEach((mat) => mat.dispose());
          } else if (object.material) {
            object.material.dispose();
          }
        }
      });
      gridHelper.geometry.dispose();
      (gridHelper.material as THREE.Material).dispose();
      renderer.dispose();
    };
  }, [departmentType, title, color]);

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-[180px] bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-inner group select-none flex flex-col justify-end"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />
      
      {/* HUD Panel Overlay */}
      <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none opacity-85">
        <div className="flex items-center gap-1.5 bg-slate-950/80 px-2 py-0.5 rounded-md border border-slate-800/80 backdrop-blur-xs">
          <Rotate3d className="h-3 w-3 text-cyan-450 animate-spin-slow" />
          <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
            3D Division Preview
          </span>
        </div>

        <div className="text-[9px] text-slate-400 font-bold bg-slate-950/80 px-2 py-0.5 rounded-md border border-slate-800/80 backdrop-blur-xs">
          Drag to Rotate
        </div>
      </div>

      {/* Glossy Grid base overlay reflection */}
      <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-slate-950/90 to-transparent pointer-events-none" />
    </div>
  );
}

// Procedural Geometry builders inside WebGL environment (no network image assets needed)
function buildModelGeometry(dept: string, titleStr: string, color: string, group: THREE.Group) {
  const deptLower = dept.toLowerCase();
  const titleLower = titleStr.toLowerCase();

  // Color mappings
  const primaryColor = new THREE.Color(color || '#3b82f6');
  const secondaryColor = new THREE.Color('#1e3a8a'); // Dark blue ZPMC secondary color
  const darkSlateColor = new THREE.Color('#334155');
  const wheelColor = new THREE.Color('#1e293b');
  const whiteColor = new THREE.Color('#ffffff');

  // Standard glossy materials
  const primaryMaterial = new THREE.MeshPhongMaterial({ 
    color: primaryColor, 
    shininess: 70, 
    specular: 0x555555 
  });
  
  const secondaryMaterial = new THREE.MeshPhongMaterial({ 
    color: secondaryColor, 
    shininess: 60, 
    specular: 0x444444 
  });

  const slateMaterial = new THREE.MeshPhongMaterial({ 
    color: darkSlateColor, 
    shininess: 40 
  });

  const wheelMaterial = new THREE.MeshPhongMaterial({ 
    color: wheelColor, 
    shininess: 20 
  });

  const glassMaterial = new THREE.MeshPhongMaterial({ 
    color: 0x93c5fd, 
    shininess: 100, 
    transparent: true, 
    opacity: 0.75 
  });

  const warningMaterial = new THREE.MeshPhongMaterial({
    color: 0xef4444, // Red
    shininess: 80
  });

  const greenMaterial = new THREE.MeshPhongMaterial({
    color: 0x10b981, // Green
    shininess: 60
  });

  // 1. ENGINEERING / CRANE EQUIPMENT (A 3D Portal Gantry Crane)
  if (
    deptLower === 'engineering' || 
    titleLower.includes('engineering') || 
    titleLower.includes('crane') || 
    titleLower.includes('fitter') ||
    titleLower.includes('mason') ||
    titleLower.includes('tech')
  ) {
    // Structural color is node theme or classic ZPMC yellow
    const craneThemeColor = color ? primaryColor : new THREE.Color('#eab308');
    const craneThemeMaterial = new THREE.MeshPhongMaterial({ color: craneThemeColor, shininess: 65 });

    // Track rails at base
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 3.6), slateMaterial);
    railL.position.set(-1.8, -1.7, 0);
    group.add(railL);

    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 3.6), slateMaterial);
    railR.position.set(1.8, -1.7, 0);
    group.add(railR);

    // Gantry travel bogies (bottom wheel bases)
    const bogieL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 2.0), secondaryMaterial);
    bogieL.position.set(-1.8, -1.5, 0);
    group.add(bogieL);

    const bogieR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 2.0), secondaryMaterial);
    bogieR.position.set(1.8, -1.5, 0);
    group.add(bogieR);

    // Vertical Legs (A-frame structure)
    // Left side legs
    const legLF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), craneThemeMaterial);
    legLF.position.set(-1.7, 0.1, 0.6);
    legLF.rotation.z = -0.06;
    legLF.rotation.x = -0.05;
    group.add(legLF);

    const legLB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), craneThemeMaterial);
    legLB.position.set(-1.7, 0.1, -0.6);
    legLB.rotation.z = -0.06;
    legLB.rotation.x = 0.05;
    group.add(legLB);

    // Right side legs
    const legRF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), craneThemeMaterial);
    legRF.position.set(1.7, 0.1, 0.6);
    legRF.rotation.z = 0.06;
    legRF.rotation.x = -0.05;
    group.add(legRF);

    const legRB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), craneThemeMaterial);
    legRB.position.set(1.7, 0.1, -0.6);
    legRB.rotation.z = 0.06;
    legRB.rotation.x = 0.05;
    group.add(legRB);

    // Portal transverse top girders
    const crossBeamL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1.4), craneThemeMaterial);
    crossBeamL.position.set(-1.6, 1.7, 0);
    group.add(crossBeamL);

    const crossBeamR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1.4), craneThemeMaterial);
    crossBeamR.position.set(1.6, 1.7, 0);
    group.add(crossBeamR);

    // Long main double girders (boom girder)
    const mainGirder1 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 0.2), craneThemeMaterial);
    mainGirder1.position.set(0.2, 1.9, 0.3);
    group.add(mainGirder1);

    const mainGirder2 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 0.2), craneThemeMaterial);
    mainGirder2.position.set(0.2, 1.9, -0.3);
    group.add(mainGirder2);

    // Trolley machinery house
    const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.95), secondaryMaterial);
    trolley.position.set(0.0, 2.15, 0);
    group.add(trolley);

    // Cables hanging down
    const cableGeom = new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6);
    const cable1 = new THREE.Mesh(cableGeom, slateMaterial);
    cable1.position.set(0.0, 1.15, 0.2);
    group.add(cable1);

    const cable2 = new THREE.Mesh(cableGeom, slateMaterial);
    cable2.position.set(0.0, 1.15, -0.2);
    group.add(cable2);

    // Spreader bar
    const spreader = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.6), warningMaterial);
    spreader.position.set(0.0, 0.4, 0);
    group.add(spreader);

    // Cargo Container loaded
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.55), primaryMaterial);
    cargo.position.set(0.0, 0.1, 0);
    group.add(cargo);

    // Small ribs on container for extra fidelity
    for (let xOffset = -0.4; xOffset <= 0.4; xOffset += 0.2) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.47, 0.57), primaryMaterial);
      rib.position.set(xOffset, 0.1, 0);
      group.add(rib);
    }
  }
  // 2. MOBILE EQUIPMENT / PORT VEHICLES (Straddle Carrier / Truck)
  else if (
    titleLower.includes('mobile') || 
    titleLower.includes('truck') || 
    titleLower.includes('carrier') || 
    titleLower.includes('auto') || 
    titleLower.includes('driver') ||
    titleLower.includes('vehicle')
  ) {
    // Chassis platform
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.25, 1.25), slateMaterial);
    chassis.position.set(-0.15, -0.4, 0);
    group.add(chassis);

    // Truck Cab cabin
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 1.15), primaryMaterial);
    cab.position.set(0.95, 0.2, 0);
    group.add(cab);

    // Windshield glass
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.95), glassMaterial);
    windshield.position.set(1.38, 0.35, 0);
    group.add(windshield);

    // Side windows
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.05), glassMaterial);
    winL.position.set(0.95, 0.35, 0.58);
    group.add(winL);

    const winR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.05), glassMaterial);
    winR.position.set(0.95, 0.35, -0.58);
    group.add(winR);

    // Wheel cylinders
    const whGeom = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16);
    
    const w1 = new THREE.Mesh(whGeom, wheelMaterial);
    w1.rotation.x = Math.PI / 2;
    w1.position.set(0.8, -0.65, 0.55);
    group.add(w1);

    const w2 = new THREE.Mesh(whGeom, wheelMaterial);
    w2.rotation.x = Math.PI / 2;
    w2.position.set(0.8, -0.65, -0.55);
    group.add(w2);

    const w3 = new THREE.Mesh(whGeom, wheelMaterial);
    w3.rotation.x = Math.PI / 2;
    w3.position.set(-0.5, -0.65, 0.55);
    group.add(w3);

    const w4 = new THREE.Mesh(whGeom, wheelMaterial);
    w4.rotation.x = Math.PI / 2;
    w4.position.set(-0.5, -0.65, -0.55);
    group.add(w4);

    const w5 = new THREE.Mesh(whGeom, wheelMaterial);
    w5.rotation.x = Math.PI / 2;
    w5.position.set(-1.2, -0.65, 0.55);
    group.add(w5);

    const w6 = new THREE.Mesh(whGeom, wheelMaterial);
    w6.rotation.x = Math.PI / 2;
    w6.position.set(-1.2, -0.65, -0.55);
    group.add(w6);

    // Cargo Container loaded on flatbed
    const containerColor = new THREE.Color('#0891b2');
    const containerMat = new THREE.MeshPhongMaterial({ color: containerColor, shininess: 50 });
    const boxCargo = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 1.15), containerMat);
    boxCargo.position.set(-0.55, 0.2, 0);
    group.add(boxCargo);

    // Container vertical ridges
    for (let xOffset = -0.75; xOffset <= 0.75; xOffset += 0.25) {
      const cargoRib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.97, 1.17), containerMat);
      cargoRib.position.set(-0.55 + xOffset, 0.2, 0);
      group.add(cargoRib);
    }
  }
  // 3. HSE / ENVIRONMENT / SAFETY (Safety Shield & Green Ring)
  else if (
    deptLower === 'hse' || 
    titleLower.includes('hse') || 
    titleLower.includes('safety') || 
    titleLower.includes('hazard') ||
    titleLower.includes('officer') ||
    titleLower.includes('maintenance') ||
    titleLower.includes('facility')
  ) {
    const hseColor = color ? primaryColor : new THREE.Color('#ea580c');
    const hseMaterial = new THREE.MeshPhongMaterial({ color: hseColor, shininess: 70 });
    
    // Shield backing border plate
    const baseShield = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.2), new THREE.MeshPhongMaterial({ color: 0xf8fafc, shininess: 85 }));
    group.add(baseShield);

    // Shield inner face plate
    const innerShield = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 0.26), hseMaterial);
    innerShield.position.set(0, 0.05, 0.02);
    group.add(innerShield);

    // White safety cross in center
    const crossMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 80 });
    const vCross = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.32), crossMaterial);
    vCross.position.set(0, 0.05, 0.04);
    group.add(vCross);

    const hCross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 0.32), crossMaterial);
    hCross.position.set(0, 0.05, 0.04);
    group.add(hCross);

    // Bottom tip cone of shield
    const tipBase = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.6, 4), new THREE.MeshPhongMaterial({ color: 0xf8fafc, shininess: 85 }));
    tipBase.rotation.y = Math.PI / 4;
    tipBase.rotation.x = Math.PI;
    tipBase.position.set(0, -1.35, 0);
    group.add(tipBase);

    const tipInner = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.52, 4), hseMaterial);
    tipInner.rotation.y = Math.PI / 4;
    tipInner.rotation.x = Math.PI;
    tipInner.position.set(0, -1.27, 0.02);
    group.add(tipInner);

    // Surrounding green orbit ring representing "Environment"
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.06, 8, 36), greenMaterial);
    ring.rotation.x = Math.PI / 2.5;
    group.add(ring);
  }
  // 4. HR & ADMINISTRATION / NETWORKS (Rotating interconnect nodes)
  else if (
    deptLower.includes('hr') || 
    deptLower.includes('admin') || 
    titleLower.includes('hr') || 
    titleLower.includes('lead') ||
    titleLower.includes('executive') || 
    titleLower.includes('assistant') ||
    titleLower.includes('admin')
  ) {
    const hrColor = color ? primaryColor : new THREE.Color('#7c3aed');
    const hrMaterial = new THREE.MeshPhongMaterial({ color: hrColor, shininess: 80 });
    const connectorMat = new THREE.MeshPhongMaterial({ color: 0xe2e8f0, shininess: 40 });

    // Main central node representing organization root
    const rootNode = new THREE.Mesh(new THREE.SphereGeometry(0.65, 24, 24), hrMaterial);
    group.add(rootNode);

    // Surrounding sub-units (orbiting department nodes)
    const positions = [
      new THREE.Vector3(1.3, 0.9, 0.4),
      new THREE.Vector3(-1.3, 0.9, -0.4),
      new THREE.Vector3(0.9, -0.9, 0.9),
      new THREE.Vector3(-0.9, -0.9, -0.9),
      new THREE.Vector3(0, 1.3, -1.1),
      new THREE.Vector3(0, -1.3, 1.1),
    ];

    positions.forEach((pos) => {
      // Small sphere node
      const subNode = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), new THREE.MeshPhongMaterial({ color: 0xa78bfa, shininess: 80 }));
      subNode.position.copy(pos);
      group.add(subNode);

      // Cyber connector line
      const dirVec = pos.clone().normalize();
      const lengthVal = pos.length();
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, lengthVal, 6), connectorMat);
      link.position.copy(pos).multiplyScalar(0.5);
      link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec);
      group.add(link);
    });

    // Orbit ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.025, 8, 48), hrMaterial);
    ring.rotation.x = Math.PI / 3.2;
    group.add(ring);
  }
  // 5. FINANCE & BUDGET (Bar Charts & Growth Trend Line)
  else if (
    deptLower === 'finance' || 
    titleLower.includes('finance') || 
    titleLower.includes('account') || 
    titleLower.includes('budget') || 
    titleLower.includes('procurement') ||
    titleLower.includes('purchasing') ||
    titleLower.includes('officer')
  ) {
    const finColor = color ? primaryColor : new THREE.Color('#3b82f6');
    const finMaterial = new THREE.MeshPhongMaterial({ color: finColor, shininess: 70 });

    const plateMat = new THREE.MeshPhongMaterial({ color: 0x475569, shininess: 30 });
    const arrowMat = new THREE.MeshPhongMaterial({ color: 0xef4444, shininess: 80 });

    // Platform disk
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 32), plateMat);
    basePlate.position.y = -1.0;
    group.add(basePlate);

    // 3D Columns
    const colWidth = 0.35;
    const colHeights = [0.8, 1.5, 2.2];
    const colX = [-0.65, 0, 0.65];
    const colZ = [-0.15, 0.1, -0.15];
    const colColors = [new THREE.Color('#38bdf8'), greenMaterial.color, finColor];

    const bars: THREE.Mesh[] = [];

    for (let i = 0; i < 3; i++) {
      const h = colHeights[i];
      const meshBar = new THREE.Mesh(
        new THREE.BoxGeometry(colWidth, h, colWidth),
        new THREE.MeshPhongMaterial({ color: colColors[i], shininess: 60 })
      );
      meshBar.position.set(colX[i], -1.0 + h/2, colZ[i]);
      group.add(meshBar);
      bars.push(meshBar);
    }

    // Connect top points with red trend line cylinders
    const topPts = bars.map((b, idx) => new THREE.Vector3(colX[idx], -1.0 + colHeights[idx], colZ[idx]));
    
    for (let i = 0; i < 2; i++) {
      const p1 = topPts[i];
      const p2 = topPts[i+1];
      const d = new THREE.Vector3().subVectors(p2, p1);
      const l = d.length();
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, l, 6), arrowMat);
      line.position.copy(p1).addScaledVector(d, 0.5);
      line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      group.add(line);
    }

    // Red growth arrow head
    const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 12), arrowMat);
    const growthDirection = new THREE.Vector3().subVectors(topPts[2], topPts[1]).normalize();
    arrowCone.position.copy(topPts[2]).addScaledVector(growthDirection, 0.08);
    arrowCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), growthDirection);
    group.add(arrowCone);
  }
  // 6. EXECUTIVE / GENERAL LEADERSHIP (Corporate Diamond Star Shield)
  else {
    const goldMaterial = new THREE.MeshPhongMaterial({ color: 0xeab308, shininess: 95, specular: 0xffffff });
    const blueMaterial = new THREE.MeshPhongMaterial({ color: color ? primaryColor : new THREE.Color('#1c3d70'), shininess: 75 });

    // Outer gold diamond plate
    const outerPl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.15), goldMaterial);
    outerPl.rotation.z = Math.PI / 4;
    group.add(outerPl);

    // Inner blue diamond plate
    const innerPl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.22), blueMaterial);
    innerPl.rotation.z = Math.PI / 4;
    innerPl.position.set(0, 0, 0.02);
    group.add(innerPl);

    // Compass star lines
    const makeStarLine = (angZ: number, length: number) => {
      const ray = new THREE.Mesh(new THREE.BoxGeometry(0.12, length, 0.08), goldMaterial);
      ray.rotation.z = angZ;
      ray.position.set(0, 0, 0.14);
      group.add(ray);
    };

    makeStarLine(0, 0.85);
    makeStarLine(Math.PI / 2, 0.85);
    makeStarLine(Math.PI / 4, 0.65);
    makeStarLine(-Math.PI / 4, 0.65);

    // Glowing core sphere
    const coreSph = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), goldMaterial);
    coreSph.position.set(0, 0, 0.16);
    group.add(coreSph);

    // Floating gold halo ring
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.035, 8, 48), goldMaterial);
    halo.rotation.x = Math.PI / 2.3;
    halo.rotation.y = Math.PI / 7;
    group.add(halo);
  }
}
