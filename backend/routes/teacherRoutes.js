const express = require('express');
const { body } = require('express-validator');
const {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  assignTeacherToClass,
  deleteTeacher,
} = require('../controllers/teacherController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { upload, setUploadFolder } = require('../config/multer');

const router = express.Router();

router.use(protect);

router.get('/', getTeachers);
router.get('/:id', getTeacherById);

router.post(
  '/',
  authorize('Admin'),
  setUploadFolder('teachers'),
  upload.single('profileImage'),
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('qualification').trim().notEmpty().withMessage('Qualification is required'),
    body('experience').isNumeric().withMessage('Experience must be a number'),
    body('address').trim().notEmpty().withMessage('Address is required'),
  ],
  validateRequest,
  createTeacher
);

router.put(
  '/:id',
  authorize('Admin'),
  setUploadFolder('teachers'),
  upload.single('profileImage'),
  [
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('experience').optional().isNumeric().withMessage('Experience must be a number'),
  ],
  validateRequest,
  updateTeacher
);

router.post(
  '/:id/assign-class',
  authorize('Admin'),
  [body('classId').notEmpty().withMessage('Class ID is required')],
  validateRequest,
  assignTeacherToClass
);

router.delete('/:id', authorize('Admin'), deleteTeacher);

module.exports = router;
