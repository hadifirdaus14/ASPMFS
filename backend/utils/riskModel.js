/**
 * riskModel.js
 * --------------------------------------------------------------------------
 * Predictive "At-Risk Student" model (UC: Predict Risk Student).
 *
 * This is a real, trained machine-learning classifier — a Logistic Regression
 * fit with batch gradient descent. Because the system has no historical
 * pass/fail dataset yet, the model is trained on SYNTHETIC students that are
 * generated from realistic academic rules (plus noise). Once enough real
 * graded data accumulates, the same training function can be pointed at the
 * real records instead.
 *
 * Per student we use 5 behavioural features (all scaled to roughly [0,1] or
 * [-1,1]) and predict P(fail) — the probability the student fails the subject.
 *
 *   f0  avgScorePct     average (score / maxScore) over graded work   0..1
 *   f1  completionRate  graded tasks / total tasks (missed work)      0..1
 *   f2  currentPct      current weighted standing                     0..1
 *   f3  trend           recent-vs-early performance slope            -1..1
 *   f4  failRate        fraction of graded tasks scored below 50%     0..1
 * --------------------------------------------------------------------------
 */

const { getRiskThresholds } = require('./settings');

const FEATURE_KEYS = ['avgScorePct', 'completionRate', 'currentPct', 'trend', 'failRate'];

// Human-readable explanation for each feature when it pushes risk UP.
const FACTOR_LABELS = {
  avgScorePct: 'Low average scores',
  completionRate: 'Missing / incomplete submissions',
  currentPct: 'Low current standing',
  trend: 'Declining performance trend',
  failRate: 'Multiple failing assessments'
};

// ---- Deterministic PRNG (mulberry32) so training is reproducible -----------
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// ---- 1. Generate synthetic labelled training data --------------------------
function generateSyntheticData(n, rng) {
  const X = [];
  const y = [];

  for (let i = 0; i < n; i++) {
    const avgScorePct = rng();
    const completionRate = rng();
    const currentPct = clamp(avgScorePct + (rng() - 0.5) * 0.3, 0, 1);
    const trend = (rng() - 0.5) * 2; // -1 .. 1
    const failRate = clamp(1 - avgScorePct + (rng() - 0.5) * 0.3, 0, 1);

    // "Ground truth" rule that the model has to learn (non-linear combination).
    const risky =
      (avgScorePct < 0.5 && completionRate < 0.75) ||
      (currentPct < 0.45) ||
      (trend < -0.3 && avgScorePct < 0.6) ||
      (failRate > 0.5 && completionRate < 0.8);

    // Add ~10% label noise so the classifier must generalise, not memorise.
    const baseProb = risky ? 0.9 : 0.1;
    const label = rng() < baseProb ? 1 : 0;

    X.push([avgScorePct, completionRate, currentPct, trend, failRate]);
    y.push(label);
  }
  return { X, y };
}

// ---- 2. Feature standardisation (z-score) ----------------------------------
function computeScaler(X) {
  const cols = X[0].length;
  const mean = new Array(cols).fill(0);
  const std = new Array(cols).fill(0);

  X.forEach(row => row.forEach((v, j) => { mean[j] += v; }));
  mean.forEach((_, j) => { mean[j] /= X.length; });

  X.forEach(row => row.forEach((v, j) => { std[j] += (v - mean[j]) ** 2; }));
  std.forEach((_, j) => { std[j] = Math.sqrt(std[j] / X.length) || 1; });

  return { mean, std };
}

const scaleRow = (row, scaler) => row.map((v, j) => (v - scaler.mean[j]) / scaler.std[j]);

// ---- 3. Train logistic regression via gradient descent ---------------------
function trainLogisticRegression(X, y, { lr = 0.3, epochs = 600 } = {}) {
  const m = X.length;
  const cols = X[0].length;
  let w = new Array(cols).fill(0);
  let b = 0;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array(cols).fill(0);
    let gradB = 0;

    for (let i = 0; i < m; i++) {
      const z = X[i].reduce((acc, xj, j) => acc + xj * w[j], b);
      const pred = sigmoid(z);
      const err = pred - y[i];
      for (let j = 0; j < cols; j++) gradW[j] += err * X[i][j];
      gradB += err;
    }

    for (let j = 0; j < cols; j++) w[j] -= (lr * gradW[j]) / m;
    b -= (lr * gradB) / m;
  }
  return { w, b };
}

// ---- Module singleton: train once on first require -------------------------
let MODEL = null;

function getModel() {
  if (MODEL) return MODEL;

  const rng = makeRng(42); // fixed seed -> stable, reproducible model
  const { X, y } = generateSyntheticData(800, rng);
  const scaler = computeScaler(X);
  const Xs = X.map(row => scaleRow(row, scaler));
  const { w, b } = trainLogisticRegression(Xs, y);

  // Quick training accuracy (handy for logs / FYP report)
  let correct = 0;
  for (let i = 0; i < Xs.length; i++) {
    const p = sigmoid(Xs[i].reduce((acc, xj, j) => acc + xj * w[j], b));
    if ((p >= 0.5 ? 1 : 0) === y[i]) correct++;
  }

  MODEL = { w, b, scaler, trainingAccuracy: correct / Xs.length };
  return MODEL;
}

// ---- 4. Predict risk for a single student ----------------------------------
/**
 * @param {Object} features { avgScorePct, completionRate, currentPct, trend, failRate }
 * @returns {Object} { probability, riskLevel, score, factors[] }
 */
function predictRisk(features) {
  const model = getModel();
  const raw = FEATURE_KEYS.map(k => features[k] ?? 0);
  const scaled = scaleRow(raw, model.scaler);

  const z = scaled.reduce((acc, xj, j) => acc + xj * model.w[j], model.b);
  const probability = sigmoid(z);

  // Risk-level cutoffs are admin-configurable (UC009), expressed as percentages
  const { mediumRiskMin, highRiskMin } = getRiskThresholds();
  const probPct = probability * 100;
  let riskLevel = 'Low';
  if (probPct >= highRiskMin) riskLevel = 'High';
  else if (probPct >= mediumRiskMin) riskLevel = 'Medium';

  // Contributing factors = features whose scaled value * weight pushes risk UP.
  const factors = FEATURE_KEYS
    .map((k, j) => ({ key: k, contribution: scaled[j] * model.w[j] }))
    .filter(f => f.contribution > 0.05)
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map(f => FACTOR_LABELS[f.key]);

  return {
    probability: Math.round(probability * 100), // 0..100 (%)
    riskLevel,
    factors
  };
}

// ---- 5. Build the feature vector from a student's real records --------------
/**
 * @param {Array}  studentSubs  graded submissions for ONE student in a subject
 *                              (each has .score, .maxScore, .createdAt, .assessment)
 * @param {Number} totalAssessments  total assessments that exist in the subject
 * @param {Number} currentPercentage current weighted standing (0..100)
 */
function buildFeatures(studentSubs, totalAssessments, currentPercentage) {
  if (!studentSubs || studentSubs.length === 0) return null;

  const pcts = studentSubs.map(s => clamp((s.score || 0) / (s.maxScore || 100), 0, 1));
  const avgScorePct = pcts.reduce((a, b) => a + b, 0) / pcts.length;
  const completionRate = totalAssessments > 0 ? clamp(studentSubs.length / totalAssessments, 0, 1) : 0;
  const failRate = pcts.filter(p => p < 0.5).length / pcts.length;

  // Trend: compare the earlier half of attempts to the later half (time-ordered)
  let trend = 0;
  if (studentSubs.length >= 2) {
    const ordered = [...studentSubs]
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map(s => clamp((s.score || 0) / (s.maxScore || 100), 0, 1));
    const half = Math.floor(ordered.length / 2);
    const firstAvg = ordered.slice(0, half).reduce((a, b) => a + b, 0) / (half || 1);
    const secondAvg = ordered.slice(half).reduce((a, b) => a + b, 0) / (ordered.length - half);
    trend = clamp(secondAvg - firstAvg, -1, 1);
  }

  return {
    avgScorePct,
    completionRate,
    currentPct: clamp(currentPercentage / 100, 0, 1),
    trend,
    failRate
  };
}

module.exports = {
  predictRisk,
  buildFeatures,
  getModel, // exposes trainingAccuracy etc. if needed
  FACTOR_LABELS
};
