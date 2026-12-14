import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LineageConstellationCanvasProps {
  decisionCount: number;
  openFlagCount: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const LineageConstellationCanvas: React.FC<
  LineageConstellationCanvasProps
> = ({ decisionCount, openFlagCount }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ decisionCount, openFlagCount });

  useEffect(() => {
    stateRef.current = { decisionCount, openFlagCount };
  }, [decisionCount, openFlagCount]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 220;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0f2438, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 11.5);

    const graphGroup = new THREE.Group();
    // Weight the architectural graph slightly toward the right editorial field
    graphGroup.position.set(2.4, 0, 0);
    scene.add(graphGroup);

    // Deterministic node field representing Decision Ledger & Teamwork Graph lineage
    const NODE_COUNT = 34;
    const basePositions: THREE.Vector3[] = [];
    const phases: number[] = [];

    for (let i = 0; i < NODE_COUNT; i++) {
      const t = i / (NODE_COUNT - 1);
      const angle = i * 2.399963229728653; // golden angle
      const radius = 1.4 + Math.sqrt(t) * 4.9;
      const x = Math.cos(angle) * radius * 1.45;
      const y = Math.sin(angle) * radius * 0.52 + (i % 3 - 1) * 0.35;
      const z = ((i % 7) - 3) * 0.72;
      basePositions.push(new THREE.Vector3(x, y, z));
      phases.push(i * 0.47);
    }

    // Architectural faceted nodes via InstancedMesh
    const nodeGeo = new THREE.OctahedronGeometry(0.11, 0);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });
    const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
    instancedNodes.frustumCulled = false;

    const skyColor = new THREE.Color('#7EB2D8');
    const linenColor = new THREE.Color('#F2ECDD');
    const crimsonColor = new THREE.Color('#E06666');

    for (let i = 0; i < NODE_COUNT; i++) {
      _dummy.position.copy(basePositions[i]);
      const scale = i % 6 === 0 ? 1.45 : i % 3 === 0 ? 1.05 : 0.72;
      _dummy.scale.setScalar(scale);
      _dummy.rotation.set(i * 0.4, i * 0.7, 0);
      _dummy.updateMatrix();
      instancedNodes.setMatrixAt(i, _dummy.matrix);
      _color.copy(i % 5 === 0 ? linenColor : skyColor);
      instancedNodes.setColorAt(i, _color);
    }
    instancedNodes.instanceMatrix.needsUpdate = true;
    if (instancedNodes.instanceColor) {
      instancedNodes.instanceColor.needsUpdate = true;
    }
    graphGroup.add(instancedNodes);

    // Lineage edges (DECIDES_FOR / SUPERSEDES connections)
    const edgeCoords: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      for (let j = i + 1; j < NODE_COUNT; j++) {
        const dist = basePositions[i].distanceTo(basePositions[j]);
        if (dist < 2.65) {
          edgeCoords.push(
            basePositions[i].x,
            basePositions[i].y,
            basePositions[i].z,
            basePositions[j].x,
            basePositions[j].y,
            basePositions[j].z
          );
        }
      }
    }

    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(edgeCoords, 3)
    );
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x7eb2d8,
      transparent: true,
      opacity: 0.24,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    graphGroup.add(edgeLines);

    // Subtle architectural horizon rings echoing precision drafting instruments
    const ringGeo = new THREE.RingGeometry(4.4, 4.43, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7eb2d8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.x = Math.PI * 0.36;
    outerRing.rotation.y = -Math.PI * 0.12;
    graphGroup.add(outerRing);

    const innerRingGeo = new THREE.RingGeometry(2.6, 2.625, 64);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf2ecdd,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.44;
    innerRing.rotation.y = Math.PI * 0.18;
    graphGroup.add(innerRing);

    // Pointer parallax target
    let targetX = 0;
    let targetY = 0;
    let currentRotX = 0;
    let currentRotY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetY = nx * 0.18;
      targetX = ny * 0.1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Resize observer for responsive masthead
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      graphGroup.position.x = w < 768 ? 0.6 : 2.4;
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let lastOpenFlags = -1;

    const updateFlagAccentColors = (openFlags: number) => {
      if (openFlags === lastOpenFlags) return;
      lastOpenFlags = openFlags;
      const alertNodes = Math.min(openFlags * 2, 6);
      for (let i = 0; i < NODE_COUNT; i++) {
        if (alertNodes > 0 && i < alertNodes) {
          _color.copy(crimsonColor);
        } else {
          _color.copy(i % 5 === 0 ? linenColor : skyColor);
        }
        instancedNodes.setColorAt(i, _color);
      }
      if (instancedNodes.instanceColor) {
        instancedNodes.instanceColor.needsUpdate = true;
      }
    };

    const renderFrame = (dt: number, elapsed: number) => {
      updateFlagAccentColors(stateRef.current.openFlagCount);

      currentRotY = THREE.MathUtils.damp(currentRotY, targetY, 3.2, dt);
      currentRotX = THREE.MathUtils.damp(currentRotX, targetX, 3.2, dt);

      graphGroup.rotation.y = elapsed * 0.065 + currentRotY;
      graphGroup.rotation.x = Math.sin(elapsed * 0.14) * 0.05 + currentRotX;
      outerRing.rotation.z = elapsed * 0.04;
      innerRing.rotation.z = -elapsed * 0.06;

      for (let i = 0; i < NODE_COUNT; i++) {
        const bp = basePositions[i];
        const lift = Math.sin(elapsed * 0.8 + phases[i]) * 0.06;
        _dummy.position.set(bp.x, bp.y + lift, bp.z);
        const scale = i % 6 === 0 ? 1.45 : i % 3 === 0 ? 1.05 : 0.72;
        _dummy.scale.setScalar(scale);
        _dummy.rotation.set(elapsed * 0.25 + i, elapsed * 0.35 + i, 0);
        _dummy.updateMatrix();
        instancedNodes.setMatrixAt(i, _dummy.matrix);
      }
      instancedNodes.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 100);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    if (prefersReducedMotion) {
      updateFlagAccentColors(stateRef.current.openFlagCount);
      renderer.render(scene, camera);
    } else {
      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.08);
        const elapsed = clock.getElapsedTime();
        renderFrame(dt, elapsed);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };
      if (isSoftwareGl) {
        renderFrame(0.016, 0);
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();

      nodeGeo.dispose();
      nodeMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none opacity-85"
    />
  );
};
