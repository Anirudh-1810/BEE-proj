import fs from 'fs';
import { body, validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

/**
 * Validate incoming request fields and clean up any uploaded file if validation fails.
 */
export const handleValidationErrors = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  if (req.file?.path && fs.existsSync(req.file.path)) {
    fs.unlink(req.file.path, () => {});
  }

  const formatted = result.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return next(new AppError(formatted[0].message, 400, formatted));
};

export const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'staff'])
    .withMessage('Role must be either admin or staff'),
  handleValidationErrors,
];

export const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

export const createProductValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required')
    .isLength({ max: 120 })
    .withMessage('Product name cannot exceed 120 characters'),
  body('sku')
    .trim()
    .notEmpty()
    .withMessage('SKU is required')
    .isLength({ max: 40 })
    .withMessage('SKU cannot exceed 40 characters'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isLength({ max: 60 })
    .withMessage('Category cannot exceed 60 characters'),
  body('quantity')
    .notEmpty()
    .withMessage('Quantity is required')
    .isInt({ min: 0 })
    .withMessage('Quantity must be a whole number of 0 or greater'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be 0 or greater'),
  body('lowStockThreshold')
    .optional({ values: 'falsy' })
    .isInt({ min: 0 })
    .withMessage('Low stock threshold must be a whole number of 0 or greater'),
  handleValidationErrors,
];

export const updateProductValidation = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product name cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Product name cannot exceed 120 characters'),
  body('sku')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('SKU cannot be empty')
    .isLength({ max: 40 })
    .withMessage('SKU cannot exceed 40 characters'),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty')
    .isLength({ max: 60 })
    .withMessage('Category cannot exceed 60 characters'),
  body('quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Quantity must be a whole number of 0 or greater'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be 0 or greater'),
  body('lowStockThreshold')
    .optional({ values: 'falsy' })
    .isInt({ min: 0 })
    .withMessage('Low stock threshold must be a whole number of 0 or greater'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 250 })
    .withMessage('Note cannot exceed 250 characters'),
  handleValidationErrors,
];
