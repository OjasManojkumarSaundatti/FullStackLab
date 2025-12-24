// NOTE: This file assumes you are using Node.js modules (ESM) syntax 
//       based on the 'type': 'module' setting.

import Transaction from '../models/Transaction.js';

// @desc    Get all transactions for the authenticated user
// @route   GET /api/transactions
// @access  Private
export const getTransactions = async (req, res) => {
    try {
        // Find transactions where the stored userId matches the authenticated user's ID.
        const transactions = await Transaction.find({ userId: req.user.id }).sort({ date: -1 });
        res.status(200).json(transactions);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error fetching transactions' });
    }
};

// @desc    Add a new transaction
// @route   POST /api/transactions
// @access  Private
export const addTransaction = async (req, res) => {
    // Destructure fields from the request body
    const { date, description, amount, category, accountName } = req.body;

    try {
        const newTransaction = new Transaction({
            // Store the authenticated user's ID
            userId: req.user.id, 
            date,
            description,
            amount,
            category,
            accountName
        });

        const transaction = await newTransaction.save();
        res.status(201).json(transaction);
    } catch (err) {
        console.error(err.message);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ msg: err.message });
        }
        res.status(500).json({ msg: 'Server Error adding transaction' });
    }
};

// @desc    Update a specific transaction
// @route   PUT /api/transactions/:id
// @access  Private
export const updateTransaction = async (req, res) => {
    const transactionId = req.params.id;

    try {
        let transaction = await Transaction.findById(transactionId);

        if (!transaction) {
            return res.status(404).json({ msg: 'Transaction not found' });
        }

        // --- CRITICAL Authorization check: Ensure transaction belongs to user ---
        // Converts the Mongoose ObjectId to a string for comparison
        if (transaction.userId.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        // Use findByIdAndUpdate to update the document
        const updatedTransaction = await Transaction.findByIdAndUpdate(
            transactionId,
            { $set: req.body }, // Use the entire body to update fields
            { new: true, runValidators: true } // Returns the updated document and runs model validation
        );
        
        res.json(updatedTransaction);

    } catch (err) {
        console.error(err.message);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ msg: err.message });
        }
        res.status(500).json({ msg: 'Server Error updating transaction' });
    }
};


// @desc    Delete a specific transaction
// @route   DELETE /api/transactions/:id
// @access  Private
export const deleteTransaction = async (req, res) => {
    try {
        const transactionId = req.params.id;
        const transaction = await Transaction.findById(transactionId);

        if (!transaction) {
            return res.status(404).json({ msg: 'Transaction not found' });
        }

        // --- CRITICAL Authorization check: Ensure transaction belongs to user ---
        if (transaction.userId.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        // Use deleteOne or findByIdAndDelete
        await Transaction.deleteOne({ _id: transactionId });

        res.json({ msg: 'Transaction successfully removed' });

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error deleting transaction' });
    }
};