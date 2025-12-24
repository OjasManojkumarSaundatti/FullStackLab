// backend/models/Budget.js (CORRECTED)

import mongoose from 'mongoose';

const BudgetSchema = new mongoose.Schema({
    // CRITICAL: Links the budget to the user
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User' 
    },
    name: {
        type: String,
        required: true,
        trim: true,
    }, // <--- FIX 1: ADDED MISSING COMMA HERE
    category: {
        type: String,
        required: true,
        trim: true,
    },
    limit: { 
        type: Number,
        required: true,
        min: 1
    },
    // The time frame for the budget (e.g., Monthly, Weekly)
    period: {
        type: String,
        enum: ['Monthly', 'Weekly', 'Annual'],
        default: 'Monthly',
    },
    // Budget tracking starts from this date
    startDate: {
        type: Date,
        default: Date.now,
    }
}, { // <--- FIX 2: MOVED TIMESTAMP OPTION HERE, OUTSIDE THE FIELDS, BUT INSIDE THE SCHEMA CALL
    timestamps: true 
});

const Budget = mongoose.model('Budget', BudgetSchema);

export default Budget;