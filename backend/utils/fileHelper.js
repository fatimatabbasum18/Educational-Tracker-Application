const fs = require('fs');
const path = require('path');

/**
 * Safely remove an uploaded file inside /uploads when replaced or deleted.
 */
const removeUploadedFile = (relativeUrl) => {
  if (!relativeUrl || !relativeUrl.startsWith('/uploads/')) return;
  const targetPath = path.join(__dirname, '..', relativeUrl.replace(/^\//, ''));
  if (fs.existsSync(targetPath)) {
    fs.unlink(targetPath, (err) => {
      if (err) console.error('Failed to delete file:', targetPath, err.message);
    });
  }
};

module.exports = { removeUploadedFile };
