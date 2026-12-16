import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './db.conf.js';
import Customer from '../models/Customer.js';

const customers = [
	{
		name: 'María González',
		phoneOrEmail: '+56987654321',
		purchasesCount: 3
	},
	{
		name: 'Mario Gómez',
		phoneOrEmail: 'mariogomez@correo.com',
		purchasesCount: 0
	},
	{
		name: 'Rocío Miranda',
		phoneOrEmail: 'rocio.miranda@correo.com',
		purchasesCount: 8
	},
];

// Unlike the other seeds, this one deletes nothing: it creates these three
// customers or puts them back as they were, and leaves the rest alone.
const seed = async () => {
	await connectDB();

	try {
		for (const { phoneOrEmail, name, purchasesCount } of customers) {
			await Customer.updateOne(
				{ phoneOrEmail },
				{ $set: { name, purchasesCount } },
				{ upsert: true, runValidators: true }
			);
			console.log(
				`  ${name} — ${phoneOrEmail} — ${purchasesCount} compras`
			);
		}
		console.log('Seed de clientes completado');
	} catch (err) {
		console.error('Error al ejecutar el seed de clientes', err);
		process.exitCode = 1;
	} finally {
		await mongoose.disconnect();
	}
};

await seed();
