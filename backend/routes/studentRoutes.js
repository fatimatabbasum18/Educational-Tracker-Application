const express = require('express');
const { body } = require('express-validator');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { upload, setUploadFolder } = require('../config/multer');

const router = express.Router();

router.use(protect);

router.get('/', getStudents);
router.get('/:id', getStudentById);

router.post(
  '/',
  authorize('Admin'),
  setUploadFolder('students'),
  upload.single('profileImage'),
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('studentId').trim().notEmpty().withMessage('Student ID is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('dateOfBirth').notEmpty().withMessage('Date of birth is required'),
    body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Valid gender is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('classId').notEmpty().withMessage('Class assignment is required'),
    body('parentName').trim().notEmpty().withMessage('Parent/Guardian name is required'),
    body('parentContact').trim().notEmpty().withMessage('Parent contact is required'),
  ],
  validateRequest,
  createStudent
);

router.put(
  '/:id',
  authorize('Admin'),
  setUploadFolder('students'),
  upload.single('profileImage'),
  [
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('gender').optional().isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender value'),
    body('status')
      .optional()
      .isIn(['Active', 'Inactive', 'Graduated', 'Suspended'])
      .withMessage('Invalid student status'),
  ],
  validateRequest,
  updateStudent
);

router.delete('/:id', authorize('Admin'), deleteStudent);

module.exports = router;
