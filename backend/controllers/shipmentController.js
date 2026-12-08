import ShipmentOrder from '../models/ShipmentOrder.js';
import Product from '../models/Product.js';
import Vendor from '../models/Vendor.js';
import StockLog from '../models/StockLog.js';
import AppError from '../utils/AppError.js';

const populateShipmentQuery = (query) =>
  query
    .populate('product', 'name sku quantity category price')
    .populate('vendor', 'name contactPerson whatsappNumber email')
    .populate('orderedBy', 'name email');

/**
 * @desc    Get all shipment orders populated with product and vendor details
 * @route   GET /api/shipments
 * @access  Private/Admin
 */
export const getShipments = async (req, res, next) => {
  try {
    const { status = '' } = req.query;
    const filter = {};

    if (status.trim() && ['Ordered', 'Received', 'Cancelled'].includes(status.trim())) {
      filter.status = status.trim();
    }

    const [shipments, allOrders] = await Promise.all([
      populateShipmentQuery(ShipmentOrder.find(filter).sort({ createdAt: -1 })),
      ShipmentOrder.find({}).select('status quantityOrdered').lean(),
    ]);

    const summary = allOrders.reduce(
      (acc, order) => {
        acc.total += 1;
        if (order.status === 'Ordered') {
          acc.ordered += 1;
          acc.pendingUnits += Number(order.quantityOrdered) || 0;
        } else if (order.status === 'Received') {
          acc.received += 1;
        } else if (order.status === 'Cancelled') {
          acc.cancelled += 1;
        }
        return acc;
      },
      { total: 0, ordered: 0, received: 0, cancelled: 0, pendingUnits: 0 }
    );

    res.status(200).json({
      success: true,
      shipments,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new restock shipment order
 * @route   POST /api/shipments
 * @access  Private/Admin
 */
export const createShipment = async (req, res, next) => {
  try {
    const { product: productId, vendor: vendorId, quantityOrdered, notes = '' } = req.body;

    const [product, vendor] = await Promise.all([
      Product.findById(productId),
      Vendor.findById(vendorId),
    ]);

    if (!product) {
      return next(new AppError('Selected product not found', 404));
    }
    if (!vendor) {
      return next(new AppError('Selected vendor not found', 404));
    }

    const order = await ShipmentOrder.create({
      product: product._id,
      vendor: vendor._id,
      quantityOrdered: Math.floor(Number(quantityOrdered)),
      status: 'Ordered',
      notes,
      orderedBy: req.user._id,
    });

    const populated = await populateShipmentQuery(ShipmentOrder.findById(order._id));

    res.status(201).json({
      success: true,
      message: 'Restock shipment order created',
      shipment: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a shipment order as Received, increment Product stock, and create an IN StockLog
 * @route   PUT /api/shipments/:id/receive
 * @access  Private/Admin
 */
export const receiveShipment = async (req, res, next) => {
  try {
    const order = await ShipmentOrder.findById(req.params.id).populate('vendor', 'name');
    if (!order) {
      return next(new AppError('Shipment order not found', 404));
    }

    if (order.status !== 'Ordered') {
      return next(
        new AppError(`Cannot receive shipment with status '${order.status}'`, 400)
      );
    }

    const product = await Product.findById(order.product);
    if (!product) {
      return next(
        new AppError('Associated product no longer exists in inventory', 404)
      );
    }

    order.status = 'Received';
    order.receivedAt = new Date();
    await order.save();

    product.quantity += order.quantityOrdered;
    await product.save();

    const vendorLabel = order.vendor?.name || 'Vendor';
    await StockLog.create({
      product: product._id,
      user: req.user._id,
      type: 'IN',
      quantityChanged: order.quantityOrdered,
      note: order.notes
        ? `Shipment received from ${vendorLabel}: ${order.notes}`
        : `Shipment received from ${vendorLabel}`,
    });

    const populated = await populateShipmentQuery(ShipmentOrder.findById(order._id));

    res.status(200).json({
      success: true,
      message: `Received ${order.quantityOrdered} units of ${product.name}`,
      shipment: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel an Ordered shipment
 * @route   PUT /api/shipments/:id/cancel
 * @access  Private/Admin
 */
export const cancelShipment = async (req, res, next) => {
  try {
    const order = await ShipmentOrder.findById(req.params.id);
    if (!order) {
      return next(new AppError('Shipment order not found', 404));
    }

    if (order.status !== 'Ordered') {
      return next(
        new AppError(`Cannot cancel shipment with status '${order.status}'`, 400)
      );
    }

    order.status = 'Cancelled';
    await order.save();

    const populated = await populateShipmentQuery(ShipmentOrder.findById(order._id));

    res.status(200).json({
      success: true,
      message: 'Shipment order cancelled',
      shipment: populated,
    });
  } catch (error) {
    next(error);
  }
};
