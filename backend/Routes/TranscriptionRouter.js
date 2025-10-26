const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const Transcription = require('../Models/Transcription');
const authenticate = require('../Middlewares/Auth');
const { OpenAI } = require('openai/index.js');
const openai = new OpenAI();

const uploadDir = 'Uploads/';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/transcribe', authenticate, upload.single('audio'), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No audio file uploaded.' });

    const audioFilePath = req.file.path;
    const { language } = req.body;
    let transcriptionRecord;

    try {
        transcriptionRecord = new Transcription({
            userId: req.user._id,
            originalFileName: req.file.originalname,
            filePath: audioFilePath,
            language: language || 'en',
            status: 'PROCESSING'
        });
        await transcriptionRecord.save();

        const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(audioFilePath),
            model: 'whisper-1',
            language
        });

        transcriptionRecord.transcript = transcription.text;
        transcriptionRecord.status = 'COMPLETED';
        await transcriptionRecord.save();

        fs.unlinkSync(audioFilePath);

        res.status(200).json({ message: 'Transcription successful', transcript: transcription.text, recordId: transcriptionRecord._id });
    } catch (err) {
        console.error(err);
        if (transcriptionRecord) {
            transcriptionRecord.status = 'FAILED';
            transcriptionRecord.transcript = 'Transcription failed.';
            await transcriptionRecord.save();
        }
        if (fs.existsSync(audioFilePath)) fs.unlinkSync(audioFilePath);
        res.status(500).json({ message: 'Transcription failed', error: err.message });
    }
});

router.get('/history', authenticate, async (req, res) => {
    try {
        const history = await Transcription.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
        res.json(history);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch transcription history', error: err.message });
    }
});

module.exports = router;
