import Customer from '../models/Customer.js';
import { calculateDiscount } from '../services/discountService.js';

const DUPLICATE_KEY = 11000;

const toResponse = (customer) => ({
	...customer.toJSON(),
	discountPercent: calculateDiscount(customer.purchasesCount),
});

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

export { createCustomer };
