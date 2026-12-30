// The amounts of a sale. Money is calculated in whole cents, because decimals
// like 1.275 are not exact in JavaScript and lose a cent when rounded. The
// cart (frontend/src/cart/cart.js) rounds the same way, so the screen and the
// saved sale match.
const toCents = (amount) => Math.round(amount * 100);
const toMoney = (cents) => cents / 100;

const lineTotal = (unitPrice, quantity) =>
	toMoney(toCents(unitPrice) * quantity);

// The discount is rounded first and then subtracted: the three amounts always
// add up (contract: 14.50 at 5 % → 0.73 and 13.77).
const saleTotals = (items, discountPercent) => {
	const subtotal = items.reduce(
		(sum, item) => sum + toCents(item.unitPrice) * item.quantity, 0
	);
	const discount = Math.round(subtotal * discountPercent / 100);
	return {
		subtotal: toMoney(subtotal),
		discountPercent,
		discountAmount: toMoney(discount),
		total: toMoney(subtotal - discount),
	};
};

export { lineTotal, saleTotals };
