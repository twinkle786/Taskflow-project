const express = require('express');
const router = express.Router();
const { getDashboardAnalytics, getProductivityAnalytics } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.get('/dashboard', getDashboardAnalytics);
router.get('/productivity', getProductivityAnalytics);
module.exports = router;
