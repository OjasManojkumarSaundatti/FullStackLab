import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import Layout from '../components/Layout';
import '../../src/styles.css'; 
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const API_BUDGET = 'http://localhost:5000/api/budgets';
const API_TRANSACTION = 'http://localhost:5000/api/transactions';

const CATEGORIES = [
    'Food & Drink', 'Housing', 'Transportation', 
    'Groceries', 'Utilities', 'Entertainment', 'Other'
];

// Helper function to calculate the start date for a given budget period
const getPeriodStartDate = (period) => {
    const today = new Date();
    let startDate;

    if (period === 'Monthly') {
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (period === 'Weekly') {
        const day = today.getDay(); 
        startDate = new Date(today.setDate(today.getDate() - day));
        startDate.setHours(0, 0, 0, 0);
    } else if (period === 'Annual') {
        startDate = new Date(today.getFullYear(), 0, 1);
    }
    return startDate;
};

// --- CORE LOGIC: Calculate Spending Against Budgets ---
const calculateBudgetSpending = (budgets, transactions) => {
    return budgets.map(budget => {
        const startDate = getPeriodStartDate(budget.period);
        let spent = 0;

        transactions.forEach(t => {
            const transactionDate = new Date(t.date);
            if (t.category === budget.category && t.amount < 0 && transactionDate >= startDate) {
                spent += Math.abs(t.amount);
            }
        });
        
        const remaining = budget.limit - spent;
        const percentage = (spent / budget.limit) * 100;
        
        return {
            ...budget,
            spent: parseFloat(spent.toFixed(2)),
            remaining: parseFloat(remaining.toFixed(2)),
            percentage: parseFloat(percentage.toFixed(1))
        };
    });
};


// --- CHART COMPONENT: Budget Summary Bar Chart ---
const BudgetSummaryChart = ({ data }) => {
    if (data.length === 0) return null;

    // Use the name for the chart data
    const chartData = data.map(item => ({
        name: item.name, 
        Limit: item.limit,
        Spent: item.spent,
    }));

    const formatCurrency = (value) => `₹${value.toLocaleString('en-IN')}`;

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const limitPayload = payload.find(p => p.dataKey === 'Limit');
            const spentPayload = payload.find(p => p.dataKey === 'Spent');
            
            return (
                <div className="custom-tooltip">
                    <p className="label">{`${label} Budget`}</p>
                    {limitPayload && <p className="intro" style={{ color: limitPayload.color }}>{`Limit: ${formatCurrency(limitPayload.value)}`}</p>}
                    {spentPayload && <p className="intro" style={{ color: spentPayload.color }}>{`Spent: ${formatCurrency(spentPayload.value)}`}</p>}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="chart-section budget-summary-chart">
            <h3 className="chart-title">Current Budget Summary (Spent vs. Limit)</h3>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-15} textAnchor="end" height={50} /> 
                    <YAxis tickFormatter={val => `₹${val.toLocaleString('en-IN')}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="Limit" fill="#0088FE" />
                    <Bar dataKey="Spent" fill="#dc3545" />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};


const BudgetingPage = () => {
    const { user, isAuthenticated } = useAuth();
    const [loading, setLoading] = useState(true);
    const [budgets, setBudgets] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [error, setError] = useState(null); 
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [formData, setFormData] = useState({
        _id: null,
        name: '', 
        category: CATEGORIES[0],
        limit: '', 
        period: 'Monthly',
        spent: 0, // Added to store calculated spent amount for display in edit modal
    });

    const headers = {
        'Content-Type': 'application/json',
        'x-auth-token': user?.token
    };

    // --- FETCH DATA (Remains the same) ---
    const fetchAllData = async () => {
        if (!isAuthenticated || !user?.token) {
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            const budgetResponse = await fetch(API_BUDGET, { headers });
            if (!budgetResponse.ok) throw new Error('Failed to fetch budgets');
            const fetchedBudgets = await budgetResponse.json();

            const transactionResponse = await fetch(API_TRANSACTION, { headers });
            if (!transactionResponse.ok) throw new Error('Failed to fetch transactions');
            const fetchedTransactions = await transactionResponse.json();
            
            setBudgets(fetchedBudgets);
            setTransactions(fetchedTransactions);

        } catch (err) {
            console.error("Budgeting API Fetch Error:", err.message);
            // setError(err.message); // UI Error display suppressed as requested
            
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, [user, isAuthenticated]);
    
    const calculatedBudgets = useMemo(() => 
        calculateBudgetSpending(budgets, transactions), 
        [budgets, transactions]
    );


    // --- Handlers ---
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleOpenModal = (budget = null) => {
        if (budget) {
            setFormData({
                _id: budget._id,
                name: budget.name, 
                category: budget.category,
                limit: budget.limit,
                spent: budget.spent, 
                period: budget.period
            });
        } else {
            setFormData({
                _id: null,
                name: '', 
                category: CATEGORIES[0],
                limit: '',
                spent: 0,
                period: 'Monthly'
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setError(null);
        
        // --- FIX: Include _id in destructuring to know if it's an update ---
        const { _id, name, category, limit, period } = formData;
        
        // --- FIX: Conditionally include _id in the payload for updates ---
        const payload = { 
            name, 
            category, 
            limit: parseFloat(limit), 
            period 
        };
        
        // If it's an existing budget, add the _id to the payload
        if (_id) {
            payload._id = _id;
        }

        try {
            // Note: The method remains 'POST' as per your budgetRoutes.js design.
            const response = await fetch(API_BUDGET, { 
                method: 'POST', 
                headers: headers, 
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.msg || 'Failed to set budget');
            }

            await fetchAllData();
            setIsModalOpen(false);

        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this budget?")) return;
        
        try {
            const response = await fetch(`${API_BUDGET}/${id}`, { 
                method: 'DELETE', 
                headers 
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.msg || 'Failed to delete budget');
            }

            await fetchAllData();

        } catch (err) {
            setError(err.message);
        }
    };


    if (loading) return <Layout><p>Loading budgets and transactions...</p></Layout>;

    return (
        <Layout>
            <div className="budgeting-container">
                <header className="budgeting-header">
                    <h2>🎯 Budget Tracking</h2>
                    <button className="btn-primary" onClick={() => handleOpenModal()}>
                        + Set New Budget
                    </button>
                </header>
                
                {/* --- CHART INTEGRATION --- */}
                <BudgetSummaryChart data={calculatedBudgets} />
                
                {/* --- BUDGET CARDS/LIST --- */}
                <div className="budget-list">
                    {calculatedBudgets.length === 0 ? (
                        <p className="no-data-message">You have not set any budgets yet. Click "Set New Budget" to begin!</p>
                    ) : (
                        calculatedBudgets.map(budget => {
                            const { name, limit, spent, remaining, percentage, _id } = budget;
                            const statusColor = percentage > 90 ? '#dc3545' : percentage > 70 ? '#ffc107' : '#28a745';
                            
                            return (
                                <div key={_id} className="budget-card">
                                    <div className="budget-header-card">
                                        {/* --- DISPLAY BUDGET NAME --- */}
                                        <h3>{name}</h3> 
                                        <p className="budget-period">({budget.category} | {budget.period})</p>
                                    </div>

                                    <div className="budget-amounts">
                                        <p>Limit: <span className="amount-limit">₹{limit.toLocaleString('en-IN')}</span></p>
                                        <p>Spent: <span style={{ color: statusColor }}>₹{spent.toLocaleString('en-IN')}</span></p>
                                    </div>

                                    <div className="progress-bar-container">
                                        <div className="progress-bar" style={{ width: `${Math.min(percentage, 100)}%`, backgroundColor: statusColor }}></div>
                                    </div>
                                    
                                    <p className="budget-remaining" style={{color: statusColor}}>
                                        Remaining: ₹{remaining.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                                    </p>
                                    
                                    <div className="budget-actions">
                                        <button className="btn-primary" onClick={() => handleOpenModal(budget)} style={{ display: 'flex', alignItems: 'center'}}><i className="fas fa-edit"></i> Edit</button>
                                        <button className="btn-danger-link" onClick={() => handleDelete(_id)}>Delete</button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* --- MODAL for Setting Budget --- */}
                {isModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <h3>{formData._id ? `Edit Budget: ${formData.name}` : 'Set New Budget'}</h3>
                            <form onSubmit={handleSave}>
                                
                                <div className="form-group">
                                    <label>Budget Name</label>
                                    <input 
                                        type="text" 
                                        name="name" 
                                        value={formData.name} 
                                        onChange={handleInputChange} 
                                        placeholder="e.g., Monthly Grocery Cap"
                                        required
                                        // Disable name editing if it's an existing budget to prevent unauthorized creation/duplication confusion
                                        disabled={!!formData._id}
                                    />
                                </div>
                                
                                <div className="form-group">
                                    <label>Category</label>
                                    <select 
                                        name="category" 
                                        value={formData.category} 
                                        onChange={handleInputChange} 
                                        required
                                        disabled={!!formData._id}
                                    >
                                        {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Budget Limit (₹)</label>
                                    <input 
                                        type="number" 
                                        name="limit" 
                                        value={formData.limit} 
                                        onChange={handleInputChange} 
                                        required 
                                        min="1"
                                    />
                                </div>
                                
                                <div className="form-group">
                                    <label>Budget Period</label>
                                    <select 
                                        name="period" 
                                        value={formData.period} 
                                        onChange={handleInputChange} 
                                        required
                                    >
                                        <option value="Monthly">Monthly</option>
                                        <option value="Weekly">Weekly</option>
                                        <option value="Annual">Annual</option>
                                    </select>
                                </div>
                                
                                {formData.spent !== undefined && formData.spent > 0 && (
                                    <div className="form-group current-spent-display">
                                        <p>Current Spending: <strong>₹{formData.spent.toLocaleString('en-IN')}</strong></p>
                                    </div>
                                )}
                                
                                <div className="modal-actions">
                                    <button type="submit" className="btn-primary">{formData._id ? 'Update Limit' : 'Set Budget'}</button>
                                    <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default BudgetingPage;