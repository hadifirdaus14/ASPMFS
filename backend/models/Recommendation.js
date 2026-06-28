const mongoose = require('mongoose');

/**
 * Caches a student's generated study recommendation (UC002) so it stays
 * stable across visits. It is only regenerated when the `signature` — a
 * fingerprint of the student's current marks — changes.
 */
const RecommendationSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Fingerprint of the marks the recommendation was generated from
  signature: {
    type: String,
    required: true
  },
  // The cached recommendation payload (overallSummary, focusAreas, etc.)
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Recommendation', RecommendationSchema);
