import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_API  = '@physics3d:apiKey';
const KEY_MODEL = '@physics3d:model';

const DEFAULT_MODEL = 'openai/gpt-4o';

// In-memory cache so synchronous getters always return the last value
let _apiKey = '';
let _model  = DEFAULT_MODEL;

// ── Persist ──────────────────────────────────────────────────────────────────
export async function saveApiKey(raw) {
  // Strip ALL whitespace, newlines, zero-width chars that break Authorization headers
  const clean = raw.replace(/\s/g, '').replace(/[​-‍﻿]/g, '');
  _apiKey = clean;
  await AsyncStorage.setItem(KEY_API, clean);
}

export async function saveModel(raw) {
  const clean = raw.trim();
  _model = clean || DEFAULT_MODEL;
  await AsyncStorage.setItem(KEY_MODEL, _model);
}

// ── Load on app start (call once from App.js) ────────────────────────────────
export async function loadSession() {
  const [key, model] = await Promise.all([
    AsyncStorage.getItem(KEY_API),
    AsyncStorage.getItem(KEY_MODEL),
  ]);
  _apiKey = key  ?? '';
  _model  = model ?? DEFAULT_MODEL;
}

// ── Synchronous getters used everywhere else ──────────────────────────────────
export const getApiKey = () => _apiKey;
export const getModel  = () => _model;
