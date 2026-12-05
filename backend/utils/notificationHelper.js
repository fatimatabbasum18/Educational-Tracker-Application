const Notification = require('../models/Notification');

/**
 * Create a persisted notification / activity feed entry without blocking primary flows.
 */
const createNotification = async ({
  title,
  message,
  type = 'system',
  severity = 'info',
  relatedModel = '',
  relatedId = null,
  user = null,
}) => {
  try {
    return await Notification.create({
      title,
      message,
      type,
      severity,
      relatedModel,
      relatedId,
      actor: user?._id || null,
      actorName: user?.name || 'System',
    });
  } catch (error) {
    console.error('Failed to create notification:', error.message);
    return null;
  }
};

module.exports = { createNotification };
