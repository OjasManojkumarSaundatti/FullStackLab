// backend/controllers/budgetController.js

import Budget from '../models/Budget.js';

/**
 * @desc    Get all budgets for the authenticated user
 * @route   GET /api/budgets
 * @access  Private
 */
export const getBudgets = async (req, res) => {
    try {
        // Filter by the authenticated user's ID
        const budgets = await Budget.find({ userId: req.user.id }).sort({ category: 1 });
        res.status(200).json(budgets);
    } catch (err) {
        console.error("Error fetching budgets:", err.message);
        res.status(500).json({ msg: 'Server Error fetching budgets' });
    }
};

/**
 * @desc    Add a new budget or Update an existing one
 * @route   POST /api/budgets
 * @access  Private
 */
export const addBudget = async (req, res) => {
    // Ensure all fields are destructured from the body
    const { name, category, limit, period, _id } = req.body;
    const parsedLimit = parseFloat(limit);

    // Validate essential fields (including limit being a positive number)
    if (!name || !category || !parsedLimit || !period || parsedLimit < 1) {
        return res.status(400).json({ msg: 'Please enter a valid name, category, period, and a limit greater than 0.' });
    }
    
    try {
        
        // Check if _id is provided and is a valid value (not "undefined" or "null" strings)
        if (_id && _id !== 'undefined' && _id !== 'null') {
            // --- 1. UPDATE Logic (If _id is present) ---
            let existingBudget = await Budget.findById(_id);

            // Check authorization and existence
            if (!existingBudget || existingBudget.userId.toString() !== req.user.id) {
                return res.status(404).json({ msg: 'Budget not found or not authorized to update.' });
            }

            // Update allowed fields (name and category are typically immutable once set)
            existingBudget.limit = parsedLimit;
            existingBudget.period = period;
            existingBudget.name = name;
            existingBudget.category = category;
            const updatedBudget = await existingBudget.save();
            return res.status(200).json(updatedBudget);
        } 
        
        // --- 2. CREATE New Budget Logic (If _id is NOT present) ---
        const newBudget = new Budget({
            userId: req.user.id, 
            name, 
            category,
            limit: parsedLimit,
            period,
        });

        const budget = await newBudget.save();
        return res.status(201).json(budget); // Explicitly return
        
    } catch (err) {
        console.error("Error saving budget:", err.message);
        
        // Catch Mongoose validation errors (e.g., enum failure, schema mismatch)
        if (err.name === 'ValidationError') {
             return res.status(400).json({ msg: err.message });
        }
        res.status(500).json({ msg: 'Server Error adding/updating budget' });
    }
};

/**
 * @desc    Delete a specific budget
 * @route   DELETE /api/budgets/:id
 * @access  Private
 */
export const deleteBudget = async (req, res) => {
    try {
        const budgetId = req.params.id;
        const budget = await Budget.findById(budgetId);

        if (!budget) {
            return res.status(404).json({ msg: 'Budget not found' });
        }

        // Authorization check: Ensure the budget belongs to the user
        if (budget.userId.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized to delete this budget' });
        }

        await Budget.deleteOne({ _id: budgetId });
        res.json({ msg: 'Budget removed' });

    } catch (err) {
        console.error("Error deleting budget:", err.message);
        res.status(500).json({ msg: 'Server Error deleting budget' });
    }
};