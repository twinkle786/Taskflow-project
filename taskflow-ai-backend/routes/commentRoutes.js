const express = require('express');
const router = express.Router({ mergeParams: true });
const { getComments, createComment, deleteComment } = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.route('/tasks/:taskId/comments').get(getComments).post(createComment);
router.delete('/:id', deleteComment);
module.exports = router;
