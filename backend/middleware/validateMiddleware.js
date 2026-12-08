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

export const createEmployeeValidation = [
  body('employeeId')
    .trim()
    .notEmpty()
    .withMessage('Employee ID is required')
    .isLength({ max: 30 })
    .withMessage('Employee ID cannot exceed 30 characters'),
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 120 })
    .withMessage('Full name cannot exceed 120 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .isLength({ max: 30 })
    .withMessage('Phone number cannot exceed 30 characters'),
  body('designation')
    .trim()
    .notEmpty()
    .withMessage('Designation is required')
    .isLength({ max: 80 })
    .withMessage('Designation cannot exceed 80 characters'),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Department cannot exceed 80 characters'),
  body('joiningDate')
    .notEmpty()
    .withMessage('Joining date is required')
    .isISO8601()
    .withMessage('Joining date must be a valid date'),
  body('salary')
    .notEmpty()
    .withMessage('Salary is required')
    .isFloat({ min: 0 })
    .withMessage('Salary must be 0 or greater'),
  body('salaryDueDate')
    .notEmpty()
    .withMessage('Salary due date is required')
    .isISO8601()
    .withMessage('Salary due date must be a valid date'),
  body('paymentStatus')
    .optional()
    .isIn(['Paid', 'Pending', 'Overdue'])
    .withMessage('Payment status must be Paid, Pending, or Overdue'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 250 })
    .withMessage('Address cannot exceed 250 characters'),
  handleValidationErrors,
];

export const updateEmployeeValidation = [
  body('employeeId')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Employee ID cannot be empty')
    .isLength({ max: 30 })
    .withMessage('Employee ID cannot exceed 30 characters'),
  body('fullName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Full name cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Full name cannot exceed 120 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Phone number cannot be empty')
    .isLength({ max: 30 })
    .withMessage('Phone number cannot exceed 30 characters'),
  body('designation')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Designation cannot be empty')
    .isLength({ max: 80 })
    .withMessage('Designation cannot exceed 80 characters'),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Department cannot exceed 80 characters'),
  body('joiningDate')
    .optional()
    .isISO8601()
    .withMessage('Joining date must be a valid date'),
  body('salary')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Salary must be 0 or greater'),
  body('salaryDueDate')
    .optional()
    .isISO8601()
    .withMessage('Salary due date must be a valid date'),
  body('paymentStatus')
    .optional()
    .isIn(['Paid', 'Pending', 'Overdue'])
    .withMessage('Payment status must be Paid, Pending, or Overdue'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 250 })
    .withMessage('Address cannot exceed 250 characters'),
  handleValidationErrors,
];

export const createVendorValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Vendor company name is required')
    .isLength({ max: 120 })
    .withMessage('Vendor name cannot exceed 120 characters'),
  body('contactPerson')
    .trim()
    .notEmpty()
    .withMessage('Contact person is required')
    .isLength({ max: 100 })
    .withMessage('Contact person cannot exceed 100 characters'),
  body('whatsappNumber')
    .trim()
    .notEmpty()
    .withMessage('WhatsApp number is required')
    .isLength({ max: 25 })
    .withMessage('WhatsApp number cannot exceed 25 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Vendor email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('categorySupplied')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Category supplied cannot exceed 80 characters'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 250 })
    .withMessage('Address cannot exceed 250 characters'),
  handleValidationErrors,
];

export const updateVendorValidation = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Vendor company name cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Vendor name cannot exceed 120 characters'),
  body('contactPerson')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Contact person cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Contact person cannot exceed 100 characters'),
  body('whatsappNumber')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('WhatsApp number cannot be empty')
    .isLength({ max: 25 })
    .withMessage('WhatsApp number cannot exceed 25 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('categorySupplied')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Category supplied cannot exceed 80 characters'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 250 })
    .withMessage('Address cannot exceed 250 characters'),
  handleValidationErrors,
];

export const createShipmentValidation = [
  body('product')
    .notEmpty()
    .withMessage('Product is required')
    .isMongoId()
    .withMessage('Invalid product ID'),
  body('vendor')
    .notEmpty()
    .withMessage('Vendor is required')
    .isMongoId()
    .withMessage('Invalid vendor ID'),
  body('quantityOrdered')
    .notEmpty()
    .withMessage('Quantity ordered is required')
    .isInt({ min: 1 })
    .withMessage('Quantity ordered must be a whole number of at least 1'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters'),
  handleValidationErrors,
];
