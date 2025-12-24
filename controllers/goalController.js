import Goal from '../models/Goal.js';

/**
 * @desc    Get all goals for the authenticated user
 * @route   GET /api/goals
 * @access  Private
 */
export const getGoals = async (req, res) => {
    try {
        const goals = await Goal.find({ user: req.user.id }).sort({ targetDate: 1 }); //
        res.status(200).json(goals); //
    } catch (err) {
        console.error("Fetch Goals Error:", err.message); //
        res.status(500).json({ msg: 'Server Error fetching goals' }); //
    }
};

/**
 * @desc    Add a new goal
 * @route   POST /api/goals
 * @access  Private
 */
export const addGoal = async (req, res) => {
    const { name, targetAmount, targetDate, priority, fundAccountName } = req.body; //

    if (!name || !targetAmount || !targetDate) { //
        return res.status(400).json({ msg: 'Please enter name, target amount, and target date.' }); //
    }

    try {
        const newGoal = new Goal({ //
            user: req.user.id, //
            name, //
            targetAmount: parseFloat(targetAmount), //
            targetDate, //
            priority: priority || 'medium', //
            fundAccountName, //
            currentAmount: 0 //
        });

        const goal = await newGoal.save(); //
        res.status(201).json(goal); //
    } catch (err) {
        console.error("Add Goal Error:", err.message); //
        res.status(500).json({ msg: 'Server Error adding goal' }); //
    }
};

/**
 * @desc    Update an existing goal (Handles both general edits and deposits)
 * @route   PUT /api/goals/:id
 * @access  Private
 */

// ... other functions (getGoals, addGoal) ...

export const updateGoal = async (req, res) => {
    const { depositAmount } = req.body; // Extract deposit if sent from frontend

    try {
        let goal = await Goal.findById(req.params.id);

        if (!goal) return res.status(404).json({ msg: 'Goal not found' });

        // Authorization check
        if (goal.user.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        // Handle "Saving Up": If a deposit is provided, increment currentAmount
        if (depositAmount && !isNaN(depositAmount)) {
            req.body.currentAmount = goal.currentAmount + parseFloat(depositAmount);
        }

        const updatedGoal = await Goal.findByIdAndUpdate(
            req.params.id,
            { $set: req.body }, 
            { new: true, runValidators: true }
        );
        
        res.status(200).json(updatedGoal);
    } catch (err) {
        console.error("Update Goal Error:", err.message);
        res.status(500).json({ msg: 'Server Error updating goal' });
    }
};


/**
 * @desc    Delete a goal
 * @route   DELETE /api/goals/:id
 * @access  Private
 */
export const deleteGoal = async (req, res) => {
    try {
        const goal = await Goal.findById(req.params.id); //

        if (!goal) return res.status(404).json({ msg: 'Goal not found' }); //

        if (goal.user.toString() !== req.user.id) { //
            return res.status(401).json({ msg: 'Not authorized' }); //
        }

        await Goal.deleteOne({ _id: req.params.id }); //
        res.json({ msg: 'Goal removed' }); //
    } catch (err) {
        console.error("Delete Goal Error:", err.message); //
        res.status(500).json({ msg: 'Server Error deleting goal' }); //
    }
};