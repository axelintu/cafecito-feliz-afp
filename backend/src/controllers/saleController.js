import { registerSale, SaleError } from '../services/saleService.js';

const toResponse = (sale) => ({
	saleId: sale.id,
	customerId: sale.customerId,
	paymentMethod: sale.paymentMethod,
	items: sale.items,
	subtotal: sale.subtotal,
	discountPercent: sale.discountPercent,
	discountAmount: sale.discountAmount,
	total: sale.total,
	createdAt: sale.createdAt,
});

// POST /api/sales. The body is already validated (saleRoutes.js). Only these
// fields are read: prices or totals sent by the client are ignored.
const createSale = async (req, res, next) => {
	const { customerId = null, paymentMethod, items } = req.body;
	try {
		const sale = await registerSale({ customerId, paymentMethod, items });
		res.status(201).json(toResponse(sale));
	} catch (err) {
		if (err instanceof SaleError) {
			return res.status(400).json({
				error: err.message,
				details: err.details,
			});
		}
		next(err);
	}
};

export { createSale };
