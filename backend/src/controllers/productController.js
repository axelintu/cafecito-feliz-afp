import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { buildSearchRegex } from '../utils/searchRegex.js';

const DUPLICATE_KEY = 11000;
// Same collation as the unique index in Product.js
const SAME_NAME = { locale: 'es', strength: 1 };

const getProducts = async (req, res, next) => {
	try {
		const filters = { isActive: true };
		const {
			q = '',
		} = req.query;
		const searchTerm = typeof q === 'string'
			? q.trim()
			: '';
		if (searchTerm.length !== 0) {
			filters.name = buildSearchRegex(searchTerm);
		}

		const data = await Product.find(filters)
			.sort({ name: 1 })
			.collation({ locale: 'es' });
		const total = data?.length;
		res.status(200).json({
			data,
			total,
		});
	} catch (err) {
		next(err);
	}
};

// The name belongs to another product. isActive tells the admin why they may
// not see it in the list.
const sendDuplicate = async (name, res) => {
	const existing = await Product.findOne({ name }).collation(SAME_NAME);
	res.status(400).json({
		error: 'Product already exists',
		details: [{
			field: 'name',
			message: 'A product with this name already exists',
			existingProductId: existing?.id,
			isActive: existing?.isActive,
		}],
	});
};

// POST /api/products. The body is already validated (productRoutes.js).
const createProduct = async (req, res, next) => {
	const { name, price, stock } = req.body;
	try {
		const product = await Product.create({ name, price, stock });
		res.status(201).json(product);
	} catch (err) {
		if (err.code === DUPLICATE_KEY) return sendDuplicate(name, res);
		next(err);
	}
};

// PUT /api/products/:id. Only changes the fields it receives: saving a new
// price must not put back the stock that was sold while the form was open.
const updateProduct = async (req, res, next) => {
	const { id } = req.params;
	const changes = {};
	for (const field of ['name', 'price', 'stock']) {
		if (req.body[field] !== undefined) changes[field] = req.body[field];
	}
	try {
		const product = mongoose.isObjectIdOrHexString(id)
			? await Product.findByIdAndUpdate(
				id,
				{ $set: changes },
				{ returnDocument: 'after', runValidators: true }
			)
			: null;
		if (!product) {
			return res.status(404).json({ error: 'Product not found', id });
		}
		res.status(200).json(product);
	} catch (err) {
		if (err.code === DUPLICATE_KEY) return sendDuplicate(changes.name, res);
		next(err);
	}
};

export { getProducts, createProduct, updateProduct };
