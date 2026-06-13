import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Dimensions, SafeAreaView, ScrollView,
} from 'react-native';
import OpenDemoScreen from './OpenDemoScreen';
import FrictionDemo   from '../demos/FrictionDemo';
import PendulumDemo   from '../demos/PendulumDemo';
import CollisionDemo  from '../demos/CollisionDemo';
import QuizPanel      from '../components/QuizPanel';
import {
  FRICTION_SCENARIOS,   frictionSlides,      getFrictionOptions,   getFrictionExplanation,
  PENDULUM_SCENARIOS,                        getPendulumOptions,   getPendulumExplanation,
  COLLISION_SCENARIOS,  collisionMeetX,      getCollisionOptions,  getCollisionExplanation,
} from '../utils/demoConfigs';

const { height: SH } = Dimensions.get('window');
const GL_H = Math.round(SH * 0.46);

const DEMO_LIST = [
  {
    id: 'friction',
    icon: '📐',
    title: 'Friction on a Ramp',
    desc: 'A box sits on a tilted surface. Given the angle and friction coefficient — will it slide down or hold its ground?',
    accent: '#f97316',
  },
  {
    id: 'pendulum',
    icon: '🔵',
    title: 'The Pendulum Swing',
    desc: 'A ball is held horizontal then released. Using energy conservation, predict the max angle it reaches on the other side.',
    accent: '#3b82f6',
  },
  {
    id: 'collision',
    icon: '💥',
    title: 'Two Balls Collide',
    desc: 'Two balls roll toward each other with different speeds. Predict where on the track they meet.',
    accent: '#a855f7',
  },
  {
    id: 'open',
    icon: '✦',
    title: 'Open Demo  —  AI',
    desc: 'Describe any physics problem in plain English. The AI generates a custom 3D simulation with a quiz on the spot.',
    accent: '#8b5cf6',
  },
];

// ── Demo select home screen ───────────────────────────────────────────────────
function HomeView({ onSelect }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.homeScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.homeHero}>
          <Text style={styles.heroIcon}>🧪</Text>
          <Text style={styles.heroTitle}>Physics Challenges</Text>
          <Text style={styles.heroSub}>Pause · Predict · Play · Learn</Text>
        </View>

        {DEMO_LIST.map(d => (
          <TouchableOpacity key={d.id} style={styles.demoCard} onPress={() => onSelect(d.id)} activeOpacity={0.8}>
            <View style={[styles.demoIconBox, { backgroundColor: d.accent + '18', borderColor: d.accent + '44' }]}>
              <Text style={styles.demoEmoji}>{d.icon}</Text>
            </View>
            <View style={styles.demoBody}>
              <Text style={styles.demoTitle}>{d.title}</Text>
              <Text style={styles.demoDesc}>{d.desc}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        ))}

        <View style={styles.howBox}>
          <Text style={styles.howHeader}>How it works</Text>
          {[
            'Scene loads paused with real physics values',
            'Study the values, then pick your answer A–D',
            'Tap "Play & See" — the simulation runs live',
            'Find out if your prediction was correct!',
          ].map((step, i) => (
            <View key={i} style={styles.howRow}>
              <View style={styles.howNum}><Text style={styles.howNumText}>{i + 1}</Text></View>
              <Text style={styles.howStep}>{step}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Result panel ──────────────────────────────────────────────────────────────
function ResultView({ isCorrect, explanation, onNext, onHome }) {
  return (
    <View style={styles.resultPanel}>
      <View style={[styles.resultBanner, isCorrect ? styles.bannerOk : styles.bannerWrong]}>
        <Text style={styles.resultEmoji}>{isCorrect ? '🎉' : '🤔'}</Text>
        <View>
          <Text style={[styles.resultTitle, isCorrect ? styles.colorOk : styles.colorWrong]}>
            {isCorrect ? 'Correct!' : 'Not quite!'}
          </Text>
          <Text style={styles.resultSub}>Here's what actually happens:</Text>
        </View>
      </View>
      <ScrollView style={styles.expScroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.expLabel}>THE PHYSICS</Text>
        <Text style={styles.expText}>{explanation}</Text>
      </ScrollView>
      <View style={styles.resultBtns}>
        <TouchableOpacity style={styles.nextBtn} onPress={onNext} activeOpacity={0.85}>
          <Text style={styles.nextText}>Next Scenario →</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.homeBtn} onPress={onHome} activeOpacity={0.8}>
          <Text style={styles.homeBtnText}>← All Demos</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function PredictScreen() {
  const [demoType,     setDemoType]     = useState(null);
  const [scenarioIdx,  setScenarioIdx]  = useState(0);
  const [selected,     setSelected]     = useState(null);
  const [phase,        setPhase]        = useState('quiz'); // quiz | playing | result
  const [isCorrect,    setIsCorrect]    = useState(null);

  const allScenarios = {
    friction:  FRICTION_SCENARIOS,
    pendulum:  PENDULUM_SCENARIOS,
    collision: COLLISION_SCENARIOS,
  };
  const scenarios = (demoType && demoType !== 'open') ? (allScenarios[demoType] ?? []) : [];
  const scenario  = scenarios.length > 0 ? scenarios[scenarioIdx % scenarios.length] : null;

  const getOptions = () => {
    if (demoType === 'friction')  return getFrictionOptions(frictionSlides(scenario));
    if (demoType === 'pendulum')  return getPendulumOptions(scenario.startAngle);
    if (demoType === 'collision') return getCollisionOptions(scenario);
    return [];
  };
  const options = demoType ? getOptions() : [];

  const getExplanation = () => {
    if (demoType === 'friction')  return getFrictionExplanation(scenario);
    if (demoType === 'pendulum')  return getPendulumExplanation(scenario);
    if (demoType === 'collision') return getCollisionExplanation(scenario);
    return '';
  };

  const getValues = () => {
    if (demoType === 'friction') return [
      { label: 'ANGLE',   value: `${scenario.angle}°`,                                      unit: 'θ'     },
      { label: 'MASS',    value: `${scenario.mass}`,                                         unit: 'kg'    },
      { label: 'FRICTION',value: `${scenario.friction}`,                                     unit: 'μ'     },
      { label: 'tan(θ)',  value: `${Math.tan(scenario.angle * Math.PI/180).toFixed(2)}`,     unit: ''      },
    ];
    if (demoType === 'pendulum') return [
      { label: 'LENGTH',  value: `${scenario.length}`,   unit: 'm'    },
      { label: 'GRAVITY', value: `${scenario.gravity}`,  unit: 'm/s²' },
      { label: 'MASS',    value: `${scenario.mass}`,     unit: 'kg'   },
      { label: 'PLANET',  value: scenario.planet,         unit: ''     },
    ];
    if (demoType === 'collision') return [
      { label: 'A start', value: `${scenario.posA} m`, unit: '' },
      { label: 'A speed', value: `${scenario.velA}`,   unit: 'm/s →' },
      { label: 'B start', value: `${scenario.posB} m`, unit: '' },
      { label: 'B speed', value: `${scenario.velB}`,   unit: 'm/s ←' },
    ];
    return [];
  };

  const getQuestion = () => {
    if (demoType === 'friction') {
      const slides = frictionSlides(scenario);
      return `A ${scenario.mass} kg box is on a ramp at ${scenario.angle}°. Friction μ = ${scenario.friction}. tan(θ) = ${Math.tan(scenario.angle * Math.PI/180).toFixed(2)}.\n\nWhat happens when released?`;
    }
    if (demoType === 'pendulum') {
      return `A pendulum (L = ${scenario.length} m) on ${scenario.planet} (g = ${scenario.gravity} m/s²) is held at ${scenario.startAngle}° from vertical then released.\n\nWhat maximum angle does it reach on the OTHER side?`;
    }
    if (demoType === 'collision') {
      return `Red ball (A) is at ${scenario.posA} m, moving right at ${scenario.velA} m/s.\nBlue ball (B) is at ${scenario.posB} m, moving left at ${scenario.velB} m/s.\n\nWhere on the track do they collide?`;
    }
    return '';
  };

  const handleSimComplete = useCallback(() => {
    setIsCorrect(options[selected]?.isCorrect ?? false);
    setPhase('result');
  }, [selected, options]);

  const goHome = useCallback(() => {
    setDemoType(null);
    setScenarioIdx(0);
    setSelected(null);
    setPhase('quiz');
    setIsCorrect(null);
  }, []);

  const goNext = useCallback(() => {
    setScenarioIdx(i => i + 1);
    setSelected(null);
    setPhase('quiz');
    setIsCorrect(null);
  }, []);

  // ── Home / demo select ──
  if (!demoType) return <HomeView onSelect={setDemoType} />;

  // ── Open Demo (AI-generated) ──
  if (demoType === 'open') return <OpenDemoScreen onBack={() => setDemoType(null)} />;

  const demoMeta = DEMO_LIST.find(d => d.id === demoType);
  const isRunning = phase === 'playing' || phase === 'result';

  return (
    <View style={styles.root}>
      {/* GL scene */}
      <View style={{ height: GL_H }}>
        {demoType === 'friction' && (
          <FrictionDemo key={scenario.id} scenario={scenario} isPlaying={isRunning} onSimComplete={handleSimComplete} />
        )}
        {demoType === 'pendulum' && (
          <PendulumDemo key={scenario.id} scenario={scenario} isPlaying={isRunning} onSimComplete={handleSimComplete} />
        )}
        {demoType === 'collision' && (
          <CollisionDemo key={scenario.id} scenario={scenario} isPlaying={isRunning} onSimComplete={handleSimComplete} />
        )}

        {/* HUD */}
        <View style={styles.hud} pointerEvents="none">
          <View style={[styles.hudBadge, { borderColor: demoMeta.accent + '55' }]}>
            <Text style={styles.hudTitle}>{demoMeta.icon}  {demoMeta.title}</Text>
          </View>
          <View style={[
            styles.phasePill,
            phase === 'quiz'    && styles.pillPause,
            phase === 'playing' && styles.pillPlay,
            phase === 'result'  && styles.pillDone,
          ]}>
            <Text style={styles.pillText}>
              {phase === 'quiz' ? '⏸ PAUSED' : phase === 'playing' ? '▶ PLAYING' : '✓ DONE'}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.glBack} onPress={goHome}>
          <Text style={styles.glBackText}>← Demos</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom panel */}
      <View style={{ flex: 1 }}>
        {phase !== 'result' ? (
          <QuizPanel
            values={getValues()}
            question={getQuestion()}
            options={options}
            selected={selected}
            onSelect={setSelected}
            onPlay={() => setPhase('playing')}
            playing={phase === 'playing'}
          />
        ) : (
          <ResultView
            isCorrect={isCorrect}
            explanation={getExplanation()}
            onNext={goNext}
            onHome={goHome}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0d0d1a' },
  root: { flex: 1, backgroundColor: '#0d0d1a' },

  homeScroll: { padding: 20, paddingTop: 52, paddingBottom: 36 },
  homeHero:   { alignItems: 'center', marginBottom: 28 },
  heroIcon:   { fontSize: 48, marginBottom: 8 },
  heroTitle:  { color: '#fff', fontSize: 26, fontWeight: '800' },
  heroSub:    { color: '#4b5563', fontSize: 13, marginTop: 4 },

  demoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#111827', borderRadius: 14, padding: 14,
    marginBottom: 12, borderWidth: 1, borderColor: '#1f2937',
  },
  demoIconBox: {
    width: 52, height: 52, borderRadius: 14, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  demoEmoji: { fontSize: 26 },
  demoBody:  { flex: 1 },
  demoTitle: { color: '#fff', fontSize: 14, fontWeight: '700', marginBottom: 3 },
  demoDesc:  { color: '#6b7280', fontSize: 11.5, lineHeight: 16 },
  arrow: { color: '#374151', fontSize: 22 },

  howBox: {
    backgroundColor: '#111827', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#1f2937', marginTop: 4, gap: 10,
  },
  howHeader:   { color: '#d1d5db', fontSize: 13, fontWeight: '700', marginBottom: 4 },
  howRow:      { flexDirection: 'row', alignItems: 'center', gap: 10 },
  howNum:      { width: 20, height: 20, borderRadius: 10, backgroundColor: '#1f2937', alignItems: 'center', justifyContent: 'center' },
  howNumText:  { color: '#6b7280', fontSize: 10, fontWeight: '700' },
  howStep:     { color: '#6b7280', fontSize: 12, flex: 1 },

  hud: {
    position: 'absolute', top: 10, left: 12, right: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  hudBadge: {
    backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 8, borderWidth: 1,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  hudTitle: { color: '#fff', fontSize: 11, fontWeight: '700' },
  phasePill: {
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: 'transparent',
  },
  pillPause: { backgroundColor: 'rgba(251,191,36,0.12)', borderColor: '#fbbf2466' },
  pillPlay:  { backgroundColor: 'rgba(59,130,246,0.12)', borderColor: '#3b82f666' },
  pillDone:  { backgroundColor: 'rgba(46,213,115,0.12)', borderColor: '#2ed57366' },
  pillText:  { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  glBack: {
    position: 'absolute', bottom: 10, left: 12,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  glBackText: { color: '#9ca3af', fontSize: 12 },

  resultPanel: {
    flex: 1, backgroundColor: '#111827',
    borderTopWidth: 1, borderTopColor: '#1f2937',
    padding: 14, gap: 10,
  },
  resultBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 12, padding: 12, borderWidth: 1,
  },
  bannerOk:   { backgroundColor: '#0a2010', borderColor: '#2ed57344' },
  bannerWrong:{ backgroundColor: '#200a0a', borderColor: '#ff475744' },
  resultEmoji:{ fontSize: 28 },
  resultTitle:{ fontSize: 18, fontWeight: '800' },
  resultSub:  { color: '#6b7280', fontSize: 11, marginTop: 2 },
  colorOk:    { color: '#2ed573' },
  colorWrong: { color: '#ff4757' },

  expScroll:  { flex: 1 },
  expLabel:   { color: '#4b5563', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  expText:    { color: '#9ca3af', fontSize: 12.5, lineHeight: 20 },

  resultBtns: { gap: 8 },
  nextBtn: {
    backgroundColor: '#2ed573', borderRadius: 12,
    paddingVertical: 13, alignItems: 'center',
  },
  nextText: { color: '#0a1f13', fontSize: 14, fontWeight: '800' },
  homeBtn: {
    backgroundColor: '#1f2937', borderRadius: 12,
    paddingVertical: 11, alignItems: 'center',
  },
  homeBtnText: { color: '#9ca3af', fontSize: 13 },
});
