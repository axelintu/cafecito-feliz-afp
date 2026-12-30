import Customer from '../models/Customer.js';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import { calculateDiscount } from './discountService.js';
import { lineTotal, saleTotals } from './saleTotals.js';

// A sale that breaks a business rule. The controller answers it with a 400.
class SaleError extends Error {
	constructor(error, details) {
		super(error);
		this.details = details;
	}
}

const stockDetail = (product, requested) => ({
	productId: product.id,
	productName: product.name,
	available: product.stock,
	requested,
	message: `Only ${product.stock} available, requested ${requested}`,
});

// The products of the sale, in the order of items. A deactivated product
// counts as missing: it is not for sale anymore.
const findProducts = async (items) => {
	const found = await Product.find({
		_id: { $in: items.map((item) => item.productId) },
		isActive: true,
	});
	const byId = new Map(found.map((product) => [product.id, product]));

	const missing = items.filter((item) => !byId.has(item.productId));
	if (missing.length > 0) {
		throw new SaleError('Product not found', missing.map((item) => ({
			productId: item.productId,
			message: 'Product does not exist',
		})));
	}
	return items.map((item) => byId.get(item.productId));
};

const customerNotFound = (customerId) =>
	new SaleError('Customer not found', [
		{ customerId, message: 'Customer does not exist' },
	]);

// Everything that can be rejected without writing is checked first, so a
// normal error never touches the database.
const checkSale = async (customerId, items) => {
	const products = await findProducts(items);
	if (customerId && !await Customer.exists({ _id: customerId })) {
		throw customerNotFound(customerId);
	}
	const details = items
		.map((item, index) => ({ item, product: products[index] }))
		.filter(({ item, product }) => item.quantity > product.stock)
		.map(({ item, product }) => stockDetail(product, item.quantity));
	if (details.length > 0) throw new SaleError('Insufficient stock', details);
	return products;
};

// Takes the units only if there are still enough. The check and the
// subtraction are one operation in MongoDB, so two sales at the same time
// cannot both take the last one.
const takeStock = async (product, quantity) => {
	const { modifiedCount } = await Product.updateOne(
		{ _id: product._id, isActive: true, stock: { $gte: quantity } },
		{ $inc: { stock: -quantity } }
	);
	if (modifiedCount === 1) return;

	// Sold or deactivated after checkSale
	const [current] = await findProducts([{ productId: product.id }]);
	throw new SaleError('Insufficient stock', [stockDetail(current, quantity)]);
};

// Adds the purchase and returns how many the customer had before: that is
// the count that decides the discount of this sale.
const addPurchase = async (customerId) => {
	const before = await Customer.findOneAndUpdate(
		{ _id: customerId },
		{ $inc: { purchasesCount: 1 } },
		{ returnDocument: 'before' }
	);
	if (!before) throw customerNotFound(customerId);
	return before.purchasesCount;
};

// Registers the sale: takes the stock, adds the purchase and saves. The prices
// and the discount come from the database, never from the request.
//
// These are writes to three collections. A transaction would undo them
// together, but MongoDB only has transactions in a replica set and this
// project runs a single server. So each write leaves here how to undo it, and
// if a later one fails they are undone. What this does not cover: the process
// dying halfway, or MongoDB saving the sale and its answer getting lost.
const registerSale = async ({ customerId, paymentMethod, items }) => {
	const products = await checkSale(customerId, items);
	const undo = [];

	try {
		for (const [index, { quantity }] of items.entries()) {
			const product = products[index];
			await takeStock(product, quantity);
			undo.push(() => Product.updateOne(
				{ _id: product._id }, { $inc: { stock: quantity } }
			));
		}

		let discountPercent = 0;
		if (customerId) {
			discountPercent = calculateDiscount(await addPurchase(customerId));
			undo.push(() => Customer.updateOne(
				{ _id: customerId }, { $inc: { purchasesCount: -1 } }
			));
		}

		const saleItems = items.map(({ quantity }, index) => {
			const { _id, name, price } = products[index];
			return {
				productId: _id,
				productName: name,
				quantity,
				unitPrice: price,
				lineTotal: lineTotal(price, quantity),
			};
		});
		return await Sale.create({
			customerId,
			paymentMethod,
			items: saleItems,
			...saleTotals(saleItems, discountPercent),
		});
	} catch (err) {
		// allSettled: if one cannot be undone, the others still are
		const results = await Promise.allSettled(undo.map((step) => step()));
		for (const { status, reason } of results) {
			if (status === 'rejected') {
				console.error('Could not undo part of a sale', reason);
			}
		}
		throw err;
	}
};

export { registerSale, SaleError };
