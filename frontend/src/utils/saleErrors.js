import { ERROR_MESSAGES } from '../constants/errorMessages.js';
import { SALE_MESSAGES } from '../constants/saleMessages.js';

const stockText = ({ productName, available, requested }) => {
	if (available === 0) {
		return `${productName} se agotó. Elimínalo del carrito`;
	}
	const left = available === 1 ? 'queda 1' : `quedan ${available}`;
	return `De ${productName} ${left} y pediste ${requested}`;
};

const missingText = (productId, cart) => {
	const name = cart.find((item) => item.id === productId)?.name
		?? 'Un producto';
	return `${name} ya no está a la venta. Elimínalo del carrito`;
};

// One text per problem. The API says which rule failed in error and the
// products in details; the texts are ours.
const reasons = (err, cart) => {
	const { error, details = [] } = err.data ?? {};
	if (error === 'Insufficient stock') return details.map(stockText);
	if (error === 'Product not found') {
		return details.map(({ productId }) => missingText(productId, cart));
	}
	if (error === 'Customer not found') {
		return [SALE_MESSAGES.CUSTOMER_NOT_FOUND];
	}
	return [ERROR_MESSAGES.UNEXPECTED];
};

// What the seller reads when "Cobrar" fails
const saleError = (err, cart) => err.kind === 'NETWORK'
	? { title: SALE_MESSAGES.UNKNOWN, texts: [SALE_MESSAGES.NO_ANSWER] }
	: { title: SALE_MESSAGES.NOT_REGISTERED, texts: reasons(err, cart) };

export { saleError };
