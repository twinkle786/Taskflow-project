const express = require('express');
const router = express.Router();
const { getProjects, createProject, getProject, updateProject, deleteProject, togglePin } = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.route('/').get(getProjects).post(createProject);
router.route('/:id').get(getProject).put(updateProject).delete(deleteProject);
router.patch('/:id/pin', togglePin);
module.exports = router;
