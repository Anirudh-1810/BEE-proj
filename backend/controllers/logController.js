import StockLog from '../models/StockLog.js';

/**
 * @desc    Get recent stock movement logs
 * @route   GET /api/logs
 * @access  Private
 */
export const getStockLogs = async (req, res, next) => {
  try {
    const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (req.query.type && ['IN', 'OUT'].includes(req.query.type.toUpperCase())) {
      filter.type = req.query.type.toUpperCase();
    }

    const [logs, total] = await Promise.all([
      StockLog.find(filter)
        .populate('product', 'name sku category')
        .populate('user', 'name email role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limitNum),
      StockLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      logs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
};
