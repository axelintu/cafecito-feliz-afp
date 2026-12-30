import { CUSTOMER_MESSAGES } from '../constants/customerMessages.js';

const purchasesCountText = (count) => count === 1
	? '1 compra acumulada'
	: `${count} compras acumuladas`;

// "3 compras acumuladas (5% de descuento)". The percent comes from the API:
// the frontend shows it and does not know the rule (issue #7, decision 4).
const purchasesText = ({ purchasesCount, discountPercent }) => {
	const purchases = purchasesCountText(purchasesCount);
	const discount = discountPercent > 0
		? `${discountPercent}% de descuento`
		: CUSTOMER_MESSAGES.NO_DISCOUNT;
	return `${purchases} (${discount})`;
};

// Why the customer gets that discount, next to the amount in the cart:
// "5%, 3 compras acumuladas de cliente frecuente" (issue #8)
const discountReason = ({ purchasesCount, discountPercent }) => {
	const purchases = purchasesCountText(purchasesCount);
	return discountPercent > 0
		? `${discountPercent}%, ${purchases} de cliente frecuente`
		: `0%, ${purchases}. ${CUSTOMER_MESSAGES.NO_DISCOUNT}`
			+ ' de cliente frecuente';
};

export { purchasesText, discountReason };
