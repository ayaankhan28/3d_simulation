import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, Dimensions, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import FrictionDemo  from '../demos/FrictionDemo';
import PendulumDemo  from '../demos/PendulumDemo';
import CollisionDemo from '../demos/CollisionDemo';
import QuizPanel     from '../components/QuizPanel';
import { generateDemoConfig } from '../utils/openRouter';
import { getApiKey, saveApiKey, getModel, saveModel } from '../utils/sessionStore';

const { height: SH } = Dimensions.get('window');
const GL_H = Math.round(SH * 0.44);

const EXAMPLE_PROMPTS = [
  'A 4 kg box on a 38° ramp with friction μ = 0.45. Will it slide?',
  'Pendulum of length 1.5 m on the Moon (g = 1.62), released from 90°.',
  'Two balls: red at −5 m going 2 m/s, blue at 4 m going 3 m/s. Where do they meet?',
  'Heavy wooden crate on a steep icy slope with very low friction coefficient.',
  'A simple pendulum on Mars (g = 3.72) with a 2 m string, released from 60°.',
];

// ─── Settings sheet ────────────────────────────────────────────────────────────
function SettingsSheet({ onClose }) {
  const [key,    setKey]    = useState(getApiKey());
  const [model,  setModelL] = useState(getModel());
  const [saved,  setSaved]  = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await saveApiKey(key);
    await saveModel(model);
    setSaved(true);
    setSaving(false);
    setTimeout(onClose, 700);
  };

  return (
    <View style={styles.sheet}>
      <Text style={styles.sheetTitle}>OpenRouter Settings</Text>
      <Text style={styles.sheetLabel}>API Key</Text>
      <TextInput
        style={styles.sheetInput}
        value={key}
        onChangeText={setKey}
        placeholder="sk-or-v1-…"
        placeholderTextColor="#4b5563"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.sheetHint}>
        Get a free key at openrouter.ai → Keys
      </Text>

      <Text style={[styles.sheetLabel, { marginTop: 14 }]}>Model ID</Text>
      <TextInput
        style={styles.sheetInput}
        value={model}
        onChangeText={setModelL}
        placeholder="openai/gpt-4o"
        placeholderTextColor="#4b5563"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.sheetHint}>
        Free models: google/gemini-2.0-flash-exp:free · meta-llama/llama-3.1-8b-instruct:free
      </Text>

      {/* Key preview so user can verify it was entered correctly */}
      {key.replace(/\s/g,'').length > 0 && (
        <Text style={styles.keyPreview}>
          Key preview: {key.replace(/\s/g,'').slice(0,8)}…{key.replace(/\s/g,'').slice(-4)}
          {'  '}({key.replace(/\s/g,'').length} chars)
        </Text>
      )}

      <TouchableOpacity
        style={[styles.saveBtn, saved && styles.saveBtnOk, saving && { opacity: 0.6 }]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.saveBtnText}>{saved ? '✓ Saved!' : saving ? 'Saving…' : 'Save & Close'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
        <Text style={styles.cancelBtnText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Result panel (reused from PredictScreen) ──────────────────────────────────
function ResultView({ isCorrect, explanation, onRegenerate, onBack }) {
  return (
    <View style={styles.resultPanel}>
      <View style={[styles.resultBanner, isCorrect ? styles.bannerOk : styles.bannerWrong]}>
        <Text style={styles.resultEmoji}>{isCorrect ? '🎉' : '🤔'}</Text>
        <View>
          <Text style={[styles.resultTitle, isCorrect ? styles.colorOk : styles.colorWrong]}>
            {isCorrect ? 'Correct!' : 'Not quite!'}
          </Text>
          <Text style={styles.resultSub}>Here's the physics:</Text>
        </View>
      </View>
      <ScrollView style={styles.expScroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.expLabel}>EXPLANATION</Text>
        <Text style={styles.expText}>{explanation}</Text>
      </ScrollView>
      <View style={styles.resultBtns}>
        <TouchableOpacity style={styles.regenBtn} onPress={onRegenerate} activeOpacity={0.85}>
          <Text style={styles.regenText}>✦ Generate Another Demo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backFromResult} onPress={onBack}>
          <Text style={styles.backFromResultText}>← Back to Demos</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Main screen ───────────────────────────────────────────────────────────────
export default function OpenDemoScreen({ onBack }) {
  const [showSettings, setShowSettings] = useState(false);
  const [prompt,       setPrompt]       = useState('');
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [demoConfig,   setDemoConfig]   = useState(null);
  const [selected,     setSelected]     = useState(null);
  const [phase,        setPhase]        = useState('quiz');
  const [isCorrect,    setIsCorrect]    = useState(null);
  // Mirror the session key in state so the button re-enables after Settings save
  const [hasKey,       setHasKey]       = useState(!!getApiKey());

  const optionsRef = useRef([]);

  const handleGenerate = useCallback(async (text) => {
    const q = (text ?? prompt).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    setDemoConfig(null);
    setSelected(null);
    setPhase('quiz');
    setIsCorrect(null);

    try {
      const config = await generateDemoConfig(q);
      optionsRef.current = config.options;
      setDemoConfig(config);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [prompt]);

  const handleSimComplete = useCallback(() => {
    const correct = optionsRef.current[selected]?.isCorrect ?? false;
    setIsCorrect(correct);
    setPhase('result');
  }, [selected]);

  const handleRegenerate = useCallback(() => {
    setDemoConfig(null);
    setSelected(null);
    setPhase('quiz');
    setIsCorrect(null);
    setError(null);
  }, []);

  // ── Settings overlay ──
  if (showSettings) {
    return (
      <SafeAreaView style={styles.safe}>
        <SettingsSheet onClose={() => { setShowSettings(false); setHasKey(!!getApiKey()); }} />
      </SafeAreaView>
    );
  }

  // ── Input screen ──
  if (!demoConfig && !loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView contentContainerStyle={styles.inputScroll} keyboardShouldPersistTaps="handled">
            {/* Header */}
            <View style={styles.inputHeader}>
              <TouchableOpacity onPress={onBack}>
                <Text style={styles.backText}>← Demos</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSettings(true)} style={styles.settingsBtn}>
                <Text style={styles.settingsBtnText}>⚙  Settings</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.heroBox}>
              <Text style={styles.heroIcon}>✦</Text>
              <Text style={styles.heroTitle}>Open Demo</Text>
              <Text style={styles.heroSub}>
                Describe any physics problem. The AI generates a live 3D simulation with a quiz.
              </Text>
            </View>

            {/* API key warning */}
            {!hasKey && (
              <TouchableOpacity style={styles.keyWarning} onPress={() => setShowSettings(true)}>
                <Text style={styles.keyWarningText}>
                  ⚠  No API key set. Tap here to add your OpenRouter key.
                </Text>
              </TouchableOpacity>
            )}

            {/* Text input */}
            <Text style={styles.inputLabel}>DESCRIBE YOUR PROBLEM</Text>
            <TextInput
              style={styles.promptInput}
              value={prompt}
              onChangeText={setPrompt}
              placeholder="e.g. A 3 kg box on a 40° ramp with friction 0.35 — will it slide?"
              placeholderTextColor="#374151"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              returnKeyType="default"
            />

            {/* Error */}
            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorTitle}>⚠  Error</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Generate button */}
            <TouchableOpacity
              style={[styles.generateBtn, (!prompt.trim() || !hasKey) && styles.generateBtnDim]}
              onPress={() => handleGenerate()}
              disabled={!prompt.trim() || !hasKey}
              activeOpacity={0.85}
            >
              <Text style={styles.generateBtnText}>✦  Generate Demo</Text>
            </TouchableOpacity>

            {/* Examples */}
            <Text style={styles.examplesLabel}>TRY AN EXAMPLE</Text>
            {EXAMPLE_PROMPTS.map((ex, i) => (
              <TouchableOpacity
                key={i}
                style={styles.exampleCard}
                onPress={() => { setPrompt(ex); handleGenerate(ex); }}
                activeOpacity={0.75}
              >
                <Text style={styles.exampleText}>{ex}</Text>
                <Text style={styles.exampleArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Loading screen ──
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#a855f7" />
          <Text style={styles.loadingTitle}>Building your demo…</Text>
          <Text style={styles.loadingPrompt} numberOfLines={3}>"{prompt}"</Text>
          <Text style={styles.loadingModel}>via {getModel()}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Generated demo screen ──
  const { type, title, scenario, values, question, options, explanation } = demoConfig;
  const isRunning = phase === 'playing' || phase === 'result';
  const accentColor = type === 'friction' ? '#f97316' : type === 'pendulum' ? '#3b82f6' : '#a855f7';

  return (
    <View style={styles.root}>
      {/* GL scene */}
      <View style={{ height: GL_H }}>
        {type === 'friction' && (
          <FrictionDemo  key={scenario.id} scenario={scenario} isPlaying={isRunning} onSimComplete={handleSimComplete} />
        )}
        {type === 'pendulum' && (
          <PendulumDemo  key={scenario.id} scenario={scenario} isPlaying={isRunning} onSimComplete={handleSimComplete} />
        )}
        {type === 'collision' && (
          <CollisionDemo key={scenario.id} scenario={scenario} isPlaying={isRunning} onSimComplete={handleSimComplete} />
        )}

        {/* HUD */}
        <View style={styles.hud} pointerEvents="none">
          <View style={[styles.hudBadge, { borderColor: accentColor + '55' }]}>
            <Text style={styles.hudTitle} numberOfLines={1}>✦  {title}</Text>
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

        <TouchableOpacity style={styles.glBack} onPress={handleRegenerate}>
          <Text style={styles.glBackText}>← New Problem</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom panel */}
      <View style={{ flex: 1 }}>
        {phase !== 'result' ? (
          <QuizPanel
            values={values}
            question={question}
            options={options}
            selected={selected}
            onSelect={setSelected}
            onPlay={() => setPhase('playing')}
            playing={phase === 'playing'}
          />
        ) : (
          <ResultView
            isCorrect={isCorrect}
            explanation={explanation}
            onRegenerate={handleRegenerate}
            onBack={onBack}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0d0d1a' },
  root: { flex: 1, backgroundColor: '#0d0d1a' },

  // ── Input screen ──
  inputScroll: { padding: 20, paddingTop: 52, paddingBottom: 36 },
  inputHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 24,
  },
  backText:       { color: '#6b7280', fontSize: 13 },
  settingsBtn:    { backgroundColor: '#1f2937', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  settingsBtnText:{ color: '#9ca3af', fontSize: 12, fontWeight: '600' },

  heroBox:   { alignItems: 'center', marginBottom: 24 },
  heroIcon:  { fontSize: 40, marginBottom: 8, color: '#a855f7' },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800' },
  heroSub:   { color: '#6b7280', fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 19, maxWidth: 300 },

  keyWarning: {
    backgroundColor: '#2d1500', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#f9731633', marginBottom: 16,
  },
  keyWarningText: { color: '#f97316', fontSize: 12, textAlign: 'center' },

  inputLabel: { color: '#374151', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  promptInput: {
    backgroundColor: '#111827', borderRadius: 12, borderWidth: 1.5,
    borderColor: '#1f2937', color: '#fff', fontSize: 14, lineHeight: 21,
    padding: 14, minHeight: 110, marginBottom: 14,
  },

  errorBox: {
    backgroundColor: '#200a0a', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#ff475744', marginBottom: 14,
  },
  errorTitle: { color: '#ff4757', fontSize: 13, fontWeight: '700', marginBottom: 4 },
  errorText:  { color: '#9ca3af', fontSize: 12, lineHeight: 18 },

  generateBtn: {
    backgroundColor: '#a855f7', borderRadius: 12,
    paddingVertical: 15, alignItems: 'center', marginBottom: 28,
  },
  generateBtnDim: { opacity: 0.45 },
  generateBtnText:{ color: '#fff', fontSize: 15, fontWeight: '800' },

  examplesLabel: { color: '#374151', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginBottom: 10 },
  exampleCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#111827', borderRadius: 10, padding: 12,
    marginBottom: 8, borderWidth: 1, borderColor: '#1f2937',
  },
  exampleText:  { flex: 1, color: '#6b7280', fontSize: 12, lineHeight: 17 },
  exampleArrow: { color: '#374151', fontSize: 16, marginLeft: 8 },

  // ── Loading screen ──
  loadingWrap:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  loadingTitle:  { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 20, marginBottom: 12 },
  loadingPrompt: { color: '#6b7280', fontSize: 13, textAlign: 'center', lineHeight: 19, fontStyle: 'italic' },
  loadingModel:  { color: '#374151', fontSize: 11, marginTop: 10 },

  // ── Settings sheet ──
  sheet:       { flex: 1, padding: 24, paddingTop: 60 },
  sheetTitle:  { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 24 },
  sheetLabel:  { color: '#6b7280', fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 6 },
  sheetInput:  {
    backgroundColor: '#111827', borderRadius: 10, borderWidth: 1.5,
    borderColor: '#1f2937', color: '#fff', fontSize: 13,
    paddingHorizontal: 12, paddingVertical: 10, marginBottom: 4,
  },
  sheetHint:   { color: '#374151', fontSize: 11, marginBottom: 2 },
  keyPreview:  { color: '#2ed573', fontSize: 11, marginTop: 6, fontFamily: 'monospace' },
  saveBtn: {
    backgroundColor: '#a855f7', borderRadius: 10,
    paddingVertical: 13, alignItems: 'center', marginTop: 20,
  },
  saveBtnOk:    { backgroundColor: '#2ed573' },
  saveBtnText:  { color: '#fff', fontSize: 14, fontWeight: '800' },
  cancelBtn:    { paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  cancelBtnText:{ color: '#6b7280', fontSize: 13 },

  // ── HUD (demo view) ──
  hud: {
    position: 'absolute', top: 10, left: 12, right: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  hudBadge: {
    backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 8, borderWidth: 1,
    paddingHorizontal: 8, paddingVertical: 4, maxWidth: '65%',
  },
  hudTitle: { color: '#fff', fontSize: 11, fontWeight: '700' },
  phasePill: {
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: 'transparent',
  },
  pillPause: { backgroundColor: 'rgba(251,191,36,0.12)', borderColor: '#fbbf2466' },
  pillPlay:  { backgroundColor: 'rgba(168,85,247,0.12)', borderColor: '#a855f766' },
  pillDone:  { backgroundColor: 'rgba(46,213,115,0.12)', borderColor: '#2ed57366' },
  pillText:  { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  glBack: {
    position: 'absolute', bottom: 10, left: 12,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  glBackText: { color: '#9ca3af', fontSize: 12 },

  // ── Result panel ──
  resultPanel: {
    flex: 1, backgroundColor: '#111827',
    borderTopWidth: 1, borderTopColor: '#1f2937',
    padding: 14, gap: 10,
  },
  resultBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 12, padding: 12, borderWidth: 1,
  },
  bannerOk:    { backgroundColor: '#0a2010', borderColor: '#2ed57344' },
  bannerWrong: { backgroundColor: '#200a0a', borderColor: '#ff475744' },
  resultEmoji: { fontSize: 28 },
  resultTitle: { fontSize: 18, fontWeight: '800' },
  resultSub:   { color: '#6b7280', fontSize: 11, marginTop: 2 },
  colorOk:     { color: '#2ed573' },
  colorWrong:  { color: '#ff4757' },
  expScroll:   { flex: 1 },
  expLabel:    { color: '#4b5563', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  expText:     { color: '#9ca3af', fontSize: 12.5, lineHeight: 20 },
  resultBtns:  { gap: 8 },
  regenBtn: {
    backgroundColor: '#a855f7', borderRadius: 12,
    paddingVertical: 13, alignItems: 'center',
  },
  regenText:         { color: '#fff', fontSize: 14, fontWeight: '800' },
  backFromResult:    { backgroundColor: '#1f2937', borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  backFromResultText:{ color: '#9ca3af', fontSize: 13 },
});
