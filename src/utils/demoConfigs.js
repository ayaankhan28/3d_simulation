// ─── Friction ────────────────────────────────────────────────────────────────
// Box slides when tan(angle) > friction_coefficient
export const FRICTION_SCENARIOS = [
  { id: 'f1', angle: 35, friction: 0.40, mass: 2.0 },  // tan=0.70 > 0.40 → slides
  { id: 'f2', angle: 25, friction: 0.65, mass: 3.0 },  // tan=0.47 < 0.65 → stays
  { id: 'f3', angle: 42, friction: 0.50, mass: 1.5 },  // tan=0.90 > 0.50 → slides
  { id: 'f4', angle: 18, friction: 0.40, mass: 2.5 },  // tan=0.32 < 0.40 → stays
  { id: 'f5', angle: 45, friction: 0.80, mass: 2.0 },  // tan=1.00 > 0.80 → slides
  { id: 'f6', angle: 30, friction: 0.70, mass: 1.0 },  // tan=0.58 < 0.70 → stays
];

export function frictionSlides(s) {
  return Math.tan(s.angle * Math.PI / 180) > s.friction;
}

// Option layout: A=slides, B=stays, C=partial, D=distractor
export function getFrictionOptions(slides) {
  return [
    { label: 'Slides all the way down',     isCorrect: slides  },
    { label: 'Stays completely in place',   isCorrect: !slides },
    { label: 'Slides a little, then stops', isCorrect: false   },
    { label: 'Tips over and falls off',     isCorrect: false   },
  ];
}

export function getFrictionExplanation(s) {
  const tan = Math.tan(s.angle * Math.PI / 180).toFixed(2);
  const slides = frictionSlides(s);
  if (slides) {
    return `The box slides because tan(${s.angle}°) ≈ ${tan} > μ = ${s.friction}.\n\nGravity along the slope (mg·sinθ = ${(s.mass*9.82*Math.sin(s.angle*Math.PI/180)).toFixed(1)} N) exceeds maximum static friction (μ·mg·cosθ = ${(s.friction*s.mass*9.82*Math.cos(s.angle*Math.PI/180)).toFixed(1)} N).`;
  }
  return `The box stays because tan(${s.angle}°) ≈ ${tan} < μ = ${s.friction}.\n\nStatic friction (μ·mg·cosθ = ${(s.friction*s.mass*9.82*Math.cos(s.angle*Math.PI/180)).toFixed(1)} N) is strong enough to balance gravity along the slope (mg·sinθ = ${(s.mass*9.82*Math.sin(s.angle*Math.PI/180)).toFixed(1)} N).`;
}

// ─── Pendulum ─────────────────────────────────────────────────────────────────
// Ball released from startAngle (degrees from vertical). No damping → same angle on other side.
export const PENDULUM_SCENARIOS = [
  { id: 'p1', length: 1.0, gravity: 9.82, mass: 1.0, planet: 'Earth', startAngle: 90 },
  { id: 'p2', length: 1.5, gravity: 1.62, mass: 1.0, planet: 'Moon',  startAngle: 90 },
  { id: 'p3', length: 0.7, gravity: 3.72, mass: 2.0, planet: 'Mars',  startAngle: 90 },
  { id: 'p4', length: 1.2, gravity: 9.82, mass: 0.5, planet: 'Earth', startAngle: 60 },
  { id: 'p5', length: 0.8, gravity: 9.82, mass: 3.0, planet: 'Earth', startAngle: 75 },
];

// Correct answer always index 2 (C)
export function getPendulumOptions(startAngle) {
  const a = startAngle;
  return [
    { label: `${Math.round(a * 0.30)}° — much less than start`,   isCorrect: false },
    { label: `${Math.round(a * 0.65)}° — slightly less than start`, isCorrect: false },
    { label: `${a}° — same height as release point`,               isCorrect: true  },
    { label: `${Math.min(150, a + 30)}° — higher than start`,      isCorrect: false },
  ];
}

export function getPendulumExplanation(s) {
  return `By conservation of energy, all gravitational PE converts to KE at the bottom, then back to PE on the other side. No energy is lost, so the ball rises to exactly ${s.startAngle}° — the same height — regardless of g = ${s.gravity} m/s² or mass = ${s.mass} kg.\n\nThis works on any planet!`;
}

// ─── Collision ────────────────────────────────────────────────────────────────
// Ball A at posA moves right at velA m/s.
// Ball B at posB moves left at velB m/s.
// Meeting point (center-to-center, ignoring radius for quiz): x = posA + velA * t
//   where t = (posB - posA) / (velA + velB)
// All scenarios use t = 2 s for clean numbers.
export const COLLISION_SCENARIOS = [
  { id: 'c1', posA: -4, velA: 1, posB: 4, velB: 3 },  // meet at x = -4 + 1×2 = -2  (A slow, B fast → near A)
  { id: 'c2', posA: -4, velA: 2, posB: 4, velB: 2 },  // meet at x = -4 + 2×2 =  0  (equal → midpoint)
  { id: 'c3', posA: -4, velA: 3, posB: 4, velB: 1 },  // meet at x = -4 + 3×2 =  2  (A fast → near B)
  { id: 'c4', posA: -6, velA: 3, posB: 6, velB: 3 },  // meet at x = -6 + 3×2 =  0  (equal, longer track)
];

export function collisionMeetX(s) {
  const t = (s.posB - s.posA) / (s.velA + s.velB);
  return Math.round(s.posA + s.velA * t);
}

// Options: wrong ones are midpoint, 25%, 75% of interval — correct always at index 1 (B)
export function getCollisionOptions(s) {
  const correct = collisionMeetX(s);
  const mid = Math.round((s.posA + s.posB) / 2);
  const near_a = Math.round(s.posA + (s.posB - s.posA) * 0.2);
  const near_b = Math.round(s.posA + (s.posB - s.posA) * 0.8);

  const wrongs = [mid, near_a, near_b].filter(x => x !== correct);
  return [
    { label: `x = ${wrongs[0]} m`,  isCorrect: false },
    { label: `x = ${correct} m`,    isCorrect: true  },
    { label: `x = ${wrongs[1]} m`,  isCorrect: false },
    { label: `x = ${wrongs[2] ?? correct + 1} m`, isCorrect: false },
  ];
}

export function getCollisionExplanation(s) {
  const t = (s.posB - s.posA) / (s.velA + s.velB);
  const meet = collisionMeetX(s);
  return `Ball A travels ${s.velA} m/s right, Ball B travels ${s.velB} m/s left. Their closing speed is ${s.velA} + ${s.velB} = ${s.velA + s.velB} m/s. The gap is ${s.posB - s.posA} m.\n\nTime to meet = ${s.posB - s.posA} ÷ ${s.velA + s.velB} = ${t.toFixed(1)} s\nCollision point = ${s.posA} + ${s.velA} × ${t.toFixed(1)} = ${meet} m\n\nAfter collision (elastic, equal mass): the balls swap velocities!`;
}
