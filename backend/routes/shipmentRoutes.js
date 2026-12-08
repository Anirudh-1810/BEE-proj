import express from 'express';
import {
  getShipments,
  createShipment,
  receiveShipment,
  cancelShipment,
} from '../controllers/shipmentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { createShipmentValidation } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.route('/').get(getShipments).post(createShipmentValidation, createShipment);

router.put('/:id/receive', receiveShipment);
router.put('/:id/cancel', cancelShipment);

export default router;
