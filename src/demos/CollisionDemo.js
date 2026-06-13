import React, { useRef, useCallback, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { Renderer } from 'expo-three';
import { collisionMeetX } from '../utils/demoConfigs';

const RADIUS = 0.35;
const SCALE  = 0.85; // world units per metre

export default function CollisionDemo({ scenario, isPlaying, onSimComplete }) {
  const isPlayingRef     = useRef(false);
  const onSimCompleteRef = useRef(onSimComplete);
  const animRef          = useRef(null);
  const simDoneRef       = useRef(false);
  const simTimeRef       = useRef(0);
  const ballARef  = useRef(null);
  const ballBRef  = useRef(null);
  const stateRef  = useRef({ ax: 0, avx: 0, bx: 0, bvx: 0, collided: false });
  const markerRef = useRef(null);

  useEffect(() => { onSimCompleteRef.current = onSimComplete; }, [onSimComplete]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    if (isPlaying) {
      simDoneRef.current = false;
      simTimeRef.current = 0;
      // Reset positions & velocities
      stateRef.current = {
        ax: scenario.posA * SCALE,
        avx: scenario.velA * SCALE,
        bx: scenario.posB * SCALE,
        bvx: -scenario.velB * SCALE,
        collided: false,
      };
    }
  }, [isPlaying, scenario]);

  const onContextCreate = useCallback(async (gl) => {
    const renderer = new Renderer({ gl });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1e);

    const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 100);
    camera.position.set(0, 3.5, 9);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0x334466, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(5, 10, 5);
    scene.add(dir);

    // ── Ground / Track ──
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      new THREE.MeshPhongMaterial({ color: 0x0d1117 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    scene.add(ground);
    scene.add(new THREE.GridHelper(14, 14, 0x1f2937, 0x1f2937).translateY(-0.49));

    // Track rail
    const trackGeo = new THREE.BoxGeometry(13, 0.05, 0.8);
    const track = new THREE.Mesh(trackGeo, new THREE.MeshPhongMaterial({ color: 0x1f2937 }));
    track.position.y = -0.47;
    scene.add(track);

    // ── Number line markers ──
    const range = 7; // -7 to +7
    for (let x = -range; x <= range; x++) {
      if (x % 2 !== 0) continue;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.18, 0.04),
        new THREE.MeshPhongMaterial({ color: 0x374151 })
      );
      tick.position.set(x * SCALE, -0.41, 0);
      scene.add(tick);
    }

    // Centre line
    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-range * SCALE, -0.49, 0.1),
        new THREE.Vector3( range * SCALE, -0.49, 0.1),
      ]),
      new THREE.LineBasicMaterial({ color: 0x374151 })
    ));

    // ── Prediction marker (dashed vertical at meet point) ──
    const meetX = collisionMeetX(scenario) * SCALE;
    const markerLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(meetX, -0.5, 0.12),
        new THREE.Vector3(meetX,  0.9, 0.12),
      ]),
      new THREE.LineBasicMaterial({ color: 0xfbbf24 })
    );
    scene.add(markerLine);
    markerRef.current = markerLine;

    // "?" label plane at marker (small ring)
    const markerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.17, 16),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    markerRing.position.set(meetX, 1.1, 0.12);
    scene.add(markerRing);

    // ── Velocity arrows ──
    const arrowLen = scenario.velA * SCALE * 0.35;
    const arrowLenB = scenario.velB * SCALE * 0.35;
    const arrowMatA = new THREE.LineBasicMaterial({ color: 0xff4757 });
    const arrowMatB = new THREE.LineBasicMaterial({ color: 0x3b82f6 });
    const arrAGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(scenario.posA * SCALE, RADIUS + 0.15, 0.15),
      new THREE.Vector3(scenario.posA * SCALE + arrowLen, RADIUS + 0.15, 0.15),
    ]);
    const arrBGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(scenario.posB * SCALE, RADIUS + 0.15, 0.15),
      new THREE.Vector3(scenario.posB * SCALE - arrowLenB, RADIUS + 0.15, 0.15),
    ]);
    scene.add(new THREE.Line(arrAGeo, arrowMatA));
    scene.add(new THREE.Line(arrBGeo, arrowMatB));

    // ── Balls ──
    const ballA = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS, 20, 20),
      new THREE.MeshPhongMaterial({ color: 0xff4757, shininess: 100 })
    );
    ballA.position.set(scenario.posA * SCALE, RADIUS - 0.5, 0);
    scene.add(ballA);
    ballARef.current = ballA;

    const ballB = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS, 20, 20),
      new THREE.MeshPhongMaterial({ color: 0x3b82f6, shininess: 100 })
    );
    ballB.position.set(scenario.posB * SCALE, RADIUS - 0.5, 0);
    scene.add(ballB);
    ballBRef.current = ballB;

    // Collision flash mesh (hidden initially)
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
    );
    scene.add(flash);

    // Init state
    stateRef.current = {
      ax: scenario.posA * SCALE,
      avx: scenario.velA * SCALE,
      bx: scenario.posB * SCALE,
      bvx: -scenario.velB * SCALE,
      collided: false,
    };

    let lastTime = Date.now();

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const now = Date.now();
      const dt  = Math.min((now - lastTime) / 1000, 0.04);
      lastTime  = now;

      if (isPlayingRef.current && !simDoneRef.current) {
        simTimeRef.current += dt;
        const s = stateRef.current;

        if (!s.collided) {
          s.ax += s.avx * dt;
          s.bx += s.bvx * dt;

          // Detect collision: centres within 2*RADIUS
          if (s.bx - s.ax <= 2 * RADIUS) {
            s.collided = true;
            // Elastic collision, equal mass → swap velocities
            const tmpV = s.avx;
            s.avx = s.bvx;
            s.bvx = tmpV;

            // Flash effect
            flash.position.set((s.ax + s.bx) / 2, RADIUS - 0.5, 0);
            flash.material.opacity = 0.8;
          }
        } else {
          s.ax += s.avx * dt;
          s.bx += s.bvx * dt;

          // Fade flash
          if (flash.material.opacity > 0) flash.material.opacity -= dt * 3;
        }

        ballARef.current.position.x = s.ax;
        ballBRef.current.position.x = s.bx;

        // Spin balls (rolling)
        ballARef.current.rotation.z -= s.avx * dt / RADIUS;
        ballBRef.current.rotation.z -= s.bvx * dt / RADIUS;

        // Done after collision + 1.5s buffer
        if (s.collided && simTimeRef.current > 3) {
          simDoneRef.current = true;
          onSimCompleteRef.current?.();
        }
        // Fallback
        if (simTimeRef.current > 6) {
          simDoneRef.current = true;
          onSimCompleteRef.current?.();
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
