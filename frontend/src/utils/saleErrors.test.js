import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { saleError } from './saleErrors.js';
import { ERROR_MESSAGES } from '../constants/errorMessages.js';
import { SALE_MESSAGES } from '../constants/saleMessages.js';

const cart = [{ id: 'a', name: 'Café Latte', quantity: 5 }];
const rejected = (error, details) =>
	({ kind: 'UNKNOWN', status: 400, data: { error, details } });

describe('saleError (issue #9, criterion 5)', () => {
	test('one text per product without enough stock', () => {
		const err = rejected('Insufficient stock', [
			{ productName: 'Café Latte', available: 2, requested: 5 },
			{ productName: 'Té Verde', available: 1, requested: 3 },
			{ productName: 'Capuchino', available: 0, requested: 1 },
		]);
		assert.deepEqual(saleError(err, cart).texts, [
			'De Café Latte quedan 2 y pediste 5',
			'De Té Verde queda 1 y pediste 3',
			'Capuchino se agotó. Elimínalo del carrito',
		]);
	});

	test('a missing product takes its name from the cart', () => {
		const err = rejected('Product not found', [{ productId: 'a' }]);
		assert.deepEqual(saleError(err, cart).texts,
			['Café Latte ya no está a la venta. Elimínalo del carrito']);
	});

	test('a missing customer', () => {
		const err = rejected('Customer not found', [{ customerId: 'x' }]);
		assert.deepEqual(saleError(err, cart).texts,
			[SALE_MESSAGES.CUSTOMER_NOT_FOUND]);
	});

	test('without an answer it does not say that the sale failed', () => {
		assert.deepEqual(saleError({ kind: 'NETWORK' }, cart), {
			title: SALE_MESSAGES.UNKNOWN,
			texts: [SALE_MESSAGES.NO_ANSWER],
		});
	});

	test('anything else is unexpected', () => {
		assert.deepEqual(saleError({ kind: 'SERVER' }, cart).texts,
			[ERROR_MESSAGES.UNEXPECTED]);
	});
});
