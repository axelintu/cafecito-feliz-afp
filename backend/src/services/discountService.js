// Discount for a returning customer, from the API contract
// ("Regla de negocio: descuento a cliente recurrente"):
// 0 purchases → 0 %, 1–3 → 5 %, 4–7 → 10 %, 8 or more → 15 %.
// It is computed every time a customer is sent, never saved (issue #6,
// decision 3), so it cannot go stale as purchasesCount grows.
const calculateDiscount = (purchasesCount) => {
	if (purchasesCount >= 8) return 15;
	if (purchasesCount >= 4) return 10;
	if (purchasesCount >= 1) return 5;
	return 0;
};

export { calculateDiscount };
