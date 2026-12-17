import apiClient from './apiClient.js';

// Returns the status too: 201 means "registered" and 200 "already exists"
// (issue #6, decision 2), and the page shows a different message for each.
const createCustomer = async ({ name, phoneOrEmail }) => {
	const { status, data } = await apiClient.post('/customers', {
		name,
		phoneOrEmail,
	});
	return { status, customer: data };
};

// { data, total }: up to 20 customers and how many matched
const searchCustomers = async (q) => {
	const { data } = await apiClient.get('/customers', { params: { q } });
	return data;
};

export { createCustomer, searchCustomers };
