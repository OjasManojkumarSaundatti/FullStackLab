import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../AuthContext'; 
import '../styles.css';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const API_GOALS = 'http://localhost:5000/api/goals';
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const FUNDING_ACCOUNTS = ['Savings Account', 'UPI', 'Credit Card Payment', 'Debit Card', 'Bank Transfer', 'Cash', 'Cheque'];

const GoalTrackingPage = () => {
    const { user, isAuthenticated } = useAuth();
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const initialFormState = {
        _id: null,
        name: '',
        targetAmount: '',
        currentAmount: 0,
        depositAmount: 0,
        targetDate: new Date().toISOString().split('T')[0],
        priority: 'medium',
        fundAccountName: FUNDING_ACCOUNTS[0]
    };

    const [formData, setFormData] = useState(initialFormState);

    useEffect(() => {
        const fetchGoals = async () => {
            if (!isAuthenticated || !user?.token) {
                setLoading(false);
                return;
            }
            try {
                const headers = { 'x-auth-token': user?.token };
                const response = await fetch(API_GOALS, { headers });
                if (!response.ok) throw new Error('Failed to fetch goals');
                const data = await response.json();
                setGoals(data);
            } catch (err) {
                setError('Could not fetch goals. Check server connection.');
            } finally {
                setLoading(false);
            }
        };
        fetchGoals();
    }, [isAuthenticated, user?.token]);

    const calculateProgress = (current, target) => {
        if (target <= 0) return 0;
        return Math.min((current / target) * 100, 100).toFixed(0);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleOpenModal = (goal = null) => {
        setError(null);
        if (goal) {
            setFormData({
                _id: goal._id,
                name: goal.name,
                targetAmount: goal.targetAmount,
                currentAmount: goal.currentAmount,
                depositAmount: 0,
                targetDate: new Date(goal.targetDate).toISOString().split('T')[0],
                priority: goal.priority || 'medium',
                fundAccountName: goal.fundAccountName || FUNDING_ACCOUNTS[0]
            });
        } else {
            setFormData(initialFormState);
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setError(null);
        const isEdit = !!formData._id;
        const url = isEdit ? `${API_GOALS}/${formData._id}` : API_GOALS;
        
        // Basic Validation
        if (!isEdit && (parseFloat(formData.targetAmount) <= 0 || isNaN(formData.targetAmount))) {
            setError("Target amount must be greater than zero.");
            return;
        }

        const payload = isEdit 
            ? { ...formData, depositAmount: parseFloat(formData.depositAmount || 0) }
            : { ...formData, targetAmount: parseFloat(formData.targetAmount), currentAmount: 0 };

        try {
            const response = await fetch(url, {
                method: isEdit ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json', 'x-auth-token': user?.token },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.msg || 'Failed to save goal');
            }
            
            const savedGoal = await response.json();
            setGoals(prev => isEdit ? prev.map(g => g._id === savedGoal._id ? savedGoal : g) : [savedGoal, ...prev]);
            setIsModalOpen(false);
            setFormData(initialFormState);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this goal?")) return;

        try {
            const response = await fetch(`${API_GOALS}/${id}`, {
                method: 'DELETE',
                headers: { 'x-auth-token': user?.token }
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.msg || 'Failed to delete goal');
            }

            setGoals(prev => prev.filter(goal => goal._id !== id));
        } catch (err) {
            setError(err.message);
        }
    };

    const getPriorityColor = (priority) => {
        switch(priority) {
            case 'critical': return '#dc3545';
            case 'high': return '#fd7e14';
            case 'medium': return '#007bff';
            case 'low': return '#28a745';
            default: return '#6c757d';
        }
    }

    // Chart Data Preparation
    const progressData = goals.map(goal => ({
        name: goal.name,
        Saved: goal.currentAmount,
        Target: goal.targetAmount
    }));

    const priorityData = goals.reduce((acc, goal) => {
        const found = acc.find(p => p.name === goal.priority);
        if (found) found.value++;
        else acc.push({ name: goal.priority, value: 1 });
        return acc;
    }, []);

    if (loading) return <Layout><p>Loading goals...</p></Layout>;

    return (
        <Layout>
            <div className="dashboard-header">
                <h1>🎯 Financial Goal Tracking</h1>
                <button className="cta-button" onClick={() => handleOpenModal()}>+ Set New Goal</button>
            </div>

            {error && <div className="error-message" style={{color: '#dc3545', marginBottom: '20px', fontWeight: 'bold'}}>{error}</div>}

            {/* Charts Section */}
            {goals.length > 0 && (
                <div className="chart-section" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '30px' }}>
                    <div className="chart-card" style={{ flex: '2', minWidth: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3>Goal Progress (Saved vs Target)</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={progressData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                                <Legend />
                                <Bar dataKey="Saved" fill="#28a745" />
                                <Bar dataKey="Target" fill="#007bff" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="chart-card" style={{ flex: '1', minWidth: '300px', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3>Goals by Priority</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={priorityData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {priorityData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={getPriorityColor(entry.name)} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            <div className="goal-grid">
                {goals.length === 0 ? (
                    <p className="no-data-message">No goals set. Start by creating your first financial goal!</p>
                ) : (
                    goals.map(goal => {
                        const percent = calculateProgress(goal.currentAmount, goal.targetAmount);
                        return (
                            <div className="goal-card" key={goal._id} style={{borderTop: `5px solid ${getPriorityColor(goal.priority)}`}}>
                                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                    <h3>{goal.name}</h3>
                                    <span style={{fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px', backgroundColor: getPriorityColor(goal.priority), color: 'white', textTransform: 'uppercase'}}>
                                        {goal.priority}
                                    </span>
                                </div>
                                <div className="goal-amount">₹{goal.targetAmount.toLocaleString('en-IN')} Target</div>
                                <div className="goal-progress-container">
                                    <div className="goal-progress-bar" style={{ width: `${percent}%`, backgroundColor: getPriorityColor(goal.priority) }}></div>
                                </div>
                                <div className="progress-text">
                                    <span>₹{goal.currentAmount.toLocaleString('en-IN')} Saved</span>
                                    <span>{percent}%</span>
                                </div>
                                <div className="budget-actions">
                                    <button className="btn-primary" onClick={() => handleOpenModal(goal)} style={{ display: 'flex', alignItems: 'center'}}><i className="fas fa-edit"></i>Edit</button>
                                    <button className="btn-danger-link" onClick={() => handleDelete(goal._id)} style={{marginLeft: '10px', color: '#dc3545', background: 'none', border: 'none', cursor: 'pointer'}}>Delete</button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>{formData._id ? `Manage Goal: ${formData.name}` : 'Create New Financial Goal'}</h3>
                        <form onSubmit={handleSave}>
                            <div className="form-group">
                                <label>Goal Name</label>
                                <input type="text" name="name" value={formData.name} onChange={handleInputChange} required placeholder="e.g. New Laptop" disabled={!!formData._id} />
                            </div>
                            
                            {!formData._id && (
                                <div className="form-group">
                                    <label>Target Amount (₹)</label>
                                    <input type="number" name="targetAmount" value={formData.targetAmount} onChange={handleInputChange} required min="1" placeholder="Enter target amount" />
                                </div>
                            )}

                            {formData._id && (
                                <div className="form-group">
                                    <label>Add to Savings (Deposit ₹)</label>
                                    <input type="number" name="depositAmount" value={formData.depositAmount} onChange={handleInputChange} placeholder="0" min="0" autoFocus />
                                    <small style={{color: '#666'}}>Current Saved: ₹{formData.currentAmount.toLocaleString('en-IN')}</small>
                                </div>
                            )}

                            <div className="form-group">
                                <label>Target Completion Date</label>
                                <input type="date" name="targetDate" value={formData.targetDate} onChange={handleInputChange} required />
                            </div>

                            <div className="form-group">
                                <label>Priority Level</label>
                                <select name="priority" value={formData.priority} onChange={handleInputChange}>
                                    {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                                </select>
                            </div>

                            <div className="modal-actions">
                                <button type="submit" className="btn-primary">{formData._id ? 'Confirm Changes' : 'Create Goal'}</button>
                                <button type="button" className="btn-secondary" onClick={() => { setIsModalOpen(false); setFormData(initialFormState); }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default GoalTrackingPage;