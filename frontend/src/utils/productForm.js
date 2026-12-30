import { PRODUCT_MESSAGES } from '../constants/productMessages.js';
import { ERROR_MESSAGES } from '../constants/errorMessages.js';

// Number('') is 0 and Number('0x10') is 16: only plain numbers are converted.
// Anything else is sent as null, and the API answers which field is wrong.
const NUMBER = /^-?\d*\.?\d+$/;
const toNumber = (text) => {
	const value = text.trim();
	return NUMBER.test(value) ? Number(value) : null;
};

// The inputs work with text and the API with numbers
const toProduct = ({ name, price, stock }) => ({
	name: name.trim(),
	price: toNumber(price),
	stock: toNumber(stock),
});

const toFields = (product) => ({
	name: product?.name ?? '',
	price: product ? String(product.price) : '',
	stock: product ? String(product.stock) : '',
});

// Only what the admin changed. Sending the whole form would put back the stock
// it had when it was opened, even if some was sold in the meantime.
const changedFields = (product, edited) => Object.fromEntries(
	Object.entries(edited).filter(([field, value]) => value !== product[field])
);

const FIELD_ERRORS = {
	name: PRODUCT_MESSAGES.INVALID_NAME,
	price: PRODUCT_MESSAGES.INVALID_PRICE,
	stock: PRODUCT_MESSAGES.INVALID_STOCK,
};

const duplicateText = ({ isActive } = {}) => isActive === false
	? PRODUCT_MESSAGES.DUPLICATE_INACTIVE
	: PRODUCT_MESSAGES.DUPLICATE;

// { fields, general }: the texts that go next to an input and the one that
// goes on top of the form
const productErrors = (err) => {
	const { error, details = [] } = err.data ?? {};
	if (err.kind === 'VALIDATION') {
		return {
			fields: Object.fromEntries(
				details.map(({ field }) => [field, FIELD_ERRORS[field]])
			),
		};
	}
	if (error === 'Product already exists') {
		return { fields: { name: duplicateText(details[0]) } };
	}
	if (err.status === 404) return { general: PRODUCT_MESSAGES.NOT_FOUND };
	if (err.status === 403) return { general: PRODUCT_MESSAGES.FORBIDDEN };
	return {
		general: err.kind === 'NETWORK'
			? ERROR_MESSAGES.NETWORK
			: ERROR_MESSAGES.UNEXPECTED,
	};
};

export { toProduct, toFields, changedFields, productErrors };
