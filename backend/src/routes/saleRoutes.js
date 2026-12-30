import express from 'express';
import { body } from 'express-validator';
import { createSale } from '../controllers/saleController.js';
import validate from '../middleware/validate.js';
import { PAYMENT_METHODS } from '../models/Sale.js';

const router = express.Router();

// 24 hexadecimal digits. Anything else would fail in Mongoose with a 500.
const isId = (value) =>
	typeof value === 'string' && /^[0-9a-f]{24}$/.test(value);

// Two lines of the same product would each pass the stock check on their own
const hasNoRepeatedProducts = (items) => {
	const ids = items.map((item) => item?.productId);
	return new Set(ids).size === ids.length;
};

const saleValidations = [
	body('customerId')
		.optional({ values: 'null' })
		.custom(isId).withMessage('customerId must be a valid id'),
	body('paymentMethod')
		.optional()
		// Not isIn(): it turns ["cash"] into "cash" and lets it through
		.custom((value) => PAYMENT_METHODS.includes(value))
		.withMessage(
			`paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}`
		),
	body('items')
		.isArray({ min: 1 })
		.withMessage('items cannot be empty (minimum 1 item required)')
		.bail()
		.custom(hasNoRepeatedProducts)
		.withMessage('items cannot repeat a product'),
	body('items.*.productId')
		.custom(isId).withMessage('productId must be a valid id'),
	body('items.*.quantity')
		.custom((value) => Number.isInteger(value) && value >= 1)
		.withMessage('quantity must be a positive integer'
			+ ' (greater than or equal to 1)'),
];

router.post('/', saleValidations, validate, createSale);

export default router;
