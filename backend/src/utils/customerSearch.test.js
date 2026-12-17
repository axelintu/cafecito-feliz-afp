import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomerFilter } from './customerSearch.js';

const customers = [
	{ name: 'María González', phoneOrEmail: '+56987654321' },
	{ name: 'Mario Gómez', phoneOrEmail: 'mariogomez@correo.com' },
	{ name: 'Rocío Miranda', phoneOrEmail: 'rocio.miranda@correo.com' },
];

// Applies the $or the way MongoDB does, without a database
const search = (text) => {
	const { $or } = buildCustomerFilter(text);
	return customers
		.filter((customer) => $or.some((condition) => {
			const [[field, regex]] = Object.entries(condition);
			return regex.test(customer[field]);
		}))
		.map((customer) => customer.name);
};

describe('buildCustomerFilter', () => {
	const cases = [
		['mar', ['María González', 'Mario Gómez']],
		['rocio', ['Rocío Miranda']],
		['ROCÍO', ['Rocío Miranda']],
		['+56987654321', ['María González']],
		['+56 9 8765-4321', ['María González']],
		['8765 4321', ['María González']],
		['@correo.com', ['Mario Gómez', 'Rocío Miranda']],
		['rocio.miranda', ['Rocío Miranda']],
		['Pedro', []],
	];
	for (const [text, expected] of cases) {
		test(`"${text}" finds ${expected.join(' and ') || 'nobody'}`, () => {
			assert.deepEqual(search(text), expected);
		});
	}

	test('only separators do not match everybody', () => {
		assert.deepEqual(search('--'), []);
	});

	test('an empty search has no filter', () => {
		assert.deepEqual(buildCustomerFilter(''), {});
	});
});
