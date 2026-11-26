import fs from 'fs';
import Product from '../models/Product.js';
import StockLog from '../models/StockLog.js';
import AppError from '../utils/AppError.js';
import { removeLocalImage } from '../middleware/uploadMiddleware.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get paginated products with optional search and category filters
 * @route   GET /api/products
 * @access  Private
 */
export const getProducts = async (req, res, next) => {
  try {
    const { search = '', category = '', page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { sku: regex }, { category: regex }];
    }

    if (category.trim() && category.trim().toLowerCase() !== 'all') {
      filter.category = category.trim();
    }

    const [products, total, categories] = await Promise.all([
      Product.find(filter)
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
      Product.distinct('category'),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limitNum));

    res.status(200).json({
      success: true,
      products,
      categories: categories.sort((a, b) => a.localeCompare(b)),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Private
 */
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'createdBy',
      'name email role'
    );

    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new inventory product (Admin only)
 * @route   POST /api/products
 * @access  Private/Admin
 */
export const createProduct = async (req, res, next) => {
  try {
    const { name, sku, category, quantity, price, lowStockThreshold, note } = req.body;

    const parsedQuantity = Number(quantity);
    const parsedPrice = Number(price);
    const parsedThreshold =
      lowStockThreshold !== undefined && lowStockThreshold !== ''
        ? Number(lowStockThreshold)
        : 5;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

    const product = await Product.create({
      name,
      sku: sku.toUpperCase(),
      category,
      quantity: parsedQuantity,
      price: parsedPrice,
      lowStockThreshold: parsedThreshold,
      imageUrl,
      createdBy: req.user._id,
    });

    if (parsedQuantity > 0) {
      await StockLog.create({
        product: product._id,
        user: req.user._id,
        type: 'IN',
        quantityChanged: parsedQuantity,
        note: note?.trim() || 'Initial inventory created',
      });
    }

    const populatedProduct = await Product.findById(product._id).populate(
      'createdBy',
      'name email role'
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: populatedProduct,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    next(error);
  }
};

/**
 * @desc    Update product details (Admin) or adjust stock quantity (Admin/Staff)
 * @route   PUT /api/products/:id
 * @access  Private
 */
export const updateProduct = async (req, res, next) => {
  try {
    const { name, sku, category, quantity, price, lowStockThreshold, note } = req.body;

    // Staff can only adjust stock quantity (and optional stock log note)
    if (req.user.role !== 'admin') {
      const hasAdminOnlyFields =
        name !== undefined ||
        sku !== undefined ||
        category !== undefined ||
        price !== undefined ||
        (lowStockThreshold !== undefined && lowStockThreshold !== '') ||
        Boolean(req.file);

      if (hasAdminOnlyFields) {
        if (req.file?.path && fs.existsSync(req.file.path)) {
          fs.unlink(req.file.path, () => {});
        }
        return next(
          new AppError('Forbidden: staff can only adjust product stock quantity', 403)
        );
      }
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlink(req.file.path, () => {});
      }
      return next(new AppError('Product not found', 404));
    }

    const previousQuantity = product.quantity;

    if (name !== undefined) product.name = name;
    if (sku !== undefined) product.sku = sku.toUpperCase();
    if (category !== undefined) product.category = category;
    if (price !== undefined) product.price = Number(price);
    if (lowStockThreshold !== undefined && lowStockThreshold !== '') {
      product.lowStockThreshold = Number(lowStockThreshold);
    }

    if (quantity !== undefined) {
      const nextQuantity = Number(quantity);
      if (nextQuantity < 0) {
        if (req.file?.path && fs.existsSync(req.file.path)) {
          fs.unlink(req.file.path, () => {});
        }
        return next(new AppError('Quantity cannot be negative', 400));
      }
      product.quantity = nextQuantity;
    }

    let oldImageToDelete = null;
    if (req.file) {
      oldImageToDelete = product.imageUrl;
      product.imageUrl = `/uploads/${req.file.filename}`;
    }

    await product.save();

    if (oldImageToDelete) {
      removeLocalImage(oldImageToDelete);
    }

    const quantityDelta = product.quantity - previousQuantity;
    if (quantityDelta !== 0) {
      await StockLog.create({
        product: product._id,
        user: req.user._id,
        type: quantityDelta > 0 ? 'IN' : 'OUT',
        quantityChanged: Math.abs(quantityDelta),
        note:
          note?.trim() ||
          (quantityDelta > 0 ? 'Stock increased' : 'Stock reduced'),
      });
    }

    const updatedProduct = await Product.findById(product._id).populate(
      'createdBy',
      'name email role'
    );

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: updatedProduct,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    next(error);
  }
};

/**
 * @desc    Delete a product (Admin only)
 * @route   DELETE /api/products/:id
 * @access  Private/Admin
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    const imageToDelete = product.imageUrl;
    await product.deleteOne();

    if (imageToDelete) {
      removeLocalImage(imageToDelete);
    }

    res.status(200).json({
      success: true,
      message: `Product '${product.name}' deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get aggregated inventory statistics and low-stock products list
 * @route   GET /api/products/stats
 * @access  Private
 */
export const getProductStats = async (req, res, next) => {
  try {
    const [aggregated] = await Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStockUnits: { $sum: '$quantity' },
          totalValuation: {
            $sum: { $multiply: ['$quantity', '$price'] },
          },
          lowStockCount: {
            $sum: {
              $cond: [{ $lte: ['$quantity', '$lowStockThreshold'] }, 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalProducts: 1,
          totalStockUnits: 1,
          totalValuation: { $round: ['$totalValuation', 2] },
          lowStockCount: 1,
        },
      },
    ]);

    const lowStockProducts = await Product.find({
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
    })
      .select('name sku category quantity lowStockThreshold price imageUrl')
      .sort({ quantity: 1, name: 1 })
      .limit(15);

    res.status(200).json({
      success: true,
      stats: aggregated || {
        totalProducts: 0,
        totalStockUnits: 0,
        totalValuation: 0,
        lowStockCount: 0,
      },
      lowStockProducts,
    });
  } catch (error) {
    next(error);
  }
};
