import apiClient from './apiClient.js';

const getProducts = async (q = '') => {
	const { data } = await apiClient.get('/products', { params: { q } });
	return data;
};

const createProduct = async (product) => {
	const { data } = await apiClient.post('/products', product);
	return data;
};

// changes has only the fields to change: the API leaves the others as they are
const updateProduct = async (id, changes) => {
	const { data } = await apiClient.put(`/products/${id}`, changes);
	return data;
};

export { getProducts, createProduct, updateProduct };
