import { useState } from 'react';
import {
  parseQuantity,
  lineTotal,
  cartTotals,
} from '../../cart/cart.js';
import { formatMoney } from '../../utils/formatMoney.js';
import { discountReason } from '../../utils/customerText.js';
import { CART_MESSAGES } from '../../constants/cartMessages.js';

// One row of the cart. While the seller types, the field shows what they
// typed (draft); the cart only changes when they leave the field and the
// value is valid. If it is not, the draft is dropped and the field goes back
// to the last valid quantity, which is still in the cart.
function CartLine({ item, dispatch }) {
  const [draft, setDraft] = useState(null);
  const [message, setMessage] = useState('');
  const messageId = `cart-message-${item.id}`;

  const commitDraft = () => {
    if (draft === null) return;
    const result = parseQuantity(draft, item.stock);
    if (result.error) {
      setMessage(CART_MESSAGES[result.error]);
    } else {
      dispatch({ type: 'setQuantity', id: item.id, quantity: result.quantity });
      setMessage('');
    }
    setDraft(null);
  };

  const step = (type) => {
    dispatch({ type, id: item.id });
    setMessage('');
  };

  return (
    <tr>
      <td>
        {item.name}
        <br />
        <small>{formatMoney(item.price)}</small>
      </td>
      <td>
        <div className="cart-quantity">
          <button
            type="button"
            className="secondary"
            aria-label={`Quitar uno de ${item.name}`}
            disabled={item.quantity <= 1}
            onClick={() => step('decrement')}
          >-</button>
          <input
            type="text"
            inputMode="numeric"
            aria-label={`Cantidad de ${item.name}`}
            value={draft ?? String(item.quantity)}
            onChange={(event) => {
              setDraft(event.target.value);
              setMessage('');
            }}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? messageId : undefined}
          />
          <button
            type="button"
            className="secondary"
            aria-label={`Agregar uno de ${item.name}`}
            disabled={item.quantity >= item.stock}
            onClick={() => step('increment')}
          >+</button>
        </div>
        {message && (
          <small id={messageId} className="cart-message" role="alert">
            {message}
          </small>
        )}
      </td>
      <td className="cart-amount">{formatMoney(lineTotal(item))}</td>
      <td className="cart-amount">
        <button
          type="button"
          className="outline secondary"
          aria-label={`Eliminar ${item.name}`}
          onClick={() => dispatch({ type: 'remove', id: item.id })}
        >Eliminar</button>
      </td>
    </tr>
  );
}

// The totals are not state: they are calculated on every render from the cart
// and the customer, so they change on their own when either one does. They are
// what the seller tells the customer; the API calculates them again when the
// sale is registered, and its total is the one that counts.
function Cart({
  cart, dispatch, customer, onAddCustomer, onCheckout, registering,
}) {
  const { subtotal, discount, total } =
    cartTotals(cart, customer?.discountPercent);

  return (
    <article className="cart">
      <h2>Carrito</h2>
      {cart.length === 0 ? (
        <p>{CART_MESSAGES.EMPTY}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Cantidad</th>
              <th className="cart-amount">Importe</th>
              <th><span className="visually-hidden">Acción</span></th>
            </tr>
          </thead>
          <tbody>
            {cart.map((item) => (
              <CartLine key={item.id} item={item} dispatch={dispatch} />
            ))}
          </tbody>
        </table>
      )}
      {!customer && cart.length > 0 && (
        <div className="cart-add-customer">
          <p>{CART_MESSAGES.ADD_CUSTOMER}</p>
          <button
            type="button"
            className="secondary"
            onClick={onAddCustomer}
          >Agregar cliente</button>
        </div>
      )}
      <dl className="cart-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{formatMoney(subtotal)}</dd>
        </div>
        {customer && (
          <div>
            <dt>Descuento</dt>
            <dd>{formatMoney(discount)}</dd>
            <dd className="cart-discount-reason">
              ({discountReason(customer)})
            </dd>
          </div>
        )}
        <div>
          <dt>Total</dt>
          <dd><strong>{formatMoney(total)}</strong></dd>
        </div>
      </dl>
      <button
        type="button"
        disabled={cart.length === 0}
        aria-busy={registering}
        onClick={onCheckout}
      >Cobrar</button>
    </article>
  );
}

export default Cart;
