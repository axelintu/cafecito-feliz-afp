import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
	toProduct,
	toFields,
	changedFields,
	productErrors,
} from './productForm.js';
import { PRODUCT_MESSAGES } from '../constants/productMessages.js';
import { ERROR_MESSAGES } from '../constants/errorMessages.js';

const latte = { id: 'a', name: 'Café Latte', price: 45, stock: 20 };

describe('toProduct', () => {
	test('converts the text of the inputs', () => {
		assert.deepEqual(
			toProduct({ name: ' Espresso ', price: '35.50', stock: ' 10 ' }),
			{ name: 'Espresso', price: 35.5, stock: 10 }
		);
	});

	test('keeps a negative number, so the API rejects that field', () => {
		const { price } = toProduct({ name: '', price: '-5', stock: '0' });
		assert.equal(price, -5);
	});

	for (const text of ['', '  ', 'abc', '12,50', '0x10', '1e3', '1.2.3']) {
		test(`"${text}" is not a number`, () => {
			assert.equal(
				toProduct({ name: '', price: text, stock: '0' }).price, null
			);
		});
	}
});

describe('changedFields (issue #11, criterion 3)', () => {
	test('a new price does not send the stock', () => {
		const edited = toProduct({ ...toFields(latte), price: '48' });
		assert.deepEqual(changedFields(latte, edited), { price: 48 });
	});

	test('the same values are not a change', () => {
		const edited = toProduct({ ...toFields(latte), price: '45.00' });
		assert.deepEqual(changedFields(latte, edited), {});
	});
});

describe('productErrors', () => {
	const duplicate = (isActive) => ({
		kind: 'UNKNOWN',
		status: 400,
		data: {
			error: 'Product already exists',
			details: [{ field: 'name', isActive }],
		},
	});

	test('a 422 puts each text next to its field', () => {
		const err = {
			kind: 'VALIDATION',
			status: 422,
			data: { details: [{ field: 'price' }, { field: 'stock' }] },
		};
		assert.deepEqual(productErrors(err), {
			fields: {
				price: PRODUCT_MESSAGES.INVALID_PRICE,
				stock: PRODUCT_MESSAGES.INVALID_STOCK,
			},
		});
	});

	test('a repeated name says if the other product is inactive', () => {
		assert.deepEqual(productErrors(duplicate(true)),
			{ fields: { name: PRODUCT_MESSAGES.DUPLICATE } });
		assert.deepEqual(productErrors(duplicate(false)),
			{ fields: { name: PRODUCT_MESSAGES.DUPLICATE_INACTIVE } });
	});

	test('the rest goes on top of the form', () => {
		assert.deepEqual(productErrors({ kind: 'UNKNOWN', status: 404 }),
			{ general: PRODUCT_MESSAGES.NOT_FOUND });
		assert.deepEqual(productErrors({ kind: 'UNKNOWN', status: 403 }),
			{ general: PRODUCT_MESSAGES.FORBIDDEN });
		assert.deepEqual(productErrors({ kind: 'NETWORK', status: null }),
			{ general: ERROR_MESSAGES.NETWORK });
	});
});
