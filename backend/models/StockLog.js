import mongoose from 'mongoose';

const stockLogSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: {
        values: ['IN', 'OUT'],
        message: 'Stock log type must be IN or OUT',
      },
      required: true,
    },
    quantityChanged: {
      type: Number,
      required: true,
      min: [1, 'Quantity changed must be at least 1'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [250, 'Note cannot exceed 250 characters'],
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

stockLogSchema.index({ timestamp: -1 });
stockLogSchema.index({ product: 1, timestamp: -1 });

const StockLog = mongoose.model('StockLog', stockLogSchema);

export default StockLog;
