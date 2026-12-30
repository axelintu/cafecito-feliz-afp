// The cart is a list of lines: { id, name, price, stock, quantity }. name,
// price and stock are copied from the catalog when the product is added, so
// the cart keeps working while the product list shows another search.

const initialCart = [];

const toLine = (product) => ({
	id: product.id,
	name: product.name,
	price: product.price,
	stock: product.stock,
	quantity: 1,
});

// Changes the quantity of one line, only if the new one is between 1 and the
// stock. The other lines are returned as they were (same object).
function withQuantity(cart, id, nextQuantity) {
	return cart.map((item) => {
		if (item.id !== id) return item;
		const quantity = nextQuantity(item);
		if (quantity < 1 || quantity > item.stock) return item;
		return { ...item, quantity };
	});
}

// Every action keeps the quantity between 1 and the stock. The buttons are
// already disabled at those limits; the reducer checks again so a double click
// or a stale button can never leave the cart in a state it should not have.
function cartReducer(cart, action) {
	switch (action.type) {
		case 'add': {
			const line = cart.find((item) => item.id === action.product.id);
			if (!line) {
				if (action.product.stock < 1) return cart;
				return [...cart, toLine(action.product)];
			}
			return cartReducer(cart, { type: 'increment', id: line.id });
		}
		case 'increment':
			return withQuantity(cart, action.id, (item) => item.quantity + 1);
		case 'decrement':
			return withQuantity(cart, action.id, (item) => item.quantity - 1);
		case 'setQuantity':
			return withQuantity(cart, action.id, () => action.quantity);
		case 'remove':
			return cart.filter((item) => item.id !== action.id);
		case 'reset':
			return initialCart;
		default:
			throw new Error(`Unknown cart action: ${action.type}`);
	}
}

// What the seller typed in a quantity field, checked when they leave it.
// Only whole numbers written with digits are valid: "-1", "a", "%", "1.5" and
// "" are not. The order of the checks decides which message they see.
const DIGITS = /^\d+$/;

function parseQuantity(text, stock) {
	const value = text.trim();
	if (!DIGITS.test(value)) return { error: 'INVALID' };
	const quantity = Number(value);
	if (quantity === 0) return { error: 'ZERO' };
	if (quantity > stock) return { error: 'OVER_STOCK' };
	return { quantity };
}

const lineTotal = (item) => roundCents(item.price * item.quantity);

const cartSubtotal = (cart) =>
	roundCents(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));

// What the seller charges. The percent comes from the API with the customer;
// without a customer it is 0. The discount is rounded to cents first and the
// total is subtracted from it, so the three amounts on screen always add up.
function cartTotals(cart, discountPercent = 0) {
	const subtotal = cartSubtotal(cart);
	const discount = percentOf(subtotal, discountPercent);
	return { subtotal, discount, total: roundCents(subtotal - discount) };
}

// Multiplied in whole cents: 5 % of $25.50 is 1.275, but 1.275 * 100 is
// 127.49999999999999 in JavaScript and would round to $1.27. With cents it is
// 2550 * 5 / 100 = 127.5, and rounds to $1.28.
function percentOf(amount, percent) {
	const cents = Math.round(amount * 100);
	return Math.round(cents * percent / 100) / 100;
}

// 0.1 + 0.2 is 0.30000000000000004 in JavaScript; money is kept in cents.
function roundCents(amount) {
	return Math.round(amount * 100) / 100;
}

export {
	initialCart,
	cartReducer,
	parseQuantity,
	lineTotal,
	cartSubtotal,
	cartTotals,
};
