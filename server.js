import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';

// --- 1. Load environment variables IMMEDIATELY ---
dotenv.config();

// --- 2. Import all Routers ---
import transactionRoutes from './routes/transactionRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import goalRoutes from './routes/goalRoutes.js'; 
import dashboardRoutes from './routes/dashboardRoutes.js'; // NEW: Import for Dashboard stats
import userRoutes from './routes/userRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

const app = express();

// --- 3. Database Connection Logic ---
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connection successful!');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        process.exit(1);
    }
};

connectDB();

// --- 4. MIDDLEWARE ---
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true,
}));

app.use(express.json());

// --- 5. ROUTES ---

// Health check route
app.get('/', (req, res) => {
    res.send('Finance API Running!');
});

// Mount specialized routers
app.use('/api/users', userRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/dashboard', dashboardRoutes); // NEW: Mounted Dashboard endpoint
app.use('/api/settings', settingsRoutes);

// --- 6. ERROR HANDLING ---

// 404 Handler
app.use((req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);
});

// General Error Handler
app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({
        msg: err.message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
});

// --- 7. SERVER LISTEN ---

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});