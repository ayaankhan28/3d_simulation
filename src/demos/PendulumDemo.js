import React, { useRef, useCallback, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { Renderer } from 'expo-three';

// RK4 integrator for θ'' = -(g/L)·sin(θ)
function rk4(theta, omega, g, L, dt) {
  const f = (th, om) => [om, -(g / L) * Math.sin(th)];
  const [k1t, k1o] = f(theta, omega);
  const [k2t, k2o] = f(theta + k1t * dt / 2, omega + k1o * dt / 2);
  const [k3t, k3o] = f(theta + k2t * dt / 2, omega + k2o * dt / 2);
  const [k4t, k4o] = f(theta + k3t * dt,      omega + k3o * dt);
  return [
    theta + (k1t + 2 * k2t + 2 * k3t + k4t) * dt / 6,
    omega + (k1o + 2 * k2o + 2 * k3o + k4o) * dt / 6,
  ];
}

export default function PendulumDemo({ scenario, isPlaying, onSimComplete }) {
  const isPlayingRef = useRef(false);
  const onSimCompleteRef = useRef(onSimComplete);
  const animRef = useRef(null);
  const stateRef = useRef({ theta: 0, omega: 0 });
  const maxThetaRef = useRef(0);
  const simTimeRef = useRef(0);
  const simDoneRef = useRef(false);
  // Mutable scene objects updated each frame
  const sceneObjRef = useRef(null);

  useEffect(() => { onSimCompleteRef.current = onSimComplete; }, [onSimComplete]);

  useEffect(() => {
    const startRad = (scenario.startAngle * Math.PI) / 180;
    stateRef.current = { theta: startRad, omega: 0 };
    maxThetaRef.current = Math.abs(startRad);
    isPlayingRef.current = isPlaying;
    if (isPlaying) {
      simTimeRef.current = 0;
      simDoneRef.current = false;
      stateRef.current = { theta: startRad, omega: 0 };
      maxThetaRef.current = Math.abs(startRad);
    }
  }, [isPlaying, scenario.startAngle]);

  const onContextCreate = useCallback(async (gl) => {
    const renderer = new Renderer({ gl });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1e);

    const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 100);
    camera.position.set(0, 1.0, 9);
    camera.lookAt(0, 0.5, 0);

    scene.add(new THREE.AmbientLight(0x3355aa, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(5, 10, 5);
    scene.add(dir);

    const { length: L, gravity: g, startAngle } = scenario;
    const PIVOT = new THREE.Vector3(0, 2.5, 0);
    const startRad = (startAngle * Math.PI) / 180;

    // ── Background ──
    const grid = new THREE.GridHelper(12, 12, 0x1f2937, 0x1f2937);
    grid.position.y = -1.5;
    scene.add(grid);

    // ── Pivot mount ──
    const mountGeo = new THREE.BoxGeometry(0.6, 0.15, 0.15);
    const mountMat = new THREE.MeshPhongMaterial({ color: 0x374151 });
    const mount = new THREE.Mesh(mountGeo, mountMat);
    mount.position.set(PIVOT.x, PIVOT.y + 0.08, PIVOT.z);
    scene.add(mount);

    // Pivot pin
    const pivot = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      new THREE.MeshPhongMaterial({ color: 0x9ca3af })
    );
    pivot.position.copy(PIVOT);
    scene.add(pivot);

    // ── Angle arc (full swing range) ──
    const arcPts = [];
    for (let a = -Math.PI / 2; a <= Math.PI / 2; a += 0.04) {
      arcPts.push(new THREE.Vector3(
        PIVOT.x + (L + 0.5) * Math.sin(a),
        PIVOT.y - (L + 0.5) * Math.cos(a),
        0
      ));
    }
    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(arcPts),
      new THREE.LineBasicMaterial({ color: 0x1f2937 })
    ));

    // Angle tick marks at 30°, 60°, 90° on both sides
    [30, 60, 90].forEach(deg => {
      [-1, 1].forEach(side => {
        const rad = side * (deg * Math.PI / 180);
        const inner = L + 0.35;
        const outer = L + 0.65;
        const pts = [
          new THREE.Vector3(PIVOT.x + inner * Math.sin(rad), PIVOT.y - inner * Math.cos(rad), 0),
          new THREE.Vector3(PIVOT.x + outer * Math.sin(rad), PIVOT.y - outer * Math.cos(rad), 0),
        ];
        scene.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: 0x374151 })
        ));
      });
    });

    // Vertical dashed reference
    const vPts = [
      new THREE.Vector3(PIVOT.x, PIVOT.y, 0.05),
      new THREE.Vector3(PIVOT.x, PIVOT.y - L - 0.4, 0.05),
    ];
    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(vPts),
      new THREE.LineBasicMaterial({ color: 0x374151 })
    ));

    // ── Thread line (dynamic) ──
    const threadGeo = new THREE.BufferGeometry().setFromPoints([PIVOT, PIVOT]);
    const threadLine = new THREE.Line(threadGeo, new THREE.LineBasicMaterial({ color: 0xd1d5db }));
    scene.add(threadLine);

    const updateThread = (th) => {
      const ballPt = new THREE.Vector3(
        PIVOT.x + L * Math.sin(th),
        PIVOT.y - L * Math.cos(th),
        0
      );
      threadLine.geometry.setFromPoints([PIVOT, ballPt]);
    };

    // ── Ball ──
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 20, 20),
      new THREE.MeshPhongMaterial({ color: 0x3b82f6, shininess: 120 })
    );
    scene.add(ball);
    const setBallPos = (th) => {
      ball.position.set(PIVOT.x + L * Math.sin(th), PIVOT.y - L * Math.cos(th), 0);
    };

    // ── Max-angle indicator (shown after sim) ──
    const maxIndGeo = new THREE.BufferGeometry().setFromPoints([PIVOT, PIVOT]);
    const maxIndLine = new THREE.Line(maxIndGeo, new THREE.LineBasicMaterial({ color: 0x2ed573 }));
    scene.add(maxIndLine);

    // ── Release position marker (dashed horizontal) ──
    const releasePt = new THREE.Vector3(PIVOT.x + L * Math.sin(startRad), PIVOT.y - L * Math.cos(startRad), 0);
    const dottedGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(PIVOT.x, releasePt.y, 0.08),
      new THREE.Vector3(releasePt.x + 0.3, releasePt.y, 0.08),
    ]);
    scene.add(new THREE.Line(dottedGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24 })));

    sceneObjRef.current = { setBallPos, updateThread, maxIndGeo, maxIndLine };

    // Initial position
    setBallPos(startRad);
    updateThread(startRad);

    const STEP = 1 / 300;
    let lastTime = Date.now();

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const now = Date.now();
      const wallDt = Math.min((now - lastTime) / 1000, 0.03);
      lastTime = now;

      if (isPlayingRef.current && !simDoneRef.current) {
        // Sub-step for accuracy
        const steps = Math.max(1, Math.ceil(wallDt / STEP));
        const actualStep = wallDt / steps;
        for (let i = 0; i < steps; i++) {
          const [nt, no] = rk4(stateRef.current.theta, stateRef.current.omega, g, L, actualStep);
          stateRef.current = { theta: nt, omega: no };
          maxThetaRef.current = Math.max(maxThetaRef.current, Math.abs(nt));
        }
        simTimeRef.current += wallDt;

        setBallPos(stateRef.current.theta);
        updateThread(stateRef.current.theta);

        // Call complete after first full swing (≈ half period past bottom, enough to reach max)
        // Detect when pendulum has passed bottom and started coming back
        if (simTimeRef.current > 1.5 && !simDoneRef.current) {
          // Check if we've crossed to the other side and reached near-max
          if (stateRef.current.theta < 0 && Math.abs(stateRef.current.omega) < 0.5) {
            simDoneRef.current = true;
            const maxDeg = Math.round(maxThetaRef.current * 180 / Math.PI);

            // Draw max angle indicator on the OTHER side
            const maxAngle = -maxThetaRef.current;
            const maxPos = new THREE.Vector3(
              PIVOT.x + (L + 0.5) * Math.sin(maxAngle),
              PIVOT.y - (L + 0.5) * Math.cos(maxAngle),
              0.05
            );
            maxIndGeo.setFromPoints([PIVOT, maxPos]);

            onSimCompleteRef.current?.(maxDeg);
          }
        }

        // Fallback: force complete after 5s
        if (simTimeRef.current > 5 && !simDoneRef.current) {
          simDoneRef.current = true;
          const maxDeg = Math.round(maxThetaRef.current * 180 / Math.PI);
          onSimCompleteRef.current?.(maxDeg);
        }
      }

      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    animate();
  }, [scenario.id]); // eslint-disable-line

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current); }, []);

  return <GLView key={scenario.id} style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />;
}
