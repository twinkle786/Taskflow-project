const express = require('express');
const router = express.Router();
const { createSession, getSessions, getStats } = require('../controllers/focusController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.route('/sessions').get(getSessions).post(createSession);
router.get('/stats', getStats);
module.exports = router;
