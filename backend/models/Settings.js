const mongoose = require('mongoose');

/**
 * System-wide configuration (UC009: Configure System Setting).
 * Stored as a single document (singleton). Admin-editable.
 */
const SettingsSchema = new mongoose.Schema({
  // Grade scale: each tier applies when percentage >= min
  gradeScale: [{
    grade: { type: String, required: true },
    min: { type: Number, required: true },
    gpa: { type: Number, required: true }
  }],
  // Predicted fail-probability cutoffs (in %) for the risk model
  riskThresholds: {
    mediumRiskMin: { type: Number, default: 33 },
    highRiskMin: { type: Number, default: 66 }
  }
}, { timestamps: true });

module.exports = mongoose.model('Settings', SettingsSchema);
