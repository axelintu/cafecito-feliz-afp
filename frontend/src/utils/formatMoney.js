// $40.00 style, in Mexican pesos. One formatter for the whole app.
const MONEY = new Intl.NumberFormat('es-MX', {
	style: 'currency',
	currency: 'MXN',
});

const formatMoney = (amount) => MONEY.format(amount);

export { formatMoney };
