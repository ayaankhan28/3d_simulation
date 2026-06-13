import React, { useRef, useCallback, useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, TouchableOpacity,
  SafeAreaView, Dimensions,
} from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { Renderer } from 'expo-three';
import { createPhysicsWorld, addBall, addBox } from '../utils/PhysicsWorld';

const { width: SW, height: SH } = Dimensions.get('window');
const CONTROLS_HEIGHT = 170;
const GL_HEIGHT = SH - CONTROLS_HEIGHT;
const MAX_OBJECTS = 30;
const BALL_COLORS = [0xff4757, 0x2ed573, 0x1e90ff, 0xffa502, 0xff6b81, 0x7bed9f, 0x70a1ff];

export default function SimulationScreen({ onBack, config }) {
  const { shape: initShape, gravityValue: initGravity } = config;

  const sceneRef = useRef(null);
  const physicsRef = useRef(null);
  const objectsRef = useRef([]);
  const animRef = useRef(null);
  const glRef = useRef(null);

  const [objectCount, setObjectCount] = useState(0);
  const [shape, setShape] = useState(initShape);
  const [gravity, setGravity] = useState(initGravity);

  // Keep a ref so the tap handler always sees current values without stale closure
  const shapeRef = useRef(shape);
  const gravityRef = useRef(gravity);
  useEffect(() => { shapeRef.current = shape; }, [shape]);
  useEffect(() => { gravityRef.current = gravity; }, [gravity]);

  const spawnObject = useCallback((glX, glY) => {
    if (!physicsRef.current || !sceneRef.current) return;

    if (objectsRef.current.length >= MAX_OBJECTS) {
      const old = objectsRef.current.shift();
      physicsRef.current.removeBody(old.body);
      sceneRef.current.remove(old.mesh);
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
    }

    const nx = ((glX / SW) - 0.5) * 14;
    const nz = ((glY / GL_HEIGHT) - 0.5) * 10;
    const color = BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)];
    const currentShape = shapeRef.current;
    let body, geometry;

    const pick = currentShape === 'mixed'
      ? (Math.random() < 0.5 ? 'ball' : 'box')
      : currentShape;

    if (pick === 'ball') {
      const r = 0.3 + Math.random() * 0.3;
      body = addBall(physicsRef.current, [nx, 8, nz], r);
      geometry = new THREE.SphereGeometry(r, 16, 16);
    } else {
      const s = 0.3 + Math.random() * 0.3;
      body = addBox(physicsRef.current, [nx, 8, nz], [s, s, s]);
      geometry = new THREE.BoxGeometry(s * 2, s * 2, s * 2);
    }

    const material = new THREE.MeshPhongMaterial({ color, shininess: 80 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    sceneRef.current.add(mesh);
    objectsRef.current.push({ body, mesh });
    setObjectCount(objectsRef.current.length);
  }, []);

  const changeGravity = useCallback((val) => {
    setGravity(val);
    gravityRef.current = val;
    if (physicsRef.current) {
      physicsRef.current.gravity.set(0, val, 0);
    }
  }, []);

  const clearAll = useCallback(() => {
    if (!physicsRef.current || !sceneRef.current) return;
    objectsRef.current.forEach(({ body, mesh }) => {
      physicsRef.current.removeBody(body);
      sceneRef.current.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
    objectsRef.current = [];
    setObjectCount(0);
  }, []);

  const onContextCreate = useCallback(async (gl) => {
    glRef.current = gl;
    const renderer = new Renderer({ gl });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
    renderer.shadowMap.enabled = true;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0d1a);
    scene.fog = new THREE.Fog(0x0d0d1a, 20, 50);
    sceneRef.current = scene;

    const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    const camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 100);
    camera.position.set(0, 12, 18);
    camera.lookAt(0, 2, 0);

    // Lights
    scene.add(new THREE.AmbientLight(0x404060, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(10, 20, 10);
    dir.castShadow = true;
    scene.add(dir);
    const fill = new THREE.PointLight(0x4060ff, 0.8, 30);
    fill.position.set(-8, 8, -8);
    scene.add(fill);

    // Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshPhongMaterial({ color: 0x111827, shininess: 10 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    const grid = new THREE.GridHelper(16, 16, 0x1f2937, 0x1f2937);
    grid.position.y = 0.01;
    scene.add(grid);

    // Box wireframe walls
    const wallFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(16, 10, 16)),
      new THREE.LineBasicMaterial({ color: 0x1f2937 })
    );
    wallFrame.position.set(0, 5, 0);
    scene.add(wallFrame);

    // Physics
    const world = createPhysicsWorld();
    world.gravity.set(0, initGravity, 0);
    physicsRef.current = world;

    // Seed objects
    for (let i = 0; i < 5; i++) {
      const nx = (Math.random() - 0.5) * 10;
      const nz = (Math.random() - 0.5) * 6;
      const r = 0.3 + Math.random() * 0.3;
      const body = addBall(world, [nx, 5 + i, nz], r);
      const geo = new THREE.SphereGeometry(r, 16, 16);
      const mat = new THREE.MeshPhongMaterial({ color: BALL_COLORS[i % BALL_COLORS.length], shininess: 80 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      scene.add(mesh);
      objectsRef.current.push({ body, mesh });
    }
    setObjectCount(5);

    let lastTime = Date.now();
    const step = 1 / 60;
    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const now = Date.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      world.step(step, dt, 3);
      objectsRef.current.forEach(({ body, mesh }) => {
        mesh.position.copy(body.position);
        mesh.quaternion.copy(body.quaternion);
      });
      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    animate();
  }, []);

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current); }, []);

  const GRAVITY_OPTIONS = [
    { label: 'Earth', value: -9.82 },
    { label: 'Moon', value: -1.6 },
    { label: 'Zero-G', value: 0 },
    { label: 'Reverse', value: 5 },
  ];
  const SHAPE_OPTIONS = [
    { label: '● Ball', id: 'ball' },
    { label: '■ Box', id: 'box' },
    { label: '◆ Mix', id: 'mixed' },
  ];

  return (
    <View style={styles.root}>
      {/* ── 3D GL area — touch here to spawn ── */}
      <View
        style={styles.glArea}
        onTouchEnd={(e) => {
          const { locationX, locationY } = e.nativeEvent;
          spawnObject(locationX, locationY);
        }}
      >
        <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />

        {/* Header HUD — pointerEvents none so touches pass through */}
        <View style={styles.hud} pointerEvents="none">
          <Text style={styles.counter}>{objectCount}/{MAX_OBJECTS} objects</Text>
          <Text style={styles.tapHint}>Tap to spawn</Text>
        </View>
      </View>

      {/* ── Controls panel — completely separate from GLView ── */}
      <SafeAreaView style={styles.controls}>
        {/* Back + title row */}
        <View style={styles.titleRow}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.panelTitle}>Physics 3D</Text>
          <TouchableOpacity style={styles.clearBtn} onPress={clearAll}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        </View>

        {/* Shape row */}
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Shape</Text>
          <View style={styles.pills}>
            {SHAPE_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.pill, shape === opt.id && styles.pillActive]}
                onPress={() => setShape(opt.id)}
              >
                <Text style={[styles.pillText, shape === opt.id && styles.pillTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Gravity row */}
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Gravity</Text>
          <View style={styles.pills}>
            {GRAVITY_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.pill, gravity === opt.value && styles.pillActive]}
                onPress={() => changeGravity(opt.value)}
              >
                <Text style={[styles.pillText, gravity === opt.value && styles.pillTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0d0d1a' },

  glArea: {
    height: GL_HEIGHT,
    overflow: 'hidden',
  },
  hud: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  counter: { color: '#2ed573', fontSize: 13, fontWeight: '700' },
  tapHint: { color: 'rgba(255,255,255,0.25)', fontSize: 12 },

  controls: {
    flex: 1,
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backBtn: {
    backgroundColor: '#1f2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  panelTitle: { color: '#fff', fontSize: 15, fontWeight: '700' },
  clearBtn: {
    backgroundColor: 'rgba(255,71,87,0.15)',
    borderWidth: 1,
    borderColor: '#ff4757',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearText: { color: '#ff4757', fontSize: 13, fontWeight: '600' },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowLabel: { color: '#6b7280', fontSize: 12, fontWeight: '600', width: 52 },
  pills: { flex: 1, flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#1f2937',
    backgroundColor: '#1f2937',
  },
  pillActive: {
    borderColor: '#2ed573',
    backgroundColor: '#0e2018',
  },
  pillText: { color: '#6b7280', fontSize: 12, fontWeight: '600' },
  pillTextActive: { color: '#2ed573' },
});
