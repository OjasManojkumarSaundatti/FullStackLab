import express from 'express';
import { getGoals, addGoal, updateGoal, deleteGoal } from '../controllers/goalController.js';
import auth from '../middleware/auth.js'; 

const router = express.Router();

// Routes for /api/goals
router.route('/')
    .get(auth, getGoals)
    .post(auth, addGoal);

// Routes for /api/goals/:id
router.route('/:id')
    .put(auth, updateGoal)
    .patch(auth, updateGoal) 
    .delete(auth, deleteGoal);

export default router;