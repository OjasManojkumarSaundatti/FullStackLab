// backend/routes/budgetRoutes.js

import express from 'express';
import { 
    getBudgets, 
    addBudget, 
    deleteBudget 
} from '../controllers/budgetController.js'; 
import auth from '../middleware/auth.js'; // Imports the function we just modified

const router = express.Router();

router.route('/')
    .get(auth, getBudgets)  
    .post(auth, addBudget); 

router.route('/:id')
    .delete(auth, deleteBudget); 

export default router;