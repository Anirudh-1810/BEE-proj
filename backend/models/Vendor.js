import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vendor company name is required'],
      trim: true,
      maxlength: [120, 'Vendor name cannot exceed 120 characters'],
    },
    contactPerson: {
      type: String,
      required: [true, 'Contact person is required'],
      trim: true,
      maxlength: [100, 'Contact person cannot exceed 100 characters'],
    },
    whatsappNumber: {
      type: String,
      required: [true, 'WhatsApp number is required'],
      trim: true,
      maxlength: [25, 'WhatsApp number cannot exceed 25 characters'],
    },
    email: {
      type: String,
      required: [true, 'Vendor email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    categorySupplied: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [80, 'Category supplied cannot exceed 80 characters'],
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: [250, 'Address cannot exceed 250 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

vendorSchema.index({ name: 1, categorySupplied: 1 });

const Vendor = mongoose.model('Vendor', vendorSchema);

export default Vendor;
