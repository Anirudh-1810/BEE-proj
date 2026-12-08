import express from 'express';
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from '../controllers/employeeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createEmployeeValidation,
  updateEmployeeValidation,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.route('/').get(getEmployees).post(createEmployeeValidation, createEmployee);

router
  .route('/:id')
  .put(updateEmployeeValidation, updateEmployee)
  .delete(deleteEmployee);

export default router;
