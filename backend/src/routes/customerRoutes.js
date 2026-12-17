import express from 'express';
import { body } from 'express-validator';
import isEmail from 'validator/lib/isEmail.js';
import {
	getCustomers,
	createCustomer,
} from '../controllers/customerController.js';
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
		// value.length, not isLength(): isLength counts an emoji as 1 and the
		// Mongoose schema (minlength/maxlength) as 2, so 60 emojis passed here
		// and failed on save with a 500. Now the API, the model and the
		// frontend count the same way.
		.custom((value) => value.length >= 2)
		.withMessage('name must be at least 2 characters')
		.bail()
		.custom((value) => value.length <= 100)
		.withMessage('name must be at most 100 characters'),
	body('phoneOrEmail')
		.isString().withMessage(INVALID_CONTACT)
		.bail()
		.customSanitizer(normalizePhoneOrEmail)
		.custom(isPhoneOrEmail),
];

router.get('/', getCustomers);
router.post('/', customerValidations, validate, createCustomer);

export default router;
