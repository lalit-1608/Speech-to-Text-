const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },

    subscriptionTier: { type: String, default: 'Free', enum: ['Free', 'Basic', 'Pro'] },
    recordingsCount: { type: Number, default: 0 },
    minutesRemaining: { type: String, default: '50/month' },

    preferences: {
        accentColor: { type: String, default: 'emerald' },
        isDark: { type: Boolean, default: false },
        notifications: {
            securityEmail: { type: Boolean, default: true },
            marketingPromo: { type: Boolean, default: false },
            inAppReminder: { type: Boolean, default: true }
        }
    },

    activityLog: [{
        action: String,
        timestamp: { type: Date, default: Date.now }
    }]

}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
