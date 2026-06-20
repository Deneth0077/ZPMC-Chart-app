'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useOrgStore } from '@/store/useOrgStore';

interface ThreeBackgroundProps {
  transform: [number, number, number]; // [x, y, zoom]
}

export default function ThreeBackground({ transform }: ThreeBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const linesRef = useRef<THREE.LineSegments | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const theme = useOrgStore((s) => s.theme);

  // Helper to generate a clean round glowing particle texture
  const createCircleTexture = (colorStr: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.3, colorStr);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 16, 16);
    }
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  };

  // Synchronize Camera with React Flow Viewport Transform (Parallax Effect)
  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;

    const [x, y, zoom] = transform;
    
    // Smoothly interpolate camera position according to panning and zooming
    // Translate 2D offsets to 3D perspective camera space
    camera.position.x = -x * 0.18;
    camera.position.y = y * 0.18;
    
    // Zoom in/out by adjusting distance (Z axis)
    camera.position.z = 450 / Math.max(zoom, 0.1);
  }, [transform]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const camera = cameraRef.current;
      const renderer = rendererRef.current;
      if (!container || !camera || !renderer) return;

      const width = container.clientWidth;
      const height = container.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Initialize ThreeJS Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Create Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(60, width / height, 1, 2000);
    camera.position.set(0, 0, 450);
    cameraRef.current = camera;

    // 2. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. Colors based on theme
    const isDarkTheme = theme === 'dark' || theme === 'glass';
    const particleColor = isDarkTheme ? 'rgba(99, 102, 241, 0.8)' : 'rgba(13, 148, 136, 0.6)';
    const lineColor = isDarkTheme ? '#1e1b4b' : '#ccfbf1';

    // 4. Generate Random Network Particles
    const particleCount = 200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities: number[] = [];

    const spreadWidth = 1200;
    const spreadHeight = 800;
    const spreadDepth = 300;

    for (let i = 0; i < particleCount; i++) {
      // Position particles in a broad cloud layout
      positions[i * 3] = (Math.random() - 0.5) * spreadWidth;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spreadHeight;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spreadDepth;

      // Small slow velocities for floating effect
      velocities.push(
        (Math.random() - 0.5) * 0.15,
        (Math.random() - 0.5) * 0.15,
        (Math.random() - 0.5) * 0.1
      );
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // 5. Points Material & Mesh
    const texture = createCircleTexture(particleColor);
    const material = new THREE.PointsMaterial({
      size: 6,
      map: texture,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: isDarkTheme ? 0.75 : 0.45
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);
    pointsRef.current = points;

    // 6. Connective Lines Mesh
    const lineIndices: number[] = [];
    const maxDistance = 140; // Max distance to draw connecting lines

    // Find nearby node pairs to connect
    for (let i = 0; i < particleCount; i++) {
      for (let j = i + 1; j < particleCount; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < maxDistance) {
          lineIndices.push(i, j);
        }
      }
    }

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    lineGeometry.setIndex(lineIndices);

    const lineMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(lineColor),
      transparent: true,
      opacity: isDarkTheme ? 0.08 : 0.15
    });

    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);
    linesRef.current = lines;

    // 7. Interactive Mouse Drift Trackers
    const mouse = new THREE.Vector2();
    const targetRotation = new THREE.Vector2();

    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

      targetRotation.x = mouse.x * 0.08;
      targetRotation.y = mouse.y * 0.08;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // 8. Animation Render Loop
    const animate = () => {
      const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
      const array = posAttr.array as Float32Array;

      // Animate particle floating positions
      for (let i = 0; i < particleCount; i++) {
        array[i * 3] += velocities[i * 3];
        array[i * 3 + 1] += velocities[i * 3 + 1];
        array[i * 3 + 2] += velocities[i * 3 + 2];

        // Boundary checks to wrap particles back inside
        if (Math.abs(array[i * 3]) > spreadWidth / 2) velocities[i * 3] *= -1;
        if (Math.abs(array[i * 3 + 1]) > spreadHeight / 2) velocities[i * 3 + 1] *= -1;
        if (Math.abs(array[i * 3 + 2]) > spreadDepth / 2) velocities[i * 3 + 2] *= -1;
      }

      posAttr.needsUpdate = true;
      lineGeometry.getAttribute('position').needsUpdate = true;

      // Slow rotational drift reacting to mouse
      if (points) {
        points.rotation.y += (targetRotation.x - points.rotation.y) * 0.05;
        points.rotation.x += (-targetRotation.y - points.rotation.x) * 0.05;
      }
      if (lines) {
        lines.rotation.y += (targetRotation.x - lines.rotation.y) * 0.05;
        lines.rotation.x += (-targetRotation.y - lines.rotation.x) * 0.05;
      }

      renderer.render(scene, camera);
      animationFrameId.current = requestAnimationFrame(animate);
    };

    animate();

    // Cleanup
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      geometry.dispose();
      material.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      renderer.dispose();
    };
  }, [theme]);

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 pointer-events-none z-0 overflow-hidden" 
      style={{ mixBlendMode: theme === 'light' ? 'normal' : 'screen' }}
    />
  );
}
