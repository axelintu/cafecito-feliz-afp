import mongoose from 'mongoose';

const PAYMENT_METHODS = ['cash', 'card', 'transfer'];

// name and price are copied from the product: if it changes later, this sale
// keeps saying what was sold and for how much.
const saleItemSchema = new mongoose.Schema(
	{
		productId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Product',
			required: true,
		},
		productName: { type: String, required: true },
		quantity: {
			type: Number,
			required: true,
			min: 1,
			validate: Number.isInteger,
		},
		unitPrice: { type: Number, required: true, min: 0 },
		lineTotal: { type: Number, required: true, min: 0 },
	},
	{ _id: false }
);

const saleSchema = new mongoose.Schema(
	{
		customerId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Customer',
			default: null,
		},
		paymentMethod: {
			type: String,
			enum: PAYMENT_METHODS,
			default: 'cash',
		},
		items: {
			type: [saleItemSchema],
			validate: (items) => items.length > 0,
		},
		subtotal: { type: Number, required: true, min: 0 },
		discountPercent: { type: Number, required: true, min: 0, max: 100 },
		discountAmount: { type: Number, required: true, min: 0 },
		total: { type: Number, required: true, min: 0 },
	},
	{ timestamps: true }
);

const Sale = mongoose.model('Sale', saleSchema);

export { PAYMENT_METHODS };
export default Sale;
