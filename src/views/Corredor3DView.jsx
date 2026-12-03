import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { CORRIDOR_EXHIBITS } from '../data/corridorExhibits';
import ExhibitSpotlightOverlay from '../components/ExhibitSpotlightOverlay';

const TUNNEL_SEGMENTS = 185;
const HALF_W = 4.9;
const HALF_H = 3.1;
const GRID_W = 8;
const GRID_H = 5;

function getStableFrame(curve, t) {
  const clampedT = Math.max(0.0001, Math.min(0.9999, t));
  const pos = curve.getPointAt(clampedT);
  const tangent = curve.getTangentAt(clampedT).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
  const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
  return { pos, tangent, right, up };
}

function buildWindingWireframeGeometry(curve) {
  const positions = [];
  const rings = [];

  for (let i = 0; i <= TUNNEL_SEGMENTS; i++) {
    const t = i / TUNNEL_SEGMENTS;
    const { pos, right, up } = getStableFrame(curve, t);
    const ringPts = [];

    // Bottom (left -> right)
    for (let s = 0; s < GRID_W; s++) {
      const u = -1 + (2 * s) / GRID_W;
      ringPts.push(pos.clone().addScaledVector(right, u * HALF_W).addScaledVector(up, -HALF_H));
    }
    // Right (bottom -> top)
    for (let s = 0; s < GRID_H; s++) {
      const v = -1 + (2 * s) / GRID_H;
      ringPts.push(pos.clone().addScaledVector(right, HALF_W).addScaledVector(up, v * HALF_H));
    }
    // Top (right -> left)
    for (let s = 0; s < GRID_W; s++) {
      const u = 1 - (2 * s) / GRID_W;
      ringPts.push(pos.clone().addScaledVector(right, u * HALF_W).addScaledVector(up, HALF_H));
    }
    // Left (top -> bottom)
    for (let s = 0; s < GRID_H; s++) {
      const v = 1 - (2 * s) / GRID_H;
      ringPts.push(pos.clone().addScaledVector(right, -HALF_W).addScaledVector(up, v * HALF_H));
    }

    rings.push(ringPts);
  }

  const ptsPerRing = rings[0].length;
  for (let i = 0; i <= TUNNEL_SEGMENTS; i++) {
    const ring = rings[i];
    // Ring perimeter segments
    for (let j = 0; j < ptsPerRing; j++) {
      const a = ring[j];
      const b = ring[(j + 1) % ptsPerRing];
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    // Longitudinal segments connecting to next ring
    if (i < TUNNEL_SEGMENTS) {
      const nextRing = rings[i + 1];
      for (let j = 0; j < ptsPerRing; j++) {
        const a = ring[j];
        const b = nextRing[j];
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return { geometry, totalVertices: positions.length / 3 };
}

export default function Corredor3DView({ setView, embedded = false }) {
  const wrapperRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraRef = useRef(null);
  const exhibitMeshesRef = useRef([]);
  const curveRef = useRef(null);
  const exitBridgeRef = useRef(null);

  const navRef = useRef({
    targetT: 0.02,
    currentT: 0.02,
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
    isDragging: false,
    pointerStartX: 0,
    pointerStartY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    touchStartX: 0,
    touchStartY: 0,
    touchMoved: false,
    keys: new Set(),
    selectedIndex: -1
  });

  const [nearestIndex, setNearestIndex] = useState(0);
  const [selectedExhibit, setSelectedExhibit] = useState(null);
  const [isClosing, setIsClosing] = useState(false);
  const [peelOrigin, setPeelOrigin] = useState(null);
  const closeTimerRef = useRef(null);

  const openExhibit = useCallback((idx) => {
    const item = CORRIDOR_EXHIBITS[idx];
    if (!item) return;

    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    // Calcular posición proyectada en pantalla de la foto en la pared 3D para la transición espacial
    const mesh = exhibitMeshesRef.current[idx];
    const cam = cameraRef.current;
    const stage = stageRef.current;
    if (mesh && cam && stage) {
      const rect = stage.getBoundingClientRect();
      const center = mesh.position.clone().project(cam);
      const x = (center.x * 0.5 + 0.5) * rect.width;
      const y = (-center.y * 0.5 + 0.5) * rect.height;
      setPeelOrigin({ x, y });
    } else {
      setPeelOrigin(null);
    }

    navRef.current.selectedIndex = idx;
    // Retroceso sutil del entorno 3D al enfocar la obra (un poco más atrás en piso/techo para mejor encuadre)
    const backOffset = item.surface === 'ceiling' || item.surface === 'floor' ? 0.030 : 0.024;
    navRef.current.targetT = Math.max(0.005, item.t - backOffset);
    navRef.current.targetYaw = item.surface === 'left' ? 0.18 : item.surface === 'right' ? -0.18 : 0;
    navRef.current.targetPitch = item.surface === 'ceiling' ? 0.24 : item.surface === 'floor' ? -0.24 : 0;
    setNearestIndex(idx);
    setIsClosing(false);
    setSelectedExhibit(item);
  }, []);

  const closeExhibit = useCallback(() => {
    if (!selectedExhibit || isClosing) return;

    // Recalcular posición exacta en pantalla del hueco en la pared 3D para un retorno fluido
    const idx = navRef.current.selectedIndex;
    const mesh = idx >= 0 ? exhibitMeshesRef.current[idx] : null;
    const cam = cameraRef.current;
    const stage = stageRef.current;
    if (mesh && cam && stage) {
      const rect = stage.getBoundingClientRect();
      const center = mesh.position.clone().project(cam);
      setPeelOrigin({
        x: (center.x * 0.5 + 0.5) * rect.width,
        y: (-center.y * 0.5 + 0.5) * rect.height
      });
    }

    setIsClosing(true);
    closeTimerRef.current = setTimeout(() => {
      navRef.current.selectedIndex = -1;
      setSelectedExhibit(null);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 560);
  }, [selectedExhibit, isClosing]);

  const jumpToExhibit = useCallback((idx) => {
    const item = CORRIDOR_EXHIBITS[idx];
    if (!item) return;
    closeExhibit();
    const target = Math.max(0.005, item.t - 0.022);
    if (embedded && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const wrapperTop = window.scrollY + rect.top;
      const scrollable = Math.max(1, wrapperRef.current.offsetHeight - window.innerHeight);
      const ratio = (target - 0.01) / (0.985 - 0.01);
      window.scrollTo({
        top: wrapperTop + Math.max(0, Math.min(1, ratio)) * scrollable,
        behavior: 'smooth'
      });
    } else {
      navRef.current.targetT = target;
    }
    navRef.current.targetYaw = 0;
    navRef.current.targetPitch = 0;
    setNearestIndex(idx);
  }, [closeExhibit, embedded]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') closeExhibit();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [closeExhibit]);

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // 1. Escena en azul abismal #01081f
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#01081f');
    scene.fog = new THREE.FogExp2('#01081f', 0.024);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 120);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    const maxDpr = width < 768 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 2. Trayectoria serpenteante más compacta para acercar las obras (~2 cuadros menos)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(3.2, 0.35, -26),
      new THREE.Vector3(-4.2, -0.3, -54),
      new THREE.Vector3(3.8, 0.4, -84),
      new THREE.Vector3(-4.0, -0.25, -114),
      new THREE.Vector3(3.4, 0.35, -144),
      new THREE.Vector3(-3.6, -0.2, -174),
      new THREE.Vector3(2.4, 0.25, -202),
      new THREE.Vector3(-1.2, 0, -228)
    ]);
    curveRef.current = curve;

    // 3. Retícula 3D envolvente exclusivamente en azul eléctrico brillante
    const { geometry: wireGeo, totalVertices } = buildWindingWireframeGeometry(curve);
    wireGeo.setDrawRange(0, 0);
    const wireMat = new THREE.LineBasicMaterial({
      color: '#1a75ff',
      transparent: true,
      opacity: 0.85
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    scene.add(wireMesh);

    // 4. Fotografías sin marco curvadas sobre muros, techo y piso con lazy loading y liberación GPU
    const textureLoader = new THREE.TextureLoader();
    const loadedTextures = new Map();
    const planeGeo = new THREE.PlaneGeometry(4.95, 3.25, 16, 1);
    const posAttr = planeGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const norm = px / 2.475;
      posAttr.setZ(i, -0.18 * (norm * norm));
    }
    planeGeo.computeVertexNormals();

    // Geometría más amplia para obras en techo y piso (pegadas al plano, sin invadir el pasillo)
    const planeGeoFloorCeil = new THREE.PlaneGeometry(5.1, 3.35, 16, 1);
    const fcAttr = planeGeoFloorCeil.attributes.position;
    for (let i = 0; i < fcAttr.count; i++) {
      const px = fcAttr.getX(i);
      const norm = px / 2.55;
      fcAttr.setZ(i, -0.14 * (norm * norm));
    }
    planeGeoFloorCeil.computeVertexNormals();

    // Desplazamiento lateral variado (izquierda, centro, derecha) para piso y techo
    const lateralOffsets = [-1.55, 1.55, 0, -1.35, 1.45, 0, 1.55, -1.45, 0, -1.55, 1.35];

    const exhibitEntries = CORRIDOR_EXHIBITS.map((exhibit, idx) => {
      const { pos, right, up, tangent } = getStableFrame(curve, exhibit.t);
      const basePos = pos.clone();
      const lookTarget = pos.clone();

      const isFloorOrCeil = exhibit.surface === 'ceiling' || exhibit.surface === 'floor';
      const lateralShift = lateralOffsets[idx % lateralOffsets.length];

      if (exhibit.surface === 'left') {
        basePos.addScaledVector(right, -(HALF_W - 0.16));
        lookTarget.copy(basePos).add(right);
      } else if (exhibit.surface === 'right') {
        basePos.addScaledVector(right, HALF_W - 0.16);
        lookTarget.copy(basePos).sub(right);
      } else if (exhibit.surface === 'ceiling') {
        basePos.addScaledVector(up, HALF_H - 0.16).addScaledVector(right, lateralShift);
        lookTarget.copy(basePos).sub(up);
      } else {
        basePos.addScaledVector(up, -(HALF_H - 0.16)).addScaledVector(right, lateralShift);
        lookTarget.copy(basePos).add(up);
      }

      const mat = new THREE.MeshBasicMaterial({
        color: '#0b246b',
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(isFloorOrCeil ? planeGeoFloorCeil : planeGeo, mat);
      mesh.position.copy(basePos);
      if (exhibit.surface === 'ceiling') {
        mesh.up.copy(tangent).negate();
      } else if (exhibit.surface === 'floor') {
        mesh.up.copy(tangent);
      } else {
        mesh.up.copy(up);
      }
      mesh.lookAt(lookTarget);

      const baseQuat = mesh.quaternion.clone();
      mesh.userData = {
        exhibitIndex: idx,
        t: exhibit.t,
        basePos,
        baseQuat,
        tangent: tangent.clone(),
        loaded: false
      };

      scene.add(mesh);
      return mesh;
    });
    exhibitMeshesRef.current = exhibitEntries;

    const ensureLazyTextures = (currentT) => {
      const selectedIdx = navRef.current.selectedIndex;
      exhibitEntries.forEach((mesh, idx) => {
        const dist = Math.abs(mesh.userData.t - currentT);
        if (!mesh.userData.loaded && dist < 0.13) {
          mesh.userData.loaded = true;
          const imgPath = encodeURI(CORRIDOR_EXHIBITS[idx].image);
          textureLoader.load(imgPath, (tex) => {
            if (!mesh.userData.loaded) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            loadedTextures.set(idx, tex);
            mesh.material.map = tex;
            mesh.material.color.set('#ffffff');
            mesh.material.needsUpdate = true;
          });
        } else if (mesh.userData.loaded && dist > 0.24 && idx !== selectedIdx) {
          mesh.userData.loaded = false;
          const oldTex = loadedTextures.get(idx);
          if (oldTex) {
            oldTex.dispose();
            loadedTextures.delete(idx);
          }
          mesh.material.map = null;
          mesh.material.color.set('#0b246b');
          mesh.material.needsUpdate = true;
        }
      });
    };
    ensureLazyTextures(navRef.current.currentT);

    // 5. Eventos de interacción (Desktop + Mobile Swipe)
    const raycaster = new THREE.Raycaster();

    const pickExhibitAt = (clientX, clientY) => {
      if (navRef.current.selectedIndex !== -1) return false;
      const rect = canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(exhibitEntries);
      if (hits.length > 0) {
        openExhibit(hits[0].object.userData.exhibitIndex);
        return true;
      }
      return false;
    };

    const onWheel = (e) => {
      if (embedded) return;
      e.preventDefault();
      if (navRef.current.selectedIndex !== -1) return;
      navRef.current.targetT = Math.max(0.005, Math.min(0.985, navRef.current.targetT + e.deltaY * 0.00013));
    };

    const onWindowScroll = () => {
      if (!embedded || !wrapperRef.current || navRef.current.selectedIndex !== -1) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      const scrollable = Math.max(1, wrapperRef.current.offsetHeight - window.innerHeight);
      const rawProgress = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, rawProgress));
      navRef.current.targetT = 0.01 + clamped * (0.985 - 0.01);
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') return;
      navRef.current.isDragging = true;
      navRef.current.moved = false;
      navRef.current.pointerStartX = e.clientX;
      navRef.current.pointerStartY = e.clientY;
      navRef.current.lastX = e.clientX;
      navRef.current.lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch' || !navRef.current.isDragging) return;
      const dx = e.clientX - navRef.current.lastX;
      const dy = e.clientY - navRef.current.lastY;
      const totalDist = Math.hypot(e.clientX - navRef.current.pointerStartX, e.clientY - navRef.current.pointerStartY);
      if (totalDist > 12) navRef.current.moved = true;
      navRef.current.lastX = e.clientX;
      navRef.current.lastY = e.clientY;
      navRef.current.targetYaw = Math.max(-0.75, Math.min(0.75, navRef.current.targetYaw - dx * 0.003));
      navRef.current.targetPitch = Math.max(-0.45, Math.min(0.45, navRef.current.targetPitch - dy * 0.003));
    };

    const onPointerUp = (e) => {
      if (e.pointerType === 'touch') return;
      if (navRef.current.isDragging && !navRef.current.moved) {
        pickExhibitAt(e.clientX, e.clientY);
      }
      navRef.current.isDragging = false;
    };

    // Gestos táctiles dedicados: Swipe up avanza, Swipe down retrocede, Horizontal rota cámara
    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      navRef.current.touchStartX = t.clientX;
      navRef.current.touchStartY = t.clientY;
      navRef.current.lastX = t.clientX;
      navRef.current.lastY = t.clientY;
      navRef.current.touchMoved = false;
    };

    const onTouchMove = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - navRef.current.lastX;
      const dy = t.clientY - navRef.current.lastY;
      navRef.current.lastX = t.clientX;
      navRef.current.lastY = t.clientY;

      const totalDist = Math.hypot(t.clientX - navRef.current.touchStartX, t.clientY - navRef.current.touchStartY);
      if (totalDist > 14) {
        navRef.current.touchMoved = true;
      }

      if (Math.abs(dy) >= Math.abs(dx)) {
        // En modo embebido dejamos fluir el scroll vertical nativo del documento
        if (!embedded) {
          e.preventDefault();
          if (navRef.current.selectedIndex === -1) {
            navRef.current.targetT = Math.max(0.005, Math.min(0.985, navRef.current.targetT - dy * 0.00038));
          }
        }
      } else {
        if (!embedded) e.preventDefault();
        navRef.current.targetYaw = Math.max(-0.75, Math.min(0.75, navRef.current.targetYaw - dx * 0.004));
      }
    };

    const onTouchEnd = (e) => {
      if (!navRef.current.touchMoved && e.changedTouches.length === 1) {
        const t = e.changedTouches[0];
        if (pickExhibitAt(t.clientX, t.clientY)) {
          // Evita que el navegador dispare un click fantasma sobre el overlay recién montado
          if (e.cancelable) e.preventDefault();
        }
      }
    };

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(e.key)) {
        navRef.current.keys.add(e.key.toLowerCase());
      }
    };

    const onKeyUp = (e) => {
      navRef.current.keys.delete(e.key.toLowerCase());
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    if (!embedded) {
      container.addEventListener('wheel', onWheel, { passive: false });
    } else {
      window.addEventListener('scroll', onWindowScroll, { passive: true });
      onWindowScroll();
    }
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: embedded });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    // 6. Loop principal + animación de construcción inicial (con pausa fuera del viewport en modo embebido)
    let animId = null;
    let isSectionVisible = !embedded;
    let buildStartTime = embedded ? null : performance.now();
    const BUILD_DURATION = 2000;
    let lastNearest = 0;

    const camLookMatrix = new THREE.Matrix4();
    const baseCamQuat = new THREE.Quaternion();
    const offsetEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    const offsetQuat = new THREE.Quaternion();

    const animate = (now) => {
      if (!isSectionVisible) {
        animId = null;
        return;
      }
      animId = requestAnimationFrame(animate);
      if (buildStartTime === null) buildStartTime = now;
      const elapsed = now - buildStartTime;
      const s = navRef.current;

      // Animación de construcción inicial (trazado progresivo + parpadeo eléctrico)
      if (elapsed < BUILD_DURATION) {
        const progress = Math.min(1, elapsed / BUILD_DURATION);
        const eased = 1 - Math.pow(1 - progress, 2.2);
        wireGeo.setDrawRange(0, Math.floor(totalVertices * eased));
        const flicker = Math.sin(elapsed * 0.045) * 0.22;
        wireMat.opacity = Math.max(0.28, Math.min(0.95, 0.72 + flicker));
      } else {
        wireGeo.setDrawRange(0, totalVertices);
        wireMat.opacity += (0.85 - wireMat.opacity) * 0.08;
      }

      // Teclado W/S o flechas (solo en modo standalone)
      if (!embedded && s.selectedIndex === -1) {
        if (s.keys.has('arrowup') || s.keys.has('w')) {
          s.targetT = Math.min(0.985, s.targetT + 0.0015);
        }
        if (s.keys.has('arrowdown') || s.keys.has('s')) {
          s.targetT = Math.max(0.005, s.targetT - 0.0015);
        }
      }

      s.currentT += (s.targetT - s.currentT) * 0.09;
      s.currentYaw += (s.targetYaw - s.currentYaw) * 0.08;
      s.currentPitch += (s.targetPitch - s.currentPitch) * 0.08;

      const { pos: camPos, tangent, up } = getStableFrame(curve, s.currentT);
      camera.position.copy(camPos);

      camLookMatrix.lookAt(camPos, camPos.clone().add(tangent), up);
      baseCamQuat.setFromRotationMatrix(camLookMatrix);
      offsetEuler.set(s.currentPitch, s.currentYaw, 0, 'YXZ');
      offsetQuat.setFromEuler(offsetEuler);
      camera.quaternion.copy(baseCamQuat).multiply(offsetQuat);

      ensureLazyTextures(s.currentT);

      // Efecto parallax de salida hacia "Creemos algo juntos" al final del corredor (t >= 0.84)
      if (embedded && exitBridgeRef.current) {
        const exitP = Math.max(0, Math.min(1, (s.currentT - 0.84) / 0.145));
        const easedExit = 1 - Math.pow(1 - exitP, 2.2);
        exitBridgeRef.current.style.opacity = String(easedExit.toFixed(3));
        const ty = (1 - easedExit) * 72;
        const sc = 0.82 + easedExit * 0.2;
        exitBridgeRef.current.style.transform = `translate3d(0px, ${ty.toFixed(1)}px, 0px) scale(${sc.toFixed(3)})`;
      }

      // Despegue fluido de la obra seleccionada
      exhibitEntries.forEach((mesh, idx) => {
        if (idx === s.selectedIndex) {
          mesh.visible = false;
        } else {
          mesh.visible = true;
          mesh.position.lerp(mesh.userData.basePos, 0.1);
          mesh.quaternion.slerp(mesh.userData.baseQuat, 0.1);
        }
      });

      // Índice de obra más cercana
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < CORRIDOR_EXHIBITS.length; i++) {
        const d = Math.abs(CORRIDOR_EXHIBITS[i].t - s.currentT);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx !== lastNearest) {
        lastNearest = bestIdx;
        setNearestIndex(bestIdx);
      }

      renderer.render(scene, camera);
    };

    let visObserver = null;
    if (embedded && wrapperRef.current) {
      visObserver = new IntersectionObserver(
        ([entry]) => {
          isSectionVisible = entry.isIntersecting;
          if (isSectionVisible && !animId) {
            animId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.01 }
      );
      visObserver.observe(wrapperRef.current);
    } else {
      animId = requestAnimationFrame(animate);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
      if (visObserver) visObserver.disconnect();
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onWindowScroll);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      wireGeo.dispose();
      wireMat.dispose();
      planeGeo.dispose();
      planeGeoFloorCeil.dispose();
      exhibitEntries.forEach((m) => m.material.dispose());
      loadedTextures.forEach((t) => t.dispose());
      loadedTextures.clear();
      renderer.dispose();
    };
  }, [openExhibit, embedded]);

  const activeExhibit = CORRIDOR_EXHIBITS[nearestIndex] || CORRIDOR_EXHIBITS[0];
  const indexLabel = `${String(nearestIndex + 1).padStart(2, '0')} / ${String(CORRIDOR_EXHIBITS.length).padStart(2, '0')}`;

  const hudPosition = embedded ? 'absolute' : 'fixed';

  return (
    <section
      ref={wrapperRef}
      className={
        embedded
          ? 'relative w-full h-[460vh] bg-[#01081f] select-none'
          : 'relative w-full h-screen min-h-[600px] bg-[#01081f] overflow-hidden select-none'
      }
    >
      <div
        ref={stageRef}
        className={
          embedded
            ? 'sticky top-0 w-full h-screen min-h-[600px] overflow-hidden'
            : 'relative w-full h-full'
        }
      >
        <canvas
          ref={canvasRef}
          className={`block w-full h-full cursor-grab active:cursor-grabbing ${embedded ? 'touch-pan-y' : 'touch-none'}`}
        />

        {/* Indicador minimalista lateral en líneas horizontales naranjas */}
        <nav
          aria-label="Progreso del corredor"
          className={`${hudPosition} right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-[3px] max-h-[72vh]`}
        >
          {CORRIDOR_EXHIBITS.map((ex, idx) => {
            const isActive = idx === nearestIndex;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => jumpToExhibit(idx)}
                title={`${String(ex.order).padStart(2, '0')} · ${ex.title}`}
                aria-label={`Ir a ${ex.title}`}
                className="group py-[2px] pl-3 flex items-center justify-end cursor-pointer"
              >
                <span
                  className={`block h-[1.5px] rounded-full bg-verse-orange transition-all duration-300 ${
                    isActive
                      ? 'w-7 opacity-100 shadow-[0_0_8px_rgba(237,98,46,0.9)]'
                      : 'w-2.5 opacity-35 group-hover:w-5 group-hover:opacity-80'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Título discreto inferior izquierdo estilo galería */}
        <div className={`pointer-events-none ${hudPosition} bottom-5 left-5 sm:bottom-8 sm:left-8 z-20 max-w-md`}>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-verse-orange mb-1">
            {indexLabel}
          </p>
          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white tracking-tight leading-none mb-2">
            {activeExhibit.title}
          </h2>
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-blue-200/60">
            Scroll o desliza para recorrer · Toca una obra para ampliar
          </p>
        </div>

        {/* Transición Parallax de salida hacia la Sección 3 ("Creemos algo juntos") */}
        {embedded && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center pb-20 sm:pb-24 bg-gradient-to-t from-verse-bg/90 via-transparent to-transparent">
            <div
              ref={exitBridgeRef}
              style={{ opacity: 0, transform: 'translate3d(0px, 72px, 0px) scale(0.82)' }}
              className="text-center px-6 will-change-transform"
            >
              <span className="block text-[10px] sm:text-xs font-mono uppercase tracking-[0.3em] text-verse-orange mb-2">
                Siguiente Capítulo
              </span>
              <p className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
                Creemos <span className="font-tan font-normal text-verse-cyan">algo</span> juntos
              </p>
            </div>
          </div>
        )}

        {/* Spotlight Overlay: Despliegue espacial + Blur-Fade tipográfico */}
        <ExhibitSpotlightOverlay
          exhibit={selectedExhibit}
          indexLabel={indexLabel}
          peelOrigin={peelOrigin}
          isClosing={isClosing}
          onRequestClose={closeExhibit}
          onNavigate={setView}
        />
      </div>
    </section>
  );
}
