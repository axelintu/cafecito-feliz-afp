import { formatMoney } from '../../utils/formatMoney.js';
import { SALE_MESSAGES } from '../../constants/saleMessages.js';

// The answer to "Cobrar": the registered sale, or why it was not registered.
// The amounts are the ones the API saved, not the ones the cart showed.
function SaleResult({ sale, error }) {
  if (error) {
    return (
      <article className="sale-result is-error" role="alert">
        <strong>{error.title}</strong>
        <ul>
          {error.texts.map((text) => <li key={text}>{text}</li>)}
        </ul>
      </article>
    );
  }
  return (
    <article className="sale-result" role="status">
      <strong>{SALE_MESSAGES.REGISTERED}</strong>
      <p>Total: <strong>{formatMoney(sale.total)}</strong></p>
      <small>Folio: {sale.saleId}</small>
    </article>
  );
}

export default SaleResult;
