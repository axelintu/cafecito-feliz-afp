import express from 'express';
import { body } from 'express-validator';
import {
	getProducts,
	createProduct,
	updateProduct,
} from '../controllers/productController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import requireRole from '../middleware/requireRole.js';
import validate from '../middleware/validate.js';

const router = express.Router();

const hasCents = (value) => Math.round(value * 100) / 100 === value;

const validations = {
	name: (chain) => chain
		.isString().withMessage('name is required')
		.bail()
		// "Café  Latte " and "Café Latte" look the same on screen
		.customSanitizer((value) => value.trim().replace(/\s+/g, ' '))
		.custom((value) => value.length >= 2 && value.length <= 100)
		.withMessage('name must be between 2 and 100 characters'),
	// Numbers only: "45" is a 422, not a 45
	price: (chain) => chain
		.custom((value) => Number.isFinite(value) && value > 0)
		.withMessage('price must be a number greater than 0')
		.bail()
		.custom(hasCents)
		.withMessage('price must have at most 2 decimals'),
	stock: (chain) => chain
		.custom((value) => Number.isSafeInteger(value) && value >= 0)
		.withMessage('stock must be an integer greater than or equal to 0'),
};
const FIELDS = Object.keys(validations);

const createValidations = FIELDS.map(
	(field) => validations[field](body(field))
);

// In an update every field is optional, but there has to be one. null is not
// "missing": it is validated, and rejected.
const updateValidations = [
	body().custom((value) =>
		FIELDS.some((field) => value?.[field] !== undefined))
		.withMessage('send name, price or stock'),
	...FIELDS.map((field) => validations[field](body(field).optional())),
];

router.get('/', getProducts);
router.post(
	'/',
	authMiddleware,
	requireRole('Admin', 'Only admins can create products'),
	createValidations,
	validate,
	createProduct
);
router.put(
	'/:id',
	authMiddleware,
	requireRole('Admin', 'Only admins can update products'),
	updateValidations,
	validate,
	updateProduct
);

export default router;
