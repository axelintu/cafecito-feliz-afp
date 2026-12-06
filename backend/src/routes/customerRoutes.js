import express from 'express';
import { body } from 'express-validator';
import isEmail from 'validator/lib/isEmail.js';
import { createCustomer } from '../controllers/customerController.js';
import validate from '../middleware/validate.js';
import { normalizePhoneOrEmail } from '../utils/normalizePhoneOrEmail.js';

const router = express.Router();

const PHONE = /^\+\d+$/;
const INVALID_CONTACT = 'must be a valid email or phone number';

// One custom validator instead of oneOf: oneOf reports its error without a
// path, so validate() would send it without a field.
const isPhoneOrEmail = (value) => {
	const valid = value.startsWith('+') ? PHONE.test(value) : isEmail(value);
	if (!valid) throw new Error(INVALID_CONTACT);
	return true;
};

// Each chain runs in order: phoneOrEmail is cleaned before it is checked, or
// "+56 9 8765 4321" would get a 422. bail() stops a chain at its first error,
// so a non-string never reaches trim() or the sanitizer.
const customerValidations = [
	body('name')
		.isString().withMessage('name is required')
		.bail()
		.trim()
		.isLength({ min: 2 }).withMessage('name must be at least 2 characters')
		.bail()
		.isLength({ max: 100 })
		.withMessage('name must be at most 100 characters'),
	body('phoneOrEmail')
		.isString().withMessage(INVALID_CONTACT)
		.bail()
		.customSanitizer(normalizePhoneOrEmail)
		.custom(isPhoneOrEmail),
];

router.post('/', customerValidations, validate, createCustomer);

export default router;
