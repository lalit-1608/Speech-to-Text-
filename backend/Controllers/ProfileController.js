const User = require('../Models/User');
const History = require('../Models/History');

exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found.' });

        user.activityLog.push({ action: 'Accessed profile', timestamp: new Date() });
        if (user.activityLog.length > 5) user.activityLog.shift();
        await user.save();

        res.json(user);
    } catch (err) {
        res.status(500).json({ message: 'Server error fetching profile data.' });
    }
};

exports.updatePreferences = async (req, res) => {
    try {
        const { preferences } = req.body;
        const user = await User.findByIdAndUpdate(req.user._id, { preferences }, { new: true });
        if (!user) return res.status(404).json({ message: 'User not found.' });
        res.json({ message: 'Preferences updated', preferences: user.preferences });
    } catch (err) {
        res.status(500).json({ message: 'Error updating preferences.' });
    }
};

exports.getHistory = async (req, res) => {
    try {
        const { search, type, sort = 'timestamp', order = 'desc' } = req.query;
        let query = { userId: req.user._id };
        if (type && type !== 'All') query.type = type;
        if (search) query.$or = [
            { title: { $regex: search, $options: 'i' } },
            { tags: { $regex: search, $options: 'i' } }
        ];
        const sortOptions = {};
        sortOptions[sort] = order === 'asc' ? 1 : -1;

        const historyRecords = await History.find(query).sort(sortOptions).limit(100);
        res.json(historyRecords);
    } catch (err) {
        res.status(500).json({ message: 'Server error fetching history.' });
    }
};

exports.createHistoryRecord = async (req, res) => {
    try {
        const { type, title, length, tags, fileReference } = req.body;
        if (!type || !title || !length || !fileReference) {
            return res.status(400).json({ message: 'Missing required history fields.' });
        }

        const newRecord = new History({ userId: req.user._id, type, title, length, tags: tags || [], fileReference });
        await newRecord.save();

        await User.updateOne({ _id: req.user._id }, { $inc: { recordingsCount: 1 } });

        res.status(201).json({ message: 'History record created', record: newRecord });
    } catch (err) {
        res.status(500).json({ message: 'Error creating history record.' });
    }
};
