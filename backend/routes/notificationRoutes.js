const express = require('express');
const {
  getNotifications,
  toggleNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getNotifications);
router.patch('/mark-all-read', markAllNotificationsRead);
router.patch('/:id/read', toggleNotificationRead);
router.delete('/:id', authorize('Admin'), deleteNotification);

module.exports = router;
