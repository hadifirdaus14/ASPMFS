const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');
const { protect } = require('../middleware/authMiddleware');
const { getSettings, setCache, DEFAULTS } = require('../utils/settings');

// @route   GET /api/settings
// @desc    UC009: Get current system settings (Admin)
router.get('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Only admins can view system settings' });
    }
    res.json(getSettings());
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   PUT /api/settings
// @desc    UC009: Update system settings (Admin)
//          body: { gradeScale?, riskThresholds? }
router.put('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Only admins can update system settings' });
    }

    const { gradeScale, riskThresholds } = req.body;

    // --- Validation ---
    if (gradeScale !== undefined) {
      if (!Array.isArray(gradeScale) || gradeScale.length === 0) {
        return res.status(400).json({ message: 'Grade scale must be a non-empty list.' });
      }
      for (const t of gradeScale) {
        if (!t.grade || t.grade.toString().trim() === '') {
          return res.status(400).json({ message: 'Each grade tier needs a label.' });
        }
        if (isNaN(Number(t.min)) || Number(t.min) < 0 || Number(t.min) > 100) {
          return res.status(400).json({ message: 'Each grade minimum must be between 0 and 100.' });
        }
        if (isNaN(Number(t.gpa)) || Number(t.gpa) < 0 || Number(t.gpa) > 4) {
          return res.status(400).json({ message: 'Each GPA must be between 0 and 4.' });
        }
      }
    }

    if (riskThresholds !== undefined) {
      const med = Number(riskThresholds.mediumRiskMin);
      const high = Number(riskThresholds.highRiskMin);
      if (isNaN(med) || isNaN(high) || med < 0 || high > 100) {
        return res.status(400).json({ message: 'Risk cutoffs must be between 0 and 100.' });
      }
      if (med >= high) {
        return res.status(400).json({ message: 'Medium-risk cutoff must be lower than the high-risk cutoff.' });
      }
    }

    // --- Save (single document) ---
    let doc = await Settings.findOne();
    if (!doc) doc = new Settings(DEFAULTS);

    if (gradeScale !== undefined) {
      doc.gradeScale = gradeScale.map(t => ({ grade: t.grade.toString().trim(), min: Number(t.min), gpa: Number(t.gpa) }));
    }
    if (riskThresholds !== undefined) {
      doc.riskThresholds = { mediumRiskMin: Number(riskThresholds.mediumRiskMin), highRiskMin: Number(riskThresholds.highRiskMin) };
    }

    await doc.save();
    setCache(doc.toObject()); // refresh the in-memory cache immediately

    res.json({ message: 'Settings updated successfully', settings: doc.toObject() });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;
