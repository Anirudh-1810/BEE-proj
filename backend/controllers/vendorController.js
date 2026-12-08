import Vendor from '../models/Vendor.js';
import AppError from '../utils/AppError.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeWhatsapp = (value) => String(value || '').replace(/[^\d]/g, '');

/**
 * @desc    Get all vendors with optional search and category filters
 * @route   GET /api/vendors
 * @access  Private/Admin
 */
export const getVendors = async (req, res, next) => {
  try {
    const { search = '', category = '' } = req.query;
    const filter = {};

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { contactPerson: regex },
        { email: regex },
        { categorySupplied: regex },
      ];
    }

    if (category.trim() && category.trim().toLowerCase() !== 'all') {
      filter.categorySupplied = category.trim();
    }

    const [vendors, categories] = await Promise.all([
      Vendor.find(filter).sort({ createdAt: -1 }),
      Vendor.distinct('categorySupplied'),
    ]);

    res.status(200).json({
      success: true,
      vendors,
      categories: categories.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new vendor
 * @route   POST /api/vendors
 * @access  Private/Admin
 */
export const createVendor = async (req, res, next) => {
  try {
    const {
      name,
      contactPerson,
      whatsappNumber,
      email,
      categorySupplied,
      address,
    } = req.body;

    const cleanedWhatsapp = sanitizeWhatsapp(whatsappNumber);
    if (!cleanedWhatsapp) {
      return next(
        new AppError('WhatsApp number must include digits and country code', 400)
      );
    }

    const vendor = await Vendor.create({
      name,
      contactPerson,
      whatsappNumber: cleanedWhatsapp,
      email,
      categorySupplied: categorySupplied?.trim() || 'General',
      address: address || '',
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Vendor added successfully',
      vendor,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a vendor record
 * @route   PUT /api/vendors/:id
 * @access  Private/Admin
 */
export const updateVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return next(new AppError('Vendor not found', 404));
    }

    const {
      name,
      contactPerson,
      whatsappNumber,
      email,
      categorySupplied,
      address,
    } = req.body;

    if (name !== undefined) vendor.name = name;
    if (contactPerson !== undefined) vendor.contactPerson = contactPerson;
    if (whatsappNumber !== undefined) {
      const cleaned = sanitizeWhatsapp(whatsappNumber);
      if (!cleaned) {
        return next(
          new AppError('WhatsApp number must include digits and country code', 400)
        );
      }
      vendor.whatsappNumber = cleaned;
    }
    if (email !== undefined) vendor.email = email;
    if (categorySupplied !== undefined) {
      vendor.categorySupplied = categorySupplied.trim() || 'General';
    }
    if (address !== undefined) vendor.address = address;

    await vendor.save();

    res.status(200).json({
      success: true,
      message: 'Vendor updated successfully',
      vendor,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a vendor record
 * @route   DELETE /api/vendors/:id
 * @access  Private/Admin
 */
export const deleteVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return next(new AppError('Vendor not found', 404));
    }

    await vendor.deleteOne();

    res.status(200).json({
      success: true,
      message: `Vendor '${vendor.name}' removed successfully`,
    });
  } catch (error) {
    next(error);
  }
};
