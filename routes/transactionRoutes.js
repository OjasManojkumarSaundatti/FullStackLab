// backend/routes/transactionRoutes.js

import express from 'express';
// Import all controller functions
import { 
    getTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction
} from '../controllers/transactionController.js'; 

// --- CRUCIAL FIX: Import middleware using CommonJS syntax ---
// This imports the entire module export function
import auth from '../middleware/auth.js'; 

const router = express.Router();

// The middleware is inserted as the second argument (auth) to protect the route
router.route('/')
    // @route GET /api/transactions - Fetch all transactions for the authenticated user
    .get(auth, getTransactions) 
    // @route POST /api/transactions - Add a new transaction (links to req.user.id)
    .post(auth, addTransaction); 

router.route('/:id')
    // @route PUT /api/transactions/:id - Update a specific transaction
    .put(auth, updateTransaction)
    // @route DELETE /api/transactions/:id - Delete a specific transaction
    .delete(auth, deleteTransaction);

export default router;