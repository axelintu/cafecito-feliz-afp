import mongoose from 'mongoose';
import modelJsonOptions from './modelJsonOptions.js';

const productSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
			maxlength: 100,
			minlength: 2,
		},
		price: {
			type: Number,
			required: true,
			min: 0.01,
		},
		stock: {
			type: Number,
			required: true,
			default: 0,
			min: 0,
		},
		isActive: {
			type: Boolean,
			required: true,
			default: true,
		},
	},
	{
		timestamps: true,
		toJSON: modelJsonOptions,
	}
);

// One product per name, and "cafe latte" is the same as "Café Latte": with
// strength 1 the collation ignores case and accents (but in Spanish n and ñ
// are still different). The index is what guarantees it: with only a find()
// before saving, two requests at once would both pass.
productSchema.index(
	{ name: 1 },
	{ unique: true, collation: { locale: 'es', strength: 1 } }
);

const Product = mongoose.model('Product', productSchema);

export default Product;
