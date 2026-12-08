import express from 'express';
import {
  getVendors,
  createVendor,
  updateVendor,
  deleteVendor,
} from '../controllers/vendorController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createVendorValidation,
  updateVendorValidation,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.route('/').get(getVendors).post(createVendorValidation, createVendor);

router.route('/:id').put(updateVendorValidation, updateVendor).delete(deleteVendor);

export default router;
