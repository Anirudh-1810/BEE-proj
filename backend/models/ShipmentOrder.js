import mongoose from 'mongoose';

const shipmentOrderSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product is required'],
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: [true, 'Vendor is required'],
  },
  quantityOrdered: {
    type: Number,
    required: [true, 'Quantity ordered is required'],
    min: [1, 'Quantity ordered must be at least 1'],
  },
  status: {
    type: String,
    enum: {
      values: ['Ordered', 'Received', 'Cancelled'],
      message: 'Status must be Ordered, Received, or Cancelled',
    },
    default: 'Ordered',
  },
  notes: {
    type: String,
    trim: true,
    default: '',
    maxlength: [300, 'Notes cannot exceed 300 characters'],
  },
  orderedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receivedAt: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

shipmentOrderSchema.index({ status: 1, createdAt: -1 });

const ShipmentOrder = mongoose.model('ShipmentOrder', shipmentOrderSchema);

export default ShipmentOrder;
