import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { lineTotal, saleTotals } from './saleTotals.js';

const item = (unitPrice, quantity = 1) => ({ unitPrice, quantity });

describe('saleTotals', () => {
	// 2 Americano and 1 Latte, with every discount of the business rule
	const cases = [
		[0, 0, 125],
		[5, 6.25, 118.75],
		[10, 12.5, 112.5],
		[15, 18.75, 106.25],
	];
	for (const [discountPercent, discountAmount, total] of cases) {
		test(`${discountPercent} % of 125`, () => {
			assert.deepEqual(
				saleTotals([item(40, 2), item(45)], discountPercent),
				{ subtotal: 125, discountPercent, discountAmount, total }
			);
		});
	}

	test('matches the example of the API contract', () => {
		assert.deepEqual(saleTotals([item(5, 2), item(4.5)], 5), {
			subtotal: 14.5,
			discountPercent: 5,
			discountAmount: 0.73,
			total: 13.77,
		});
	});

	test('half a cent is not lost to floating point', () => {
		assert.equal(saleTotals([item(25.5)], 5).discountAmount, 1.28);
	});

	test('0.1 + 0.2 is 0.3', () => {
		assert.equal(saleTotals([item(0.1), item(0.2)], 0).subtotal, 0.3);
	});
});

test('lineTotal keeps the cents', () => {
	assert.equal(lineTotal(19.99, 3), 59.97);
});
