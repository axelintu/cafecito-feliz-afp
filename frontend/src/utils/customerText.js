import { CUSTOMER_MESSAGES } from '../constants/customerMessages.js';

// "3 compras acumuladas (5% de descuento)". The percent comes from the API:
// the frontend shows it and does not know the rule (issue #7, decision 4).
const purchasesText = ({ purchasesCount, discountPercent }) => {
	const purchases = purchasesCount === 1
		? '1 compra acumulada'
		: `${purchasesCount} compras acumuladas`;
	const discount = discountPercent > 0
		? `${discountPercent}% de descuento`
		: CUSTOMER_MESSAGES.NO_DISCOUNT;
	return `${purchases} (${discount})`;
};

export { purchasesText };
