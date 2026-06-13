import { getApiKey, getModel } from './sessionStore';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ─── System prompt ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are a physics simulation designer for an educational mobile app.
The app renders 3 scene types in real 3D. Your job: read the user's problem and output ONE JSON object describing the scene, the quiz question, 4 options (exactly one correct), and an explanation.

═══ SUPPORTED SCENE TYPES ═══

1. type "friction"
   A coloured box rests on a tilted ramp. Physics: box slides when tan(angle_deg × π/180) > friction_coeff.
   scenario keys: { angle: 15–65, friction: 0.05–0.95, mass: 0.5–10 }

2. type "pendulum"
   A ball hangs from a fixed pivot and is released from startAngle degrees from vertical.
   With no damping, energy conservation guarantees it returns to the SAME angle on the other side.
   scenario keys: { length: 0.3–2.5, gravity: 0.5–20, mass: 0.1–5, planet: "string", startAngle: 15–90 }

3. type "collision"
   Two equal-mass balls roll toward each other on a flat track.
   Ball A starts at posA moving right at velA m/s; Ball B starts at posB moving left at velB m/s.
   Meeting point x = posA + velA × t, where t = (posB − posA) / (velA + velB).
   After elastic collision, balls swap velocities.
   scenario keys: { posA: −8 to −2, velA: 1–5, posB: 2–8, velB: 1–5 }

═══ REQUIRED OUTPUT (JSON only — NO markdown, NO extra text) ═══

{
  "type": "<friction|pendulum|collision>",
  "title": "<≤45 chars>",
  "scenario": { /* keys as above */ },
  "values": [
    { "label": "<≤8 CAPS>", "value": "<display string>", "unit": "<unit or ''>" },
    { "label": "...", "value": "...", "unit": "..." },
    { "label": "...", "value": "...", "unit": "..." },
    { "label": "...", "value": "...", "unit": "..." }
  ],
  "question": "<clear question for the student, ≤160 chars>",
  "options": [
    { "label": "<option A>", "isCorrect": false },
    { "label": "<option B>", "isCorrect": false },
    { "label": "<option C>", "isCorrect": true  },
    { "label": "<option D>", "isCorrect": false }
  ],
  "explanation": "<2–4 sentences, include the key formula and computed numbers>"
}

═══ PHYSICS RULES (verify before outputting) ═══
• friction  → slides if tan(angle×π/180) > friction; stays otherwise
• pendulum  → correct max angle = startAngle (same height, energy conserved)
• collision → meeting x = posA + velA × (posB−posA)/(velA+velB), round to nearest integer
• Exactly ONE option must be isCorrect: true
• Make the three wrong options plausible but physically wrong
• Round scenario numbers to 1–2 decimal places for clarity
• If the user asks something that doesn't fit exactly, map to the closest type and note it in the title`;

// ─── XHR-based POST (more reliable than fetch in React Native / Expo Go) ───────
function xhrPost(url, headers, bodyStr, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.timeout = timeoutMs;
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return;
      resolve({
        ok:     xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        text:   () => Promise.resolve(xhr.responseText),
        json:   () => Promise.resolve(JSON.parse(xhr.responseText)),
      });
    };
    xhr.onerror   = () => reject(new Error('Network request failed (XHR onerror)'));
    xhr.ontimeout = () => reject(new Error(`Request timed out after ${timeoutMs / 1000}s`));
    xhr.send(bodyStr);
  });
}

// ─── Generate config from user prompt ──────────────────────────────────────────
export async function generateDemoConfig(userPrompt) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('No API key set. Tap ⚙ Settings to enter your OpenRouter key.');

  const model = getModel();

  const body = JSON.stringify({
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: userPrompt    },
    ],
    temperature: 0.15,
    max_tokens:  1000,
  });

  let res;
  try {
    res = await xhrPost(
      OPENROUTER_URL,
      {
        'Authorization': 'Bearer ' + apiKey,
        'HTTP-Referer':  'https://physics3d.education',
        'X-Title':       'Physics 3D Education',
        'Content-Type':  'application/json',
      },
      body
    );
  } catch (err) {
    throw new Error('Network error — ' + err.message);
  }

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    const keyHint = apiKey.length > 8
      ? 'key=' + apiKey.slice(0, 6) + '…' + apiKey.slice(-3) + ' (' + apiKey.length + ' chars)'
      : 'key empty or too short (' + apiKey.length + ' chars)';
    throw new Error('OpenRouter ' + res.status + ' — ' + txt.slice(0, 200) + '\n\n[' + keyHint + ', model=' + model + ']');
  }

  const data = await res.json();
  const raw  = data.choices?.[0]?.message?.content ?? '';
  if (!raw) throw new Error('Model returned an empty response.');

  // Strip accidental markdown fences
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  let config;
  try {
    config = JSON.parse(cleaned);
  } catch {
    throw new Error(`Could not parse model output as JSON.\n\nRaw output:\n${raw.slice(0, 300)}`);
  }

  // Structural validation
  const VALID_TYPES = ['friction', 'pendulum', 'collision'];
  if (!VALID_TYPES.includes(config.type))
    throw new Error(`Unrecognised scene type "${config.type}". Expected one of: ${VALID_TYPES.join(', ')}.`);
  if (!config.scenario)
    throw new Error('Config missing "scenario" object.');
  if (!Array.isArray(config.options) || config.options.length !== 4)
    throw new Error('Config "options" must be an array of exactly 4 items.');
  const correctCount = config.options.filter(o => o.isCorrect === true).length;
  if (correctCount !== 1)
    throw new Error(`Config must have exactly 1 correct option, found ${correctCount}.`);

  // Stamp unique id so React remounts the GLView
  config.scenario.id = `llm_${Date.now()}`;
  return config;
}
