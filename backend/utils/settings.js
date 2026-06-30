/**
 * settings.js — in-memory cache for system settings (UC009).
 *
 * Settings live in a single Mongo document, but the grade/risk functions that
 * consume them are synchronous and called very frequently. So we load the
 * settings into an in-memory cache once at startup and refresh it whenever the
 * admin saves changes. Consumers read from the cache (no async, no DB hit).
 */

const Settings = require('../models/Settings');

const DEFAULTS = {
  gradeScale: [
    { grade: 'A+', min: 90, gpa: 4.00 },
    { grade: 'A',  min: 80, gpa: 4.00 },
    { grade: 'A-', min: 75, gpa: 3.67 },
    { grade: 'B+', min: 70, gpa: 3.33 },
    { grade: 'B',  min: 65, gpa: 3.00 },
    { grade: 'B-', min: 60, gpa: 2.67 },
    { grade: 'C+', min: 55, gpa: 2.33 },
    { grade: 'C',  min: 50, gpa: 2.00 },
    { grade: 'D',  min: 45, gpa: 1.00 },
    { grade: 'E',  min: 0,  gpa: 0.00 }
  ],
  riskThresholds: { mediumRiskMin: 33, highRiskMin: 66 }
};

let cache = JSON.parse(JSON.stringify(DEFAULTS));

// Load settings from DB into cache (creates the doc with defaults if missing)
async function loadSettings() {
  let doc = await Settings.findOne();
  if (!doc) doc = await Settings.create(DEFAULTS);
  cache = doc.toObject();
  return cache;
}

function getSettings() {
  return cache;
}

// Grade scale, always sorted by min descending so the first match wins
function getGradeScale() {
  const scale = (cache.gradeScale && cache.gradeScale.length) ? cache.gradeScale : DEFAULTS.gradeScale;
  return [...scale].sort((a, b) => b.min - a.min);
}

function getRiskThresholds() {
  return cache.riskThresholds || DEFAULTS.riskThresholds;
}

function setCache(doc) {
  cache = doc;
}

module.exports = { DEFAULTS, loadSettings, getSettings, getGradeScale, getRiskThresholds, setCache };
