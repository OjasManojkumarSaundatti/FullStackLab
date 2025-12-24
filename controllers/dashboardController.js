import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import Goal from '../models/Goal.js';

export const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user.id;
        const now = new Date();
        const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));

        // 1. Total Spending (Last 30 Days)
        const transactions = await Transaction.find({
            userId,
            amount: { $lt: 0 },
            date: { $gte: thirtyDaysAgo }
        });
        const totalSpending = transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

        // 2. Budget Left This Month
        const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const currentMonthSpending = await Transaction.find({
            userId,
            amount: { $lt: 0 },
            date: { $gte: startOfMonth }
        });
        const totalSpentMonth = currentMonthSpending.reduce((sum, t) => sum + Math.abs(t.amount), 0);
        
        const budgets = await Budget.find({ userId });
        const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
        const budgetLeft = Math.max(0, totalBudgetLimit - totalSpentMonth);

        // 3. Savings Goal Progress (Average % of all goals)
        const goals = await Goal.find({ user: userId });
        const totalProgress = goals.length > 0 
            ? goals.reduce((sum, g) => sum + (g.currentAmount / g.targetAmount), 0) / goals.length 
            : 0;

        // 4. Uncategorized Transactions
        const uncategorizedCount = await Transaction.countDocuments({
            userId,
            category: 'Other'
        });

        res.json({
            budgetLeft: budgetLeft.toFixed(2),
            totalSpending: totalSpending.toFixed(2),
            goalProgress: (totalProgress * 100).toFixed(0),
            uncategorizedCount
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error fetching dashboard stats' });
    }
};