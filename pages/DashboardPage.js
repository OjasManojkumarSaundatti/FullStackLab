import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../AuthContext';
import '../styles.css';
import { 
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    PieChart, Pie, Cell, Legend 
} from 'recharts';

const DashboardPage = () => {
    const { user, isAuthenticated } = useAuth();
    const [dashboardData, setDashboardData] = useState({
        transactions: [],
        budgets: [],
        goals: []
    });
    const [loading, setLoading] = useState(true);
    const [timePeriod, setTimePeriod] = useState('Monthly');

    useEffect(() => {
        const fetchData = async () => {
            if (!isAuthenticated) return;
            try {
                const headers = { 'x-auth-token': user.token };
                const [transRes, budgetRes, goalRes] = await Promise.all([
                    fetch('http://localhost:5000/api/transactions', { headers }),
                    fetch('http://localhost:5000/api/budgets', { headers }),
                    fetch('http://localhost:5000/api/goals', { headers })
                ]);

                const transactions = await transRes.json();
                const budgets = await budgetRes.json();
                const goals = await goalRes.json();

                setDashboardData({
                    transactions: Array.isArray(transactions) ? transactions : [],
                    budgets: Array.isArray(budgets) ? budgets : [],
                    goals: Array.isArray(goals) ? goals : []
                });
            } catch (err) {
                console.error("Error loading dashboard data", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [user, isAuthenticated]);

    const dashboardStats = useMemo(() => {
        if (loading) return { summaryStats: {}, spendingTrend: [], budgetStatus: [], insights: [] };

        const { transactions, budgets, goals } = dashboardData;
        const now = new Date();
        
        // 1. Determine Date Range based on timePeriod
        let startDate, endDate;
        if (timePeriod === 'Weekly') {
            const day = now.getDay(); // 0 (Sun) to 6 (Sat)
            startDate = new Date(now);
            startDate.setDate(now.getDate() - day);
            startDate.setHours(0, 0, 0, 0);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
            endDate.setHours(23, 59, 59, 999);
        } else if (timePeriod === 'Monthly') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        } else { // Annual
            startDate = new Date(now.getFullYear(), 0, 1);
            endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
        }

        // 2. Filter Transactions
        const transactionsInPeriod = transactions.filter(t => {
            const d = new Date(t.date);
            return d >= startDate && d <= endDate;
        });
        
        const expenses = transactionsInPeriod.filter(t => t.amount < 0);
        const income = transactionsInPeriod.filter(t => t.amount > 0);

        const totalSpent = expenses.reduce((acc, t) => acc + Math.abs(t.amount), 0);
        const totalIncome = income.reduce((acc, t) => acc + t.amount, 0);

        // 3. Normalize Budgets to selected period
        const normalizeLimit = (limit, period) => {
            let annual = limit;
            if (period === 'Weekly') annual = limit * 52;
            else if (period === 'Monthly') annual = limit * 12;
            
            if (timePeriod === 'Weekly') return annual / 52;
            if (timePeriod === 'Monthly') return annual / 12;
            return annual;
        };

        const totalBudgetLimit = budgets.reduce((acc, b) => acc + normalizeLimit(b.limit, b.period), 0);
        const budgetLeft = Math.max(0, totalBudgetLimit - totalSpent);
        
        const goalProgress = goals.length > 0 
            ? (goals.reduce((acc, g) => acc + (g.currentAmount / g.targetAmount), 0) / goals.length * 100).toFixed(0) 
            : 0;

        // 4. Spending Trend
        let trendData = [];
        if (timePeriod === 'Annual') {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const monthMap = new Array(12).fill(0);
            expenses.forEach(t => {
                monthMap[new Date(t.date).getMonth()] += Math.abs(t.amount);
            });
            trendData = months.map((m, i) => ({ date: m, amount: monthMap[i] }));
        } else {
            const days = [];
            const d = new Date(startDate);
            while (d <= endDate) {
                days.push(new Date(d));
                d.setDate(d.getDate() + 1);
            }
            trendData = days.map(day => {
                const dateStr = day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                const daySpent = expenses.reduce((sum, t) => {
                    const tDate = new Date(t.date);
                    return (tDate.getDate() === day.getDate() && tDate.getMonth() === day.getMonth() && tDate.getFullYear() === day.getFullYear()) 
                        ? sum + Math.abs(t.amount) : sum;
                }, 0);
                return { date: dateStr, amount: daySpent };
            });
        }

        // 5. Budget Status for Charts
        const budgetStatus = budgets.map(b => {
            const spent = expenses
                .filter(t => t.category === b.category)
                .reduce((acc, t) => acc + Math.abs(t.amount), 0);
            return { name: b.name, limit: parseInt(normalizeLimit(b.limit, b.period)), spent };
        });

        // 6. Generate Insights
        const insights = [];
        if (totalSpent > totalBudgetLimit && totalBudgetLimit > 0) insights.push(`⚠️ You have exceeded your total ${timePeriod.toLowerCase()} budget!`);
        else if (totalSpent > totalBudgetLimit * 0.85) insights.push(`⚠️ You are nearing your total ${timePeriod.toLowerCase()} budget limit.`);
        
        if (totalSpent > totalIncome && totalIncome > 0) insights.push(`⚠️ Spending exceeds income this ${timePeriod === 'Annual' ? 'year' : timePeriod === 'Monthly' ? 'month' : 'week'}.`);

        budgetStatus.forEach(b => {
            if (b.spent > b.limit) insights.push(`🚨 Over budget in ${b.name} by ₹${(b.spent - b.limit).toLocaleString()}`);
        });
        if (goals.some(g => g.currentAmount >= g.targetAmount)) insights.push("🎉 You have completed one or more goals!");
        if (insights.length === 0) insights.push("✅ Your financial health looks good. Keep it up!");

        return {
            summaryStats: { budgetLeft, totalSpending: totalSpent, totalIncome, goalProgress },
            spendingTrend: trendData,
            budgetStatus,
            insights
        };
    }, [dashboardData, loading, timePeriod]);

    const { summaryStats, spendingTrend, budgetStatus, insights } = dashboardStats;

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    if (loading) return <Layout><p>Loading Dashboard...</p></Layout>;

    return (
        <Layout>
            <div className="dashboard-header">
                <h1>Welcome Back, {user?.username || 'User'}!</h1>
                <div className="header-actions" style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                    <div style={{position: 'relative'}}>
                        <select 
                            value={timePeriod} 
                            onChange={(e) => setTimePeriod(e.target.value)}
                            style={{
                                appearance: 'none',
                                WebkitAppearance: 'none',
                                MozAppearance: 'none',
                                padding: '10px 35px 10px 15px', 
                                borderRadius: '8px', 
                                border: '1px solid #e0e0e0', 
                                cursor: 'pointer',
                                backgroundColor: '#fff',
                                boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#2d3748',
                                outline: 'none'
                            }}
                        >
                            <option value="Weekly">📅 This Week</option>
                            <option value="Monthly">🗓️ This Month</option>
                            <option value="Annual">📈 This Year</option>
                        </select>
                        <i className="fas fa-chevron-down" style={{
                            position: 'absolute',
                            right: '12px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            pointerEvents: 'none',
                            color: '#718096',
                            fontSize: '12px'
                        }}></i>
                    </div>
                    <div className="profile-section">
                        <Link to="/settings"><i className="fas fa-cog"></i> Settings</Link>
                    </div>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card" style={{borderLeftColor: 'var(--accent-color)'}}>
                    <h3>Budget Left ({timePeriod})</h3>
                    <div className="value" style={{color: 'var(--accent-color)'}}>
                        ₹{summaryStats.budgetLeft?.toLocaleString('en-IN')}
                    </div>
                </div>

                <div className="stat-card" style={{borderLeftColor: '#28a745'}}>
                    <h3>Total Income ({timePeriod})</h3>
                    <div className="value" style={{color: '#28a745'}}>
                        ₹{summaryStats.totalIncome?.toLocaleString('en-IN')}
                    </div>
                </div>

                <div className="stat-card">
                    <h3>Total Spending ({timePeriod})</h3>
                    <div className="value" style={{color: '#dc3545'}}>
                        ₹{summaryStats.totalSpending?.toLocaleString('en-IN')}
                    </div>
                </div>

                <div className="stat-card">
                    <h3>Savings Goal Progress</h3>
                    <div className="value">{summaryStats.goalProgress}% Avg.</div>
                </div>
            </div>

            <div className="chart-section" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '30px' }}>
                <div className="chart-card" style={{ flex: '2', minWidth: '400px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>Spending Trend ({timePeriod})</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={spendingTrend}>
                            <defs>
                                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip formatter={(value) => `₹${value}`} />
                            <Area type="monotone" dataKey="amount" stroke="#8884d8" fillOpacity={1} fill="url(#colorAmount)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-card" style={{ flex: '1', minWidth: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3>Budget vs Actual</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={budgetStatus} layout="vertical" margin={{ left: 40 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={80} />
                            <Tooltip formatter={(value) => `₹${value}`} />
                            <Bar dataKey="spent" fill="#dc3545" name="Spent" stackId="a" />
                            <Bar dataKey="limit" fill="#82ca9d" name="Limit" stackId="b" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="report-section">
                <h2>💡 AI-Driven Financial Insights</h2>
                <div className="report-content" style={{ display: 'block', padding: '20px', backgroundColor: '#fff' }}>
                    <ul style={{ listStyle: 'none', padding: 0 }}>
                        {insights.map((text, index) => (
                            <li key={index} style={{ marginBottom: '10px', fontSize: '1.1em' }}>{text}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </Layout>
    );
};

export default DashboardPage;