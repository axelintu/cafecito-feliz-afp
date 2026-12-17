import Customer from '../models/Customer.js';
import { calculateDiscount } from '../services/discountService.js';
import { buildCustomerFilter } from '../utils/customerSearch.js';

const DUPLICATE_KEY = 11000;
// The contract's default page size. total says how many matched, so the
// seller knows when to type more.
const MAX_RESULTS = 20;

const toResponse = (customer) => ({
	...customer.toJSON(),
	discountPercent: calculateDiscount(customer.purchasesCount),
});

// GET /api/customers?q=. A repeated q (?q=a&q=b) arrives as an array and is
// ignored, like in the product search. _id breaks the tie between customers
// with the same name, so the order does not change between searches.
const getCustomers = async (req, res, next) => {
	try {
		const { q } = req.query;
		const filter = buildCustomerFilter(
			typeof q === 'string' ? q.trim() : ''
		);
		const [customers, total] = await Promise.all([
			Customer.find(filter)
				.sort({ name: 1, _id: 1 })
				.collation({ locale: 'es' })
				.limit(MAX_RESULTS),
			Customer.countDocuments(filter),
		]);
		res.status(200).json({ data: customers.map(toResponse), total });
	} catch (err) {
		next(err);
	}
};

// POST /api/customers. The body is already validated and phoneOrEmail is
// already normalized (customerRoutes.js), so the lookup finds the customer
// however the phone was typed.
// New → 201. Already registered → 200 with the existing customer, untouched:
// the original name and purchases stay (issue #6, decision 2).
const createCustomer = async (req, res, next) => {
	const { name, phoneOrEmail } = req.body;
	try {
		const existing = await Customer.findOne({ phoneOrEmail });
		if (existing) {
			return res.status(200).json(toResponse(existing));
		}

		const customer = await Customer.create({ name, phoneOrEmail });
		res.status(201).json(toResponse(customer));
	} catch (err) {
		// Two requests with the same contact at once: both miss findOne and
		// the unique index rejects the second create. It is still a duplicate.
		if (err.code === DUPLICATE_KEY) {
			const existing = await Customer.findOne({ phoneOrEmail });
			if (existing) return res.status(200).json(toResponse(existing));
		}
		next(err);
	}
};

export { getCustomers, createCustomer };
