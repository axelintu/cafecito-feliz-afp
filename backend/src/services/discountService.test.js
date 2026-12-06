import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateDiscount } from './discountService.js';

describe('calculateDiscount', () => {
	// Every edge of every range, from the Sprint 4 plan (Validación 2, paso 1)
	const cases = [
		[0, 0],
		[1, 5],
		[3, 5],
		[4, 10],
		[7, 10],
		[8, 15],
		[20, 15],
	];
	for (const [purchases, expected] of cases) {
		test(`${purchases} purchases → ${expected} %`, () => {
			assert.equal(calculateDiscount(purchases), expected);
		});
	}
});
