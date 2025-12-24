// backend/models/Transaction.js

import mongoose from 'mongoose';

const TransactionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User' 
    },
    date: {
        type: Date,
        required: true,
    },
    description: {
        type: String,
        trim: true,
        required: true,
    },
    amount: { 
        type: Number,
        required: true,
    },
    category: {
        type: String,
        required: true,
        trim: true,
    },
    accountName: { 
        type: String,
        required: true,
        trim: true,
    }
}, {
    timestamps: true 
});

const Transaction = mongoose.model('Transaction', TransactionSchema);

export default Transaction;