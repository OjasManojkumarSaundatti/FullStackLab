import express from 'express';
import { updateUserProfile, authUser, registerUser, updateUserPassword } from '../controllers/userController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Route to register a new user
router.post('/register', registerUser);

// Route to authenticate user
router.post('/login', authUser);

// Route to update user profile
router.put('/profile', auth, updateUserProfile);

// Route to update password
router.put('/password', auth, updateUserPassword);

export default router;