const mongoose = require('mongoose');

const TranscriptionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalFileName: { type: String, required: true, trim: true },
    filePath: { type: String, required: true },
    transcript: { type: String, default: 'Processing...' },
    language: { type: String, default: 'en' },
    status: { type: String, default: 'PENDING', enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] },
    durationSeconds: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Transcription', TranscriptionSchema);
