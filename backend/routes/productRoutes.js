import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductStats,
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadProductImage } from '../middleware/uploadMiddleware.js';
import {
  createProductValidation,
  updateProductValidation,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

// Must come before /:id so 'stats' is not treated as an ObjectId
router.get('/stats', getProductStats);

router
  .route('/')
  .get(getProducts)
  .post(
    authorize('admin'),
    uploadProductImage.single('image'),
    createProductValidation,
    createProduct
  );

router
  .route('/:id')
  .get(getProductById)
  .put(
    uploadProductImage.single('image'),
    updateProductValidation,
    updateProduct
  )
  .delete(authorize('admin'), deleteProduct);

export default router;
