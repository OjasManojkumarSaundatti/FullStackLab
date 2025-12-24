import express from 'express';
import { getSettings, updateSettings } from '../controllers/settingsController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/settings
// @desc    Get user settings
// @access  Private
router.get('/', auth, getSettings);

// @route   PUT /api/settings
// @desc    Update user settings
// @access  Private
router.put('/', auth, updateSettings);

export default router;
