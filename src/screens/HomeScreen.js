import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, StatusBar, SafeAreaView, ScrollView } from 'react-native';

const SHAPES = [
  { id: 'ball',  icon: '●', label: 'Balls',  desc: 'Spheres with bounce' },
  { id: 'box',   icon: '■', label: 'Boxes',  desc: 'Tumbling rigid cubes' },
  { id: 'mixed', icon: '◆', label: 'Mixed',  desc: 'Random each spawn' },
];

const GRAVITIES = [
  { id: 'normal',  label: 'Earth',   value: -9.82, desc: '9.8 m/s²' },
  { id: 'low',     label: 'Moon',    value: -1.62, desc: '1.6 m/s²' },
  { id: 'reverse', label: 'Reverse', value:  5,    desc: 'Floats up' },
  { id: 'zero',    label: 'Zero-G',  value:  0,    desc: 'Weightless' },
];

export default function HomeScreen({ onStartSim, onStartPredict }) {
  const [selectedShape,   setSelectedShape]   = useState('ball');
  const [selectedGravity, setSelectedGravity] = useState('normal');

  const gravConfig  = GRAVITIES.find(g => g.id === selectedGravity);
  const shapeConfig = SHAPES.find(s => s.id === selectedShape);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#0d0d1a" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.appIcon}>⚛</Text>
          <Text style={styles.title}>Physics 3D</Text>
          <Text style={styles.subtitle}>Interactive simulations on your device</Text>
        </View>

        {/* ── Free Simulation section ── */}
        <Text style={styles.sectionHeader}>FREE SIMULATION</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>OBJECT SHAPE</Text>
          <View style={styles.optionRow}>
            {SHAPES.map(s => (
              <TouchableOpacity
                key={s.id}
                style={[styles.optCard, selectedShape === s.id && styles.optCardActive]}
                onPress={() => setSelectedShape(s.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.optIcon, selectedShape === s.id && styles.optIconActive]}>{s.icon}</Text>
                <Text style={[styles.optLabel, selectedShape === s.id && styles.optLabelActive]}>{s.label}</Text>
                <Text style={styles.optDesc}>{s.desc}</Text>
                {selectedShape === s.id && <View style={styles.activeBar} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>GRAVITY</Text>
          <View style={styles.optionRow}>
            {GRAVITIES.map(g => (
              <TouchableOpacity
                key={g.id}
                style={[styles.optCard, selectedGravity === g.id && styles.optCardActive]}
                onPress={() => setSelectedGravity(g.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.optLabel, selectedGravity === g.id && styles.optLabelActive]}>{g.label}</Text>
                <Text style={styles.optDesc}>{g.desc}</Text>
                {selectedGravity === g.id && <View style={styles.activeBar} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            {shapeConfig.icon}  {shapeConfig.label}  ·  {gravConfig.label} ({gravConfig.desc})
          </Text>
        </View>

        <TouchableOpacity
          style={styles.launchBtn}
          onPress={() => onStartSim({ shape: selectedShape, gravityValue: gravConfig.value })}
          activeOpacity={0.85}
        >
          <Text style={styles.launchText}>Launch Simulation →</Text>
        </TouchableOpacity>

        {/* ── Physics Challenges section ── */}
        <Text style={[styles.sectionHeader, { marginTop: 28 }]}>PHYSICS CHALLENGES</Text>
        <Text style={styles.challengeSubtitle}>Pause. Predict. Play. Learn.</Text>

        <TouchableOpacity style={styles.challengeCard} onPress={onStartPredict} activeOpacity={0.82}>
          <View style={styles.challengeLeft}>
            <Text style={styles.challengeIcon}>🧪</Text>
          </View>
          <View style={styles.challengeBody}>
            <Text style={styles.challengeTitle}>Predict What Happens</Text>
            <Text style={styles.challengeDesc}>
              Two interactive demos — Friction &amp; Pendulum. Study the values, pick your answer, then watch the simulation confirm (or surprise you).
            </Text>
            <View style={styles.tagsRow}>
              <View style={styles.tag}><Text style={styles.tagText}>📐 Friction</Text></View>
              <View style={styles.tag}><Text style={styles.tagText}>🔵 Pendulum</Text></View>
            </View>
          </View>
          <Text style={styles.arrowText}>→</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>three.js · cannon-es · expo-gl</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: '#0d0d1a' },
  scroll: { padding: 20, paddingBottom: 36 },
  hero:   { alignItems: 'center', marginBottom: 28, marginTop: 8 },
  appIcon:  { fontSize: 44, marginBottom: 6 },
  title:    { fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: 1 },
  subtitle: { fontSize: 13, color: '#4b5563', marginTop: 4 },

  sectionHeader: {
    color: '#374151', fontSize: 10, fontWeight: '700', letterSpacing: 2, marginBottom: 12,
  },
  section:     { marginBottom: 16 },
  sectionTitle:{ color: '#4b5563', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  optionRow:   { flexDirection: 'row', gap: 8 },
  optCard: {
    flex: 1, backgroundColor: '#111827', borderRadius: 10, padding: 10,
    borderWidth: 1.5, borderColor: '#1f2937', alignItems: 'center', overflow: 'hidden',
  },
  optCardActive: { borderColor: '#2ed573', backgroundColor: '#0e1f14' },
  optIcon:       { fontSize: 18, color: '#4b5563', marginBottom: 3 },
  optIconActive: { color: '#2ed573' },
  optLabel:      { fontSize: 12, fontWeight: '700', color: '#6b7280' },
  optLabelActive:{ color: '#2ed573' },
  optDesc:       { fontSize: 9, color: '#374151', marginTop: 2, textAlign: 'center' },
  activeBar:     { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: '#2ed573' },
  summary: {
    backgroundColor: '#111827', borderRadius: 10, padding: 12,
    alignItems: 'center', marginBottom: 14,
    borderWidth: 1, borderColor: '#1f2937',
  },
  summaryText: { color: '#6b7280', fontSize: 12 },
  launchBtn: {
    backgroundColor: '#2ed573', paddingVertical: 15, borderRadius: 12, alignItems: 'center',
  },
  launchText: { color: '#0d0d1a', fontSize: 16, fontWeight: '800' },

  challengeSubtitle: { color: '#4b5563', fontSize: 12, marginBottom: 12, marginTop: -8 },
  challengeCard: {
    backgroundColor: '#111827', borderRadius: 14, padding: 16,
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    borderWidth: 1, borderColor: '#1f2937',
  },
  challengeLeft: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: '#1f2937', alignItems: 'center', justifyContent: 'center',
  },
  challengeIcon:  { fontSize: 26 },
  challengeBody:  { flex: 1 },
  challengeTitle: { color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 5 },
  challengeDesc:  { color: '#6b7280', fontSize: 11.5, lineHeight: 16, marginBottom: 8 },
  tagsRow: { flexDirection: 'row', gap: 6 },
  tag:     { backgroundColor: '#1f2937', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { color: '#6b7280', fontSize: 10 },
  arrowText: { color: '#374151', fontSize: 18, marginTop: 2 },

  footer: { textAlign: 'center', color: '#1f2937', fontSize: 10, marginTop: 24 },
});
