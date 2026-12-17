import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
	cartReducer,
	parseQuantity,
	lineTotal,
	cartSubtotal,
	cartTotals,
} from './cart.js';

const americano = { id: 'a', name: 'Café Americano', price: 40, stock: 6 };
const latte = { id: 'l', name: 'Café Latte', price: 45, stock: 10 };
const te = { id: 't', name: 'Té Verde', price: 35, stock: 10 };

const line = (product, quantity) => ({ ...product, quantity });

describe('cartReducer', () => {
	test('add puts a new product with quantity 1', () => {
		const cart = cartReducer([], { type: 'add', product: americano });
		assert.deepEqual(cart, [line(americano, 1)]);
	});

	test('add on a product already in the cart adds 1', () => {
		const cart = cartReducer([line(americano, 1)],
			{ type: 'add', product: americano });
		assert.deepEqual(cart, [line(americano, 2)]);
	});

	test('add does not pass the stock', () => {
		const cart = [line(americano, 6)];
		assert.deepEqual(cartReducer(cart, { type: 'add', product: americano }),
			cart);
	});

	test('add ignores a product without stock', () => {
		const sinStock = { ...latte, stock: 0 };
		const cart = cartReducer([], { type: 'add', product: sinStock });
		assert.deepEqual(cart, []);
	});

	test('increment adds 1 and stops at the stock (criterion 7)', () => {
		let cart = [line(americano, 5)];
		cart = cartReducer(cart, { type: 'increment', id: 'a' });
		assert.equal(cart[0].quantity, 6);
		cart = cartReducer(cart, { type: 'increment', id: 'a' });
		assert.equal(cart[0].quantity, 6);
	});

	test('decrement takes 1 and stops at 1 (criterion 6)', () => {
		let cart = [line(americano, 2)];
		cart = cartReducer(cart, { type: 'decrement', id: 'a' });
		assert.equal(cart[0].quantity, 1);
		cart = cartReducer(cart, { type: 'decrement', id: 'a' });
		assert.equal(cart[0].quantity, 1);
	});

	test('setQuantity only accepts 1 to stock', () => {
		const cart = [line(americano, 5)];
		const set = (quantity) =>
			cartReducer(cart, { type: 'setQuantity', id: 'a', quantity })[0]
				.quantity;
		assert.equal(set(6), 6);
		assert.equal(set(7), 5);
		assert.equal(set(0), 5);
	});

	test('remove takes the line out (criterion 3)', () => {
		const cart = [line(americano, 1), line(latte, 1)];
		assert.deepEqual(cartReducer(cart, { type: 'remove', id: 'a' }),
			[line(latte, 1)]);
	});

	test('actions on one line leave the others alone', () => {
		const cart = [line(americano, 2), line(latte, 1), line(te, 1)];
		const next = cartReducer(cart, { type: 'decrement', id: 'a' });
		assert.equal(next[1], cart[1]);
		assert.equal(next[2], cart[2]);
	});

	test('reset empties the cart', () => {
		const cart = cartReducer([line(americano, 2)], { type: 'reset' });
		assert.deepEqual(cart, []);
	});

	test('an unknown action throws', () => {
		assert.throws(() => cartReducer([], { type: 'clear' }));
	});
});

describe('parseQuantity', () => {
	test('a whole number from 1 to stock is valid', () => {
		assert.deepEqual(parseQuantity('2', 6), { quantity: 2 });
		assert.deepEqual(parseQuantity(' 6 ', 6), { quantity: 6 });
	});

	test('0 has its own message (criterion 10)', () => {
		assert.deepEqual(parseQuantity('0', 6), { error: 'ZERO' });
		assert.deepEqual(parseQuantity('00', 6), { error: 'ZERO' });
	});

	test('more than the stock (criterion 9)', () => {
		assert.deepEqual(parseQuantity('7', 6), { error: 'OVER_STOCK' });
	});

	test('negative, letter, symbol, fraction, empty (criterion 11)', () => {
		for (const text of ['-1', 'a', '%', '1.5', '', '  ', '1e2', '+2']) {
			const result = parseQuantity(text, 6);
			assert.deepEqual(result, { error: 'INVALID' }, text);
		}
	});
});

describe('totals', () => {
	test('line total is price times quantity (criterion 1)', () => {
		assert.equal(lineTotal(line(americano, 2)), 80);
	});

	test('subtotal adds every line (criteria 1 and 3)', () => {
		assert.equal(cartSubtotal([line(americano, 2), line(latte, 1)]), 125);
		assert.equal(cartSubtotal([line(latte, 1)]), 45);
		assert.equal(cartSubtotal([]), 0);
	});

	test('cents do not drift', () => {
		const cafe = { id: 'c', price: 0.1, stock: 10 };
		const pan = { id: 'p', price: 0.2, stock: 10 };
		assert.equal(cartSubtotal([line(cafe, 1), line(pan, 1)]), 0.3);
	});
});

describe('cartTotals', () => {
	// 2 x Café Americano + 1 x Café Latte, as in the criteria of issue #8
	const cart = [line(americano, 2), line(latte, 1)];

	const cases = [
		[5, 6.25, 118.75, 'criterion 1'],
		[10, 12.5, 112.5, 'criteria 2 and 3'],
		[15, 18.75, 106.25, 'criterion 4'],
		[0, 0, 125, 'criterion 5'],
	];
	for (const [percent, discount, total, criterion] of cases) {
		test(`${percent} % of 125 (${criterion})`, () => {
			assert.deepEqual(cartTotals(cart, percent),
				{ subtotal: 125, discount, total });
		});
	}

	test('without a customer there is no discount (criterion 6)', () => {
		assert.deepEqual(cartTotals(cart),
			{ subtotal: 125, discount: 0, total: 125 });
	});

	test('half a cent rounds up, like the API contract', () => {
		const order = [line({ id: 'x', price: 14.5, stock: 1 }, 1)];
		assert.deepEqual(cartTotals(order, 5),
			{ subtotal: 14.5, discount: 0.73, total: 13.77 });
	});

	test('half a cent is not lost to floating point', () => {
		const order = [line({ id: 'x', price: 25.5, stock: 1 }, 1)];
		assert.equal(cartTotals(order, 5).discount, 1.28);
	});

	test('an empty cart is 0 even with a discount', () => {
		assert.deepEqual(cartTotals([], 15),
			{ subtotal: 0, discount: 0, total: 0 });
	});
});
