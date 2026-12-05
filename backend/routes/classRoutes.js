const express = require('express');
const { body } = require('express-validator');
const {
  getClasses,
  getClassById,
  createClass,
  updateClass,
  assignStudentsToClass,
  deleteClass,
} = require('../controllers/classController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getClasses);
router.get('/:id', getClassById);

router.post(
  '/',
  authorize('Admin'),
  [
    body('className').trim().notEmpty().withMessage('Class name is required'),
    body('classCode').trim().notEmpty().withMessage('Class code is required'),
    body('section').trim().notEmpty().withMessage('Section is required'),
    body('roomNumber').trim().notEmpty().withMessage('Room number is required'),
    body('academicYear').trim().notEmpty().withMessage('Academic year is required'),
  ],
  validateRequest,
  createClass
);

router.put('/:id', authorize('Admin'), updateClass);
router.post('/:id/assign-students', authorize('Admin'), assignStudentsToClass);
router.delete('/:id', authorize('Admin'), deleteClass);

module.exports = router;
