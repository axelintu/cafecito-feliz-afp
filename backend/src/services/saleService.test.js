import { afterEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import Customer from '../models/Customer.js';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import { registerSale, SaleError } from './saleService.js';

const AMERICANO = 'a'.repeat(24);
const LATTE = 'b'.repeat(24);
const ROCIO = 'c'.repeat(24);

// The models are replaced by an object in memory: these tests are about what
// is left in the "database" when a write fails, and need no MongoDB.
const fakeDatabase = () => {
	const db = {
		stock: { [AMERICANO]: 6, [LATTE]: 20 },
		purchases: 3,
		sales: [],
	};
	mock.method(Product, 'find', async ({ _id }) => _id.$in.map((id) => ({
		_id: id,
		id,
		name: id === LATTE ? 'Café Latte' : 'Café Americano',
		price: id === LATTE ? 45 : 40,
		stock: db.stock[id],
	})));
	mock.method(Product, 'updateOne', async (filter, { $inc }) => {
		const enough = db.stock[filter._id] >= (filter.stock?.$gte ?? 0);
		if (enough) db.stock[filter._id] += $inc.stock;
		return { modifiedCount: enough ? 1 : 0 };
	});
	mock.method(Customer, 'exists', async () => true);
	mock.method(Customer, 'findOneAndUpdate', async (filter, { $inc }) => {
		const before = { purchasesCount: db.purchases };
		db.purchases += $inc.purchasesCount;
		return before;
	});
	mock.method(Customer, 'updateOne', async (filter, { $inc }) => {
		db.purchases += $inc.purchasesCount;
	});
	mock.method(Sale, 'create', async (sale) => {
		db.sales.push(sale);
		return sale;
	});
	return db;
};

const order = {
	customerId: ROCIO,
	items: [
		{ productId: AMERICANO, quantity: 2 },
		{ productId: LATTE, quantity: 1 },
	],
};

describe('registerSale', () => {
	afterEach(() => mock.restoreAll());

	test('takes the stock, adds the purchase and saves', async () => {
		const db = fakeDatabase();
		const sale = await registerSale(order);
		assert.equal(sale.total, 118.75);
		assert.deepEqual(db.stock, { [AMERICANO]: 4, [LATTE]: 19 });
		assert.equal(db.purchases, 4);
		assert.equal(db.sales.length, 1);
	});

	test('selling exactly the stock leaves it in 0', async () => {
		const db = fakeDatabase();
		await registerSale({ items: [{ productId: AMERICANO, quantity: 6 }] });
		assert.equal(db.stock[AMERICANO], 0);
	});

	test('if the sale is not saved, everything is undone', async () => {
		const db = fakeDatabase();
		mock.method(Sale, 'create', async () => {
			throw new Error('write failed');
		});
		await assert.rejects(registerSale(order), /write failed/);
		assert.deepEqual(db.stock, { [AMERICANO]: 6, [LATTE]: 20 });
		assert.equal(db.purchases, 3);
	});

	test('if another sale took the last one, the first product is given back',
		async () => {
			const db = fakeDatabase();
			// After the check, and before the Latte is taken
			mock.method(Customer, 'exists', async () => {
				queueMicrotask(() => { db.stock[LATTE] = 0; });
				return true;
			});
			await assert.rejects(registerSale(order), (err) => {
				assert.ok(err instanceof SaleError);
				assert.equal(err.message, 'Insufficient stock');
				assert.equal(err.details[0].available, 0);
				return true;
			});
			assert.deepEqual(db.stock, { [AMERICANO]: 6, [LATTE]: 0 });
			assert.equal(db.purchases, 3);
			assert.equal(db.sales.length, 0);
		});
});
