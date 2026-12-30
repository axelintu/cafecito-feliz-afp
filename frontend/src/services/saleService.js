import apiClient from './apiClient.js';

// Only what was sold and to whom: the API looks up the prices and calculates
// the discount and the total. Its answer is what the customer pays.
const registerSale = async (cart, customer) => {
	const { data } = await apiClient.post('/sales', {
		customerId: customer?.id ?? null,
		items: cart.map(({ id, quantity }) => ({ productId: id, quantity })),
	});
	return data;
};

export { registerSale };
