import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LineageConstellationCanvasProps {
  decisionCount: number;
  openFlagCount: number;
  scanPulseKey?: number;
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

const FIELD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Mouse-reactive topographic isoline and scanline fragment shader
const FIELD_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform float uAlert;
  uniform float uPulseProgress;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0);

    // Interactive pointer lens warp on the topographic field
    vec2 toPtr = p - ptr;
    float distPtr = length(toPtr);
    float warpStrength = exp(-distPtr * 2.2) * 0.24;
    vec2 warpedP = p + normalize(toPtr + vec2(0.0001)) * warpStrength;

    // Flowing dual-octave topographic interference
    float n1 = noise(warpedP * 2.3 + vec2(uTime * 0.26, -uTime * 0.17));
    float n2 = noise(warpedP * 4.6 - vec2(uTime * 0.19, uTime * 0.24) + n1 * 0.8);
    float field = n1 * 0.58 + n2 * 0.42;

    // Crisp luminous topographic isolines
    float contour = abs(fract(field * 6.8 - uTime * 0.18) - 0.5);
    float contourLine = smoothstep(0.055, 0.0, contour) * 0.58;

    // Architectural coordinate micro-grid + glowing intersections
    vec2 gridUv = fract(warpedP * 6.5);
    float gx = smoothstep(0.028, 0.0, min(gridUv.x, 1.0 - gridUv.x));
    float gy = smoothstep(0.028, 0.0, min(gridUv.y, 1.0 - gridUv.y));
    float microGrid = max(gx, gy) * 0.15;
    float gridNode = gx * gy * 0.55;

    // Pointer-reactive luminous halo
    float pointerHalo = exp(-distPtr * 1.9) * 0.72;

    // Continuous sweeping radar scanline across the masthead
    float scanPos = fract(uTime * 0.22);
    float scanWave = smoothstep(0.14, 0.0, abs(uv.x - scanPos)) * 0.52;
    float scanCore = smoothstep(0.012, 0.0, abs(uv.x - scanPos)) * 0.75;

    // Expanding radial shockwave triggered on tab switch / conflict scan
    float ringDist = abs(distPtr - uPulseProgress * 2.2);
    float shockwave = smoothstep(0.14, 0.0, ringDist) * (1.0 - uPulseProgress) * 0.85;

    // Warm Editorial Navy + Luminous Steel Sky + Warm Linen + Crimson Drift Alert
    vec3 baseNavy = vec3(0.059, 0.141, 0.220);   // #0F2438
    vec3 steelSky = vec3(0.494, 0.725, 0.900);   // bright #7EB2D8
    vec3 warmLinen = vec3(0.949, 0.925, 0.867);  // #F2ECDD
    vec3 driftCrimson = vec3(0.92, 0.36, 0.36);

    vec3 accent = mix(steelSky, driftCrimson, clamp(uAlert * 0.65, 0.0, 0.65));

    vec3 col = baseNavy;
    float energy = clamp(contourLine + pointerHalo * 0.6 + scanWave * 0.5 + shockwave, 0.0, 0.92);
    col = mix(col, accent, energy * 0.72);
    col += warmLinen * (microGrid * (0.45 + pointerHalo) + gridNode * (0.35 + pointerHalo * 0.9) + scanCore * 0.35);

    // Balanced vignette: clear left legibility, vibrant mid-to-right canvas
    float rightWeight = smoothstep(0.0, 0.68, uv.x);
    float alpha = clamp(0.32 + rightWeight * 0.62 + pointerHalo * 0.25 + shockwave * 0.3, 0.0, 0.96);

    gl_FragColor = vec4(col, alpha);
  }
`;

export const LineageConstellationCanvas: React.FC<
  LineageConstellationCanvasProps
> = ({ decisionCount, openFlagCount, scanPulseKey = 0 }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    decisionCount,
    openFlagCount,
    scanPulseKey,
    pulseProgress: 1.0,
  });

  useEffect(() => {
    const prevKey = stateRef.current.scanPulseKey;
    stateRef.current.decisionCount = decisionCount;
    stateRef.current.openFlagCount = openFlagCount;
    stateRef.current.scanPulseKey = scanPulseKey;
    if (scanPulseKey !== prevKey) {
      stateRef.current.pulseProgress = 0.0;
    }
  }, [decisionCount, openFlagCount, scanPulseKey]);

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
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 280;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0f2438, 0.032);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 12.2);

    // Layer 1: Luminous Mouse-Warping GLSL Shader Backdrop
    const shaderUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.72, 0.5) },
      uResolution: { value: new THREE.Vector2(width, height) },
      uAlert: { value: stateRef.current.openFlagCount > 0 ? 1.0 : 0.0 },
      uPulseProgress: { value: 0.0 },
    };

    const backdropGeo = new THREE.PlaneGeometry(36, 15, 1, 1);
    const backdropMat = new THREE.ShaderMaterial({
      uniforms: shaderUniforms,
      vertexShader: FIELD_VERTEX_SHADER,
      fragmentShader: FIELD_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
    backdropMesh.position.set(0, 0, -4.5);
    scene.add(backdropMesh);

    // Layer 2: Luminous 3D Decision Constellation
    const graphGroup = new THREE.Group();
    graphGroup.position.set(width < 768 ? 0.5 : 2.75, 0, 0);
    scene.add(graphGroup);

    const NODE_COUNT = 42;
    const basePositions: THREE.Vector3[] = [];
    const phases: number[] = [];

    for (let i = 0; i < NODE_COUNT; i++) {
      const t = i / (NODE_COUNT - 1);
      const angle = i * 2.399963229728653;
      const radius = 1.15 + Math.sqrt(t) * 4.85;
      const x = Math.cos(angle) * radius * 1.46;
      const y = Math.sin(angle) * radius * 0.56 + ((i % 3) - 1) * 0.34;
      const z = ((i % 7) - 3) * 0.72;
      basePositions.push(new THREE.Vector3(x, y, z));
      phases.push(i * 0.48);
    }

    const nodeGeo = new THREE.OctahedronGeometry(0.145, 0);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
    });
    const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
    instancedNodes.frustumCulled = false;

    const skyColor = new THREE.Color('#8AC3EB');
    const linenColor = new THREE.Color('#F2ECDD');
    const crimsonColor = new THREE.Color('#F06B6B');

    for (let i = 0; i < NODE_COUNT; i++) {
      _dummy.position.copy(basePositions[i]);
      const scale = i % 6 === 0 ? 1.55 : i % 3 === 0 ? 1.1 : 0.78;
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

    // Constellation connection lattice
    const edgePairs: Array<[THREE.Vector3, THREE.Vector3]> = [];
    const edgeCoords: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      for (let j = i + 1; j < NODE_COUNT; j++) {
        if (basePositions[i].distanceTo(basePositions[j]) < 2.65) {
          edgePairs.push([basePositions[i], basePositions[j]]);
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
      color: 0x8ac3eb,
      transparent: true,
      opacity: 0.46,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    graphGroup.add(edgeLines);

    // High-speed luminous signal packets traveling along lineage edges
    const PACKET_COUNT = Math.min(14, Math.max(1, edgePairs.length));
    const packetGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const packetMat = new THREE.MeshBasicMaterial({
      color: 0xf2ecdd,
      transparent: true,
      opacity: 0.95,
    });
    const packetMesh = new THREE.InstancedMesh(
      packetGeo,
      packetMat,
      PACKET_COUNT
    );
    packetMesh.frustumCulled = false;
    graphGroup.add(packetMesh);

    // Dual Counter-Rotating Precision Orbital Rings
    const ringGeo = new THREE.RingGeometry(4.2, 4.26, 84);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x8ac3eb,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.x = Math.PI * 0.34;
    outerRing.rotation.y = -Math.PI * 0.14;
    graphGroup.add(outerRing);

    const innerRingGeo = new THREE.RingGeometry(2.5, 2.55, 72);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf2ecdd,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.46;
    innerRing.rotation.y = Math.PI * 0.2;
    graphGroup.add(innerRing);

    // Responsive mouse parallax + pointer tracking
    let targetRotX = 0;
    let targetRotY = 0;
    let currentRotX = 0;
    let currentRotY = 0;
    let targetPtrX = 0.72;
    let targetPtrY = 0.5;
    let currentAlert = stateRef.current.openFlagCount > 0 ? 1 : 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const u = THREE.MathUtils.clamp(
        (e.clientX - rect.left) / rect.width,
        0,
        1
      );
      const v = THREE.MathUtils.clamp(
        1 - (e.clientY - rect.top) / rect.height,
        0,
        1
      );
      targetPtrX = u;
      targetPtrY = v;
      targetRotY = (u * 2 - 1) * 0.42;
      targetRotX = (0.5 - v) * 0.24;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      shaderUniforms.uResolution.value.set(w, h);
      graphGroup.position.x = w < 768 ? 0.5 : 2.75;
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
      const alertNodes = Math.min(openFlags * 4, 10);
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
      edgeMat.color.set(openFlags > 0 ? 0xf08c8c : 0x8ac3eb);
    };

    const _lerpPos = new THREE.Vector3();

    const renderFrame = (dt: number, elapsed: number) => {
      const targetAlert = stateRef.current.openFlagCount > 0 ? 1 : 0;
      currentAlert = THREE.MathUtils.damp(currentAlert, targetAlert, 3.2, dt);
      updateFlagAccentColors(stateRef.current.openFlagCount);

      if (stateRef.current.pulseProgress < 1.0) {
        stateRef.current.pulseProgress = Math.min(
          1.0,
          stateRef.current.pulseProgress + dt * 0.95
        );
      }

      shaderUniforms.uTime.value = elapsed;
      shaderUniforms.uAlert.value = currentAlert;
      shaderUniforms.uPulseProgress.value = stateRef.current.pulseProgress;
      shaderUniforms.uPointer.value.x = THREE.MathUtils.damp(
        shaderUniforms.uPointer.value.x,
        targetPtrX,
        5.5,
        dt
      );
      shaderUniforms.uPointer.value.y = THREE.MathUtils.damp(
        shaderUniforms.uPointer.value.y,
        targetPtrY,
        5.5,
        dt
      );

      currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 4.2, dt);
      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 4.2, dt);

      graphGroup.rotation.y = elapsed * 0.22 + currentRotY;
      graphGroup.rotation.x = Math.sin(elapsed * 0.34) * 0.1 + currentRotX;
      outerRing.rotation.z = elapsed * 0.22;
      innerRing.rotation.z = -elapsed * 0.32;

      for (let i = 0; i < NODE_COUNT; i++) {
        const bp = basePositions[i];
        const lift = Math.sin(elapsed * 1.65 + phases[i]) * 0.14;
        _dummy.position.set(bp.x, bp.y + lift, bp.z);
        const pulseScale = 1 + Math.sin(elapsed * 2.4 + phases[i]) * 0.14;
        const baseScale = i % 6 === 0 ? 1.55 : i % 3 === 0 ? 1.1 : 0.78;
        _dummy.scale.setScalar(baseScale * pulseScale);
        _dummy.rotation.set(elapsed * 0.6 + i, elapsed * 0.8 + i, 0);
        _dummy.updateMatrix();
        instancedNodes.setMatrixAt(i, _dummy.matrix);
      }
      instancedNodes.instanceMatrix.needsUpdate = true;

      if (edgePairs.length > 0) {
        for (let p = 0; p < PACKET_COUNT; p++) {
          const edgeIdx = (p * 3) % edgePairs.length;
          const [a, b] = edgePairs[edgeIdx];
          const t = (elapsed * (0.48 + (p % 4) * 0.12) + p * 0.19) % 1;
          _lerpPos.lerpVectors(a, b, t);
          _dummy.position.copy(_lerpPos);
          _dummy.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.55);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          packetMesh.setMatrixAt(p, _dummy.matrix);
        }
        packetMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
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
          frameId = window.setTimeout(cb, 65);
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
        renderFrame(0.016, 1.2);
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

      backdropGeo.dispose();
      backdropMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      packetGeo.dispose();
      packetMat.dispose();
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
      className="absolute inset-0 pointer-events-none"
    />
  );
};
