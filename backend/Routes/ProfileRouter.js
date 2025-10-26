const express = require('express');
const router = express.Router();
const authenticate = require('../Middlewares/Auth');
const profileController = require('../Controllers/ProfileController');

router.use(authenticate);

router.get('/profile', profileController.getProfile);
router.post('/profile/preferences', profileController.updatePreferences);

router.get('/history', profileController.getHistory);
router.post('/history', profileController.createHistoryRecord);

module.exports = router;
