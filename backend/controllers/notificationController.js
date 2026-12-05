const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   GET /api/notifications
 * @access  Private (Admin, Teacher)
 */
const getNotifications = asyncHandler(async (req, res) => {
  const { limit = 25, unreadOnly } = req.query;
  const filter = unreadOnly === 'true' ? { isRead: false } : {};

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(100, parseInt(limit, 10) || 25))
      .lean(),
    Notification.countDocuments({ isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    data: notifications,
    unreadCount,
  });
});

/**
 * @route   PATCH /api/notifications/:id/read
 * @access  Private (Admin, Teacher)
 */
const toggleNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  const nextState =
    typeof req.body.isRead === 'boolean' ? req.body.isRead : !notification.isRead;
  notification.isRead = nextState;
  await notification.save();

  res.status(200).json({
    success: true,
    data: notification,
  });
});

/**
 * @route   PATCH /api/notifications/mark-all-read
 * @access  Private (Admin, Teacher)
 */
const markAllNotificationsRead = asyncHandler(async (_req, res) => {
  await Notification.updateMany({ isRead: false }, { $set: { isRead: true } });
  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

/**
 * @route   DELETE /api/notifications/:id
 * @access  Private (Admin)
 */
const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }
  await notification.deleteOne();
  res.status(200).json({
    success: true,
    message: 'Notification removed.',
  });
});

module.exports = {
  getNotifications,
  toggleNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
};
