import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import Layout from '../components/Layout';
import '../../src/styles.css'; 
import { PieChart, Pie, Tooltip, Cell, ResponsiveContainer, Legend } from 'recharts';

const API_URL = 'http://localhost:5000/api/transactions';
const CATEGORIES = ['Food & Drink', 'Income', 'Housing', 'Transportation', 'Groceries', 'Utilities', 'Entertainment', 'Other'];
const TRANSACTION_METHODS = ['UPI', 'Credit Card Payment', 'Debit Card', 'Bank Transfer', 'Cash', 'Cheque'];

const CHART_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc107', '#dc3545'];


// --- Data Processing Function 1: Breakdown by CATEGORY ---
const processChartData = (transactions, typeFilter) => {
    const isExpense = typeFilter === 'Expense';
    
    const dataMap = transactions.reduce((acc, t) => {
        const amount = parseFloat(t.amount);
        const category = t.category;

        const shouldInclude = isExpense ? amount < 0 : amount > 0;
        
        if (shouldInclude) {
            const absoluteAmount = Math.abs(amount);
            acc[category] = (acc[category] || 0) + absoluteAmount;
        }
        return acc;
    }, {});

    const breakdown = Object.keys(dataMap)
        .map(category => ({
            name: category,
            value: parseFloat(dataMap[category].toFixed(2)),
        }))
        .filter(item => item.value > 0);
        
    return breakdown;
};

// --- Data Processing Function 2: Breakdown by METHOD ---
const processMethodChartData = (transactions) => {
    const dataMap = transactions.reduce((acc, t) => {
        const amount = Math.abs(parseFloat(t.amount));
        const method = t.accountName; 

        if (method && amount > 0) {
            acc[method] = (acc[method] || 0) + amount;
        }
        return acc;
    }, {});

    const breakdown = Object.keys(dataMap)
        .map(method => ({
            name: method,
            value: parseFloat(dataMap[method].toFixed(2)),
        }))
        .filter(item => item.value > 0);
        
    return breakdown;
};


// --- CHART COMPONENT ---
const CategoryBreakdownChart = ({ data, totalAmount, title }) => {
    if (data.length === 0) return <p className="chart-no-data">No {title.toLowerCase()} recorded for visualization.</p>;

    const formatCurrency = (value) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
          const item = payload[0];
          return (
            <div className="custom-tooltip">
              <p className="label">{`${item.name}: ${formatCurrency(item.value)}`}</p>
              <p className="intro">{`Share: ${(item.percent * 100).toFixed(1)}%`}</p>
            </div>
          );
        }
        return null;
    };

    return (
        <div className="chart-card">
            <h3 className="chart-title">{title} Breakdown</h3>
            <p className="chart-total">Total: <span style={{color: title === 'Expense' ? '#dc3545' : title === 'Income' ? '#28a745' : 'var(--secondary-color)'}}>{formatCurrency(totalAmount)}</span></p>
            <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        labelLine={false}
                        label={({ percent }) => percent * 100 > 5 ? `${(percent * 100).toFixed(0)}%` : null} 
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ paddingTop: '10px' }} />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
};


const TransactionsPage = () => {
    const { user, isAuthenticated } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [formData, setFormData] = useState({
        _id: null,
        date: new Date().toISOString().split('T')[0],
        description: '',
        rawAmount: '', 
        type: 'Expense', 
        category: CATEGORIES[0],
        accountName: TRANSACTION_METHODS[0] 
    });

    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [filterType, setFilterType] = useState(''); 
    const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'descending' });

    const headers = {
        'Content-Type': 'application/json',
        'x-auth-token': user?.token
    };

    // --- FETCH TRANSACTIONS (Uses GET /api/transactions) ---
    useEffect(() => {
        if (!isAuthenticated || !user?.token) {
            setLoading(false);
            return;
        }
        
        const fetchTransactions = async () => {
            try {
                // Fetches user-specific transactions from the backend
                const response = await fetch(API_URL, { headers }); 
                if (!response.ok) {
                    throw new Error('Failed to fetch transactions');
                }
                const data = await response.json();
                setTransactions(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchTransactions();
    }, [user, isAuthenticated]);


    // --- DATA MEMOIZATION: Process data for charts ---
    const { 
        expenseBreakdown, 
        incomeBreakdown,
        methodBreakdown,
        totalExpenses,
        totalIncome,
    } = useMemo(() => {
        const expenseData = processChartData(transactions, 'Expense');
        const incomeData = processChartData(transactions, 'Income');
        const methodData = processMethodChartData(transactions); 

        const totalExp = expenseData.reduce((sum, item) => sum + item.value, 0);
        const totalInc = incomeData.reduce((sum, item) => sum + item.value, 0);

        return { 
            expenseBreakdown: expenseData, 
            incomeBreakdown: incomeData,
            methodBreakdown: methodData, 
            totalExpenses: totalExp,
            totalIncome: totalInc,
        };
    }, [transactions]);
    
    // --- SORTING AND FILTERING LOGIC ---
    const sortedAndFilteredTransactions = useMemo(() => {
        let filtered = [...transactions];
        if (searchTerm) {
            const lowercasedSearch = searchTerm.toLowerCase();
            filtered = filtered.filter(t => 
                t.description.toLowerCase().includes(lowercasedSearch) ||
                t.accountName?.toLowerCase().includes(lowercasedSearch)
            );
        }
        if (filterCategory) {
            filtered = filtered.filter(t => t.category === filterCategory);
        }
        if (filterType === 'income') {
            filtered = filtered.filter(t => t.amount > 0);
        } else if (filterType === 'expense') {
            filtered = filtered.filter(t => t.amount < 0);
        }

        if (sortConfig.key) {
            filtered.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];
                if (sortConfig.key === 'date') {
                    aValue = new Date(aValue);
                    bValue = new Date(bValue);
                }
                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return filtered;
    }, [transactions, searchTerm, filterCategory, filterType, sortConfig]);

    // --- SORT HANDLER (FIXED: Required for table headers) ---
    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    // --- SORT INDICATOR (FIXED: Required for table headers) ---
    const getSortIndicator = (key) => {
        if (sortConfig.key !== key) return null;
        return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };


    // --- CRUD HANDLERS ---
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleOpenModal = (transaction = null) => {
        if (transaction) {
            const isExpense = transaction.amount < 0;
            setFormData({
                _id: transaction._id,
                date: new Date(transaction.date).toISOString().split('T')[0], 
                description: transaction.description,
                rawAmount: Math.abs(transaction.amount).toFixed(2), 
                type: isExpense ? 'Expense' : 'Income', 
                category: transaction.category,
                // Loads the saved accountName, or defaults if missing
                accountName: transaction.accountName || TRANSACTION_METHODS[0] 
            });
        } else {
            setFormData({
                _id: null,
                date: new Date().toISOString().split('T')[0],
                description: '',
                rawAmount: '',
                type: 'Expense', 
                category: CATEGORIES[0],
                accountName: TRANSACTION_METHODS[0]
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setError(null);
        
        const { rawAmount, type, ...rest } = formData;
        
        const finalAmount = type === 'Expense' 
            ? -Math.abs(parseFloat(rawAmount)) 
            : Math.abs(parseFloat(rawAmount));

        if (isNaN(finalAmount) || finalAmount === 0) {
             setError("Please enter a valid amount greater than zero.");
             return;
        }

        const payload = { ...rest, amount: finalAmount };
        const isEdit = !!formData._id;
        const method = isEdit ? 'PUT' : 'POST';
        
        // Use the transaction ID for PUT, or the base URL for POST
        const url = isEdit ? `${API_URL}/${formData._id}` : API_URL; 

        try {
            const response = await fetch(url, { method: method, headers: headers, body: JSON.stringify(payload) });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.msg || `Failed to ${isEdit ? 'update' : 'add'} transaction`);
            }
            const savedTransaction = await response.json();
            setTransactions(prev => 
                isEdit 
                    ? prev.map(t => (t._id === savedTransaction._id ? savedTransaction : t))
                    : [savedTransaction, ...prev]
            );
            setIsModalOpen(false);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this transaction?")) return;
        
        try {
            const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE', headers });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.msg || 'Failed to delete transaction');
            }

            setTransactions(prev => prev.filter(t => t._id !== id));

        } catch (err) {
            setError(err.message);
        }
    };


    const formatAmount = (amount) => {
        const isExpense = amount < 0;
        const color = isExpense ? '#dc3545' : '#28a745';
        return <span style={{ color }}>₹{Math.abs(amount).toFixed(2)}</span>;
    };

    if (loading) return <Layout><p>Loading transactions...</p></Layout>;
    
    return (
        <Layout>
            <div className="transactions-container">
                <header className="transactions-header">
                    <h2>💰 Transaction History</h2>
                    <button className="btn-primary" onClick={() => handleOpenModal()}>
                        + Add New Transaction
                    </button>
                </header>
                
                {error && <p style={{ color: 'red', margin: '15px 0' }}>Error: {error}</p>}

                {/* --- CHART VISUALIZATION SECTION --- */}
                <div className="chart-section three-charts">
                    <CategoryBreakdownChart 
                        data={expenseBreakdown} 
                        totalAmount={totalExpenses}
                        title="Expense"
                    />
                    <CategoryBreakdownChart 
                        data={incomeBreakdown} 
                        totalAmount={totalIncome}
                        title="Income"
                    />
                    <CategoryBreakdownChart 
                        data={methodBreakdown} 
                        totalAmount={totalExpenses + totalIncome}
                        title="Method"
                    />
                </div>
                {/* --- END CHART VISUALIZATION --- */}


                {/* --- FILTER AND SEARCH BAR --- */}
                <div className="filter-bar">
                    <input 
                        type="text" 
                        placeholder="Search description or method..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="filter-input"
                    />

                    <select 
                        value={filterCategory} 
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="filter-select"
                    >
                        <option value="">All Categories</option>
                        {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>

                    <select 
                        value={filterType} 
                        onChange={(e) => setFilterType(e.target.value)}
                        className="filter-select"
                    >
                        <option value="">All Types</option>
                        <option value="income">Income</option>
                        <option value="expense">Expense</option>
                    </select>
                    
                    <select 
                        value={formData.accountName} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="filter-select"
                    >
                        <option value="">All Methods</option>
                        {TRANSACTION_METHODS.map(method => <option key={method} value={method}>{method}</option>)}
                    </select>

                    <button 
                        className="btn-secondary"
                        onClick={() => {
                            setSearchTerm('');
                            setFilterCategory('');
                            setFilterType('');
                        }}
                    >
                        Clear Filters
                    </button>
                </div>
                {/* --- END FILTER BAR --- */}

                {/* MODAL for Add/Edit */}
                {isModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <h3>{formData._id ? 'Edit Transaction' : 'Add New Transaction'}</h3>
                            <form onSubmit={handleSave}>
                                
                                <div className="form-group"><label>Date</label><input type="date" name="date" value={formData.date} onChange={handleInputChange} required /></div>
                                <div className="form-group"><label>Description</label><input type="text" name="description" value={formData.description} onChange={handleInputChange} required /></div>

                                <div className="form-group">
                                    <label>Amount (₹)</label>
                                    <div className="amount-input-group">
                                        <input 
                                            type="number" 
                                            name="rawAmount" 
                                            step="0.01" 
                                            value={formData.rawAmount} 
                                            onChange={handleInputChange} 
                                            required 
                                            min="0.01"
                                            placeholder="Enter amount"
                                        />
                                        
                                        <div className="type-switch-container">
                                            <input type="radio" id="type-expense" name="type" value="Expense" checked={formData.type === 'Expense'} onChange={handleInputChange} />
                                            <input type="radio" id="type-income" name="type" value="Income" checked={formData.type === 'Income'} onChange={handleInputChange} />
                                            <label htmlFor="type-expense" className="expense">Expense</label>
                                            <label htmlFor="type-income" className="income">Income</label>
                                            <span className="slider"></span>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="form-group"><label>Category</label><select name="category" value={formData.category} onChange={handleInputChange} required>{CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
                                
                                <div className="form-group">
                                    <label>Transaction Method</label> 
                                    <select 
                                        name="accountName" 
                                        value={formData.accountName} 
                                        onChange={handleInputChange} 
                                        required
                                    >
                                        {TRANSACTION_METHODS.map(method => (
                                            <option key={method} value={method}>{method}</option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div className="modal-actions">
                                    <button type="submit" className="btn-primary">{formData._id ? 'Save Changes' : 'Add Transaction'}</button>
                                    <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* TRANSACTION LIST */}
                <div className="transaction-list">
                    {sortedAndFilteredTransactions.length === 0 ? (
                        <p>No transactions match your current filters. Total transactions loaded: {transactions.length}</p>
                    ) : (
                        <table className="transactions-table">
                            <thead>
                                <tr>
                                    <th onClick={() => requestSort('date')}>Date {getSortIndicator('date')}</th>
                                    <th onClick={() => requestSort('description')}>Description {getSortIndicator('description')}</th>
                                    <th onClick={() => requestSort('category')}>Category {getSortIndicator('category')}</th>
                                    <th onClick={() => requestSort('accountName')}>Method {getSortIndicator('accountName')}</th> 
                                    <th onClick={() => requestSort('amount')}>Amount (₹) {getSortIndicator('amount')}</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedAndFilteredTransactions.map(t => (
                                    <tr key={t._id}>
                                        <td>{new Date(t.date).toLocaleDateString()}</td>
                                        <td>{t.description}</td>
                                        <td>{t.category}</td>
                                        <td>{t.accountName || 'N/A'}</td>
                                        <td>{formatAmount(t.amount)}</td>
                                        <td className="actions-cell">
                                            <button className="btn-icon edit" onClick={() => handleOpenModal(t)}><i className="fas fa-edit"></i></button>
                                            <button className="btn-icon delete" onClick={() => handleDelete(t._id)}><i className="fas fa-trash-alt"></i></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </Layout>
    );
};

export default TransactionsPage;