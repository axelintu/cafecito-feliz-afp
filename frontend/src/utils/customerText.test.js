import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { purchasesText, discountReason } from './customerText.js';

describe('purchasesText', () => {
	const cases = [
		[3, 5, '3 compras acumuladas (5% de descuento)'],
		[0, 0, '0 compras acumuladas (Aún no hay descuento)'],
		[8, 15, '8 compras acumuladas (15% de descuento)'],
		[1, 5, '1 compra acumulada (5% de descuento)'],
	];
	for (const [purchasesCount, discountPercent, expected] of cases) {
		test(expected, () => {
			assert.equal(
				purchasesText({ purchasesCount, discountPercent }),
				expected
			);
		});
	}
});

describe('discountReason (issue #8)', () => {
	const cases = [
		[3, 5, '5%, 3 compras acumuladas de cliente frecuente'],
		[4, 10, '10%, 4 compras acumuladas de cliente frecuente'],
		[8, 15, '15%, 8 compras acumuladas de cliente frecuente'],
		[1, 5, '5%, 1 compra acumulada de cliente frecuente'],
		[0, 0, '0%, 0 compras acumuladas. '
			+ 'Aún no hay descuento de cliente frecuente'],
	];
	for (const [purchasesCount, discountPercent, expected] of cases) {
		test(expected, () => {
			assert.equal(
				discountReason({ purchasesCount, discountPercent }),
				expected
			);
		});
	}
});
