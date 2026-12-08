import Product from '../models/Product.js';
import StockLog from '../models/StockLog.js';
import { computeOwnerInsights, processChatMessage } from '../../chatbot/chatbotService.js';

/**
 * @desc    Handle a chatbot message with live inventory context and AI suggestions
 * @route   POST /api/chatbot/message
 * @access  Private
 */
export const sendChatbotMessage = async (req, res, next) => {
  try {
    const { message = '', marginPercent } = req.body;

    const result = await processChatMessage({
      message,
      user: req.user,
      Product,
      StockLog,
      marginPercent,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get owner analytics, profit charts data, best sellers, and AI suggestions
 * @route   GET /api/chatbot/insights
 * @access  Private
 */
export const getChatbotInsights = async (req, res, next) => {
  try {
    const { margin } = req.query;
    const insights = await computeOwnerInsights({
      Product,
      StockLog,
      marginPercent: margin,
    });

    const { products: _unusedProducts, ...publicInsights } = insights;

    res.status(200).json({
      success: true,
      ...publicInsights,
    });
  } catch (error) {
    next(error);
  }
};
