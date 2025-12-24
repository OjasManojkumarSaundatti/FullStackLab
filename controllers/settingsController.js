import User from '../models/User.js';

export const getSettings = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('settings');
        if (!user) return res.status(404).json({ msg: 'User not found' });
        res.json(user.settings);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

export const updateSettings = async (req, res) => {
    const { theme, notifications, currency } = req.body;
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        if (theme) user.settings.theme = theme;
        if (notifications !== undefined) user.settings.notifications = notifications;
        if (currency) user.settings.currency = currency;
        
        await user.save();
        res.json(user.settings);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};