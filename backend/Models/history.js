const mongoose = require('mongoose');

const HistorySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, enum: ['STT', 'TTS'] },
    title: { type: String, required: true, trim: true },
    length: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    tags: [String],
    fileReference: { type: String, required: true }
}, { timestamps: true });

HistorySchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('History', HistorySchema);
