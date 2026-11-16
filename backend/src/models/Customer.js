import mongoose from 'mongoose';
import modelJsonOptions from './modelJsonOptions.js';

const customerSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
			minlength: 2,
			maxlength: 100,
			trim: true,
		},
		phoneOrEmail: {
			type: String,
			required: true,
			unique: true,
			lowercase: true,
			trim: true,
		},
		purchasesCount: {
			type: Number,
			default: 0,
			min: 0,
			validate: Number.isInteger,
		},
	},
	{
		timestamps: true,
		toJSON: modelJsonOptions,
	}
);

const Customer = mongoose.model('Customer', customerSchema);

export default Customer;
