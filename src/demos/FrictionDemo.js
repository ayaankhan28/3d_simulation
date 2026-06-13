import React, { useRef, useCallback, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { Renderer } from 'expo-three';
import { frictionSlides } from '../utils/demoConfigs';

const G = 9.82;

export default function FrictionDemo({ scenario, isPlaying, onSimComplete }) {
  const isPlayingRef     = useRef(false);
  const onSimCompleteRef = useRef(onSimComplete);
  const animRef          = useRef(null);
  const stateRef         = useRef({ velocity: 0, distance: 0 });
  const simDoneRef       = useRef(false);
  const simTimeRef       = useRef(0);
  const boxMeshRef       = useRef(null);
  const boxEdgeRef       = useRef(null);
  const startPosRef      = useRef({ x: 0, y: 0 });
  const slideDirRef      = useRef({ x: 0, y: 0 }); // unit vector DOWN the slope

  useEffect(() => { onSimCompleteRef.current = onSimComplete; }, [onSimComplete]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    if (isPlaying) {
      stateRef.current = { velocity: 0, distance: 0 };
      simDoneRef.current = false;
      simTimeRef.current = 0;
    }
  }, [isPlaying]);

  const onContextCreate = useCallback(async (gl) => {
    const renderer = new Renderer({ gl });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1e);

    const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    const camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 100);
    camera.position.set(0, 1.5, 9);
    camera.lookAt(0, -0.5, 0);

    scene.add(new THREE.AmbientLight(0x3355aa, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(6, 10, 6);
    scene.add(dir);

    const { angle, friction } = scenario;
    const slides   = frictionSlides(scenario);
    const angleRad = angle * Math.PI / 180;

    // direction vectors
    const slopeX =  Math.cos(angleRad);   // unit vec UP the slope
    const slopeY =  Math.sin(angleRad);
    const normX  = -Math.sin(angleRad);   // unit vec AWAY from ramp surface
    const normY  =  Math.cos(angleRad);

    // DOWN-slope unit vector (for sliding)
    slideDirRef.current = { x: -slopeX, y: -slopeY };

    // ── Ground ──
    const groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 8),
      new THREE.MeshPhongMaterial({ color: 0x0d1117 })
    );
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -2.5;
    scene.add(groundMesh);
    const grid = new THREE.GridHelper(14, 14, 0x1f2937, 0x1f2937);
    grid.position.y = -2.49;
    scene.add(grid);

    // ── Ramp ──
    const RAMP_W = 7, RAMP_T = 0.25, RAMP_D = 3;
    const rampGeo = new THREE.BoxGeometry(RAMP_W, RAMP_T, RAMP_D);
    const rampMesh = new THREE.Mesh(
      rampGeo,
      new THREE.MeshPhongMaterial({ color: 0x1e3a5f, shininess: 20 })
    );
    rampMesh.position.set(0, -0.5, 0);
    rampMesh.rotation.z = angleRad;
    scene.add(rampMesh);
    const rampEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(rampGeo),
      new THREE.LineBasicMaterial({ color: 0x3b82f6 })
    );
    rampEdge.position.copy(rampMesh.position);
    rampEdge.rotation.copy(rampMesh.rotation);
    scene.add(rampEdge);

    // Angle arc at bottom of ramp
    const arcPts = [];
    for (let a = 0; a <= angleRad; a += 0.02) {
      arcPts.push(new THREE.Vector3(1.1 * Math.cos(a), -2.5 + 1.1 * Math.sin(a), 0.15));
    }
    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(arcPts),
      new THREE.LineBasicMaterial({ color: 0xfbbf24 })
    ));
    // Angle label baseline
    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -2.5, 0.15),
        new THREE.Vector3(1.3, -2.5, 0.15),
      ]),
      new THREE.LineBasicMaterial({ color: 0x4b5563 })
    ));

    // ── Box ──
    const BOX = 0.55;
    const boxGeo  = new THREE.BoxGeometry(BOX, BOX, BOX);
    const boxMesh = new THREE.Mesh(
      boxGeo,
      new THREE.MeshPhongMaterial({ color: 0xf97316, shininess: 90 })
    );
    boxMesh.castShadow = true;
    scene.add(boxMesh);
    boxMeshRef.current = boxMesh;

    const boxEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeo),
      new THREE.LineBasicMaterial({ color: 0xfed7aa })
    );
    scene.add(boxEdge);
    boxEdgeRef.current = boxEdge;

    // Position box on the ramp surface (up the slope from centre)
    const HALF_THICK = RAMP_T / 2;
    const normDist   = HALF_THICK + BOX / 2 + 0.01;
    const slopeDist  = 1.2;
    const bx = 0   + normX * normDist + slopeX * slopeDist;
    const by = -0.5 + normY * normDist + slopeY * slopeDist;

    startPosRef.current = { x: bx, y: by };
    boxMesh.position.set(bx, by, 0);
    boxMesh.rotation.z = angleRad;
    boxEdge.position.copy(boxMesh.position);
    boxEdge.rotation.copy(boxMesh.rotation);

    // ── Force arrows (visual only) ──
    // gravity arrow
    const arrowMat = new THREE.LineBasicMaterial({ color: 0xef4444 });
    const gravArr = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(bx, by, 0.2),
        new THREE.Vector3(bx, by - 0.8, 0.2),
      ]),
      arrowMat
    );
    scene.add(gravArr);

    // friction arrow (opposes potential motion = up the slope)
    const fricColor = slides ? 0x22c55e : 0x22c55e;
    const fricArr = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(bx, by, 0.2),
        new THREE.Vector3(bx + slopeX * (slides ? 0.4 : 0.7), by + slopeY * (slides ? 0.4 : 0.7), 0.2),
      ]),
      new THREE.LineBasicMaterial({ color: fricColor })
    );
    scene.add(fricArr);

    // ── Analytical physics ──
    // Net acceleration along slope (positive = DOWN the slope)
    const a_net = slides
      ? G * (Math.sin(angleRad) - friction * Math.cos(angleRad))
      : 0;

    let lastTime = Date.now();

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const now = Date.now();
      const dt  = Math.min((now - lastTime) / 1000, 0.04);
      lastTime  = now;

      if (isPlayingRef.current && !simDoneRef.current) {
        simTimeRef.current += dt;
        const s = stateRef.current;

        if (slides) {
          s.velocity  += a_net * dt;
          s.distance  += s.velocity * dt;

          const newX = startPosRef.current.x + slideDirRef.current.x * s.distance;
          const newY = startPosRef.current.y + slideDirRef.current.y * s.distance;

          boxMeshRef.current.position.set(newX, newY, 0);
          boxEdgeRef.current.position.copy(boxMeshRef.current.position);

          // Done when box travels > 4 units OR 3s elapsed
          if (s.distance > 4 || simTimeRef.current > 3) {
            simDoneRef.current = true;
            onSimCompleteRef.current?.();
          }
        } else {
          // Stays: tiny oscillation to show it's "held"
          const jitter = Math.sin(simTimeRef.current * 15) * 0.003;
          boxMeshRef.current.position.set(
            startPosRef.current.x + normX * jitter,
            startPosRef.current.y + normY * jitter,
            0
          );
          boxEdgeRef.current.position.copy(boxMeshRef.current.position);

          if (simTimeRef.current > 2) {
            simDoneRef.current = true;
            onSimCompleteRef.current?.();
          }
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
