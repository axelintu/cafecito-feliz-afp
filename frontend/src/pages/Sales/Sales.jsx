import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSale } from '../../context/SaleContext.jsx';
import { getProducts } from '../../services/productService.js';
import { registerSale } from '../../services/saleService.js';
import { ERROR_MESSAGES } from '../../constants/errorMessages.js';
import { PRODUCT_MESSAGES } from '../../constants/productMessages.js';
import { formatMoney } from '../../utils/formatMoney.js';
import { saleError } from '../../utils/saleErrors.js';
import Cart from './Cart.jsx';
import SaleCustomer from './SaleCustomer.jsx';
import SaleResult from './SaleResult.jsx';

function SearchTerm({search}) {
  return <span className="search-term">"{search}"</span>;
};

function ProductsList({ loading, error, products, search, cart, onAdd }) {
  if (loading) return <div>
    <p>{PRODUCT_MESSAGES.LOADING}</p>
    <progress />
  </div>;
  if (error) return <article>{ error }</article>;
  if (products.length === 0 && search) {
    return <article>
      { PRODUCT_MESSAGES.SEARCH_EMPTY }
      <SearchTerm search={ search } />
    </article>;
  }
  if (products.length === 0 && !search) {
    return <article>
      {PRODUCT_MESSAGES.EMPTY}
    </article>;
  }
  return (
    <>
      <table className="striped">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Existencia</th>
            <th className="product-list-action">Acción</th>
          </tr>
        </thead>
        <tbody>
          {
            products.map((product) => {
              // Nothing left to add: no stock, or all of it is in the cart
              const inCart = cart.find((item) => item.id === product.id);
              const soldOut = product.stock === 0
                || (inCart && inCart.quantity >= product.stock);
              return (
                <tr key={product.id} aria-disabled={ product.stock === 0 }>
                  <td>{product.name}</td>
                  <td>{formatMoney(product.price)}</td>
                  <td>{product.stock === 0
                    ? 'Sin stock'
                    : product.stock
                  }</td>
                  <td className="product-list-action">
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => onAdd(product)}
                    >Agregar</button>
                  </td>
                </tr>
              );
            })
          }
        </tbody>
      </table>
    </>
  );
}

const getErrorMessage = (err) => {
  return err.kind === 'NETWORK'
    ? ERROR_MESSAGES.NETWORK
    : PRODUCT_MESSAGES.LOADING_ERROR;
};

function Sales() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [hasProducts, setHasProducts] = useState(false);
  const [search, setSearch] = useState('');
  // Only there to load the products again with the same search, because the
  // stock changed
  const [reloads, setReloads] = useState(0);
  // { sale } or { error }: what happened with the last "Cobrar"
  const [result, setResult] = useState(null);
  const { logout } = useAuth();
  const {
    cart, dispatch, customer, setCustomer, registering, setRegistering,
  } = useSale();
  // "Agregar cliente" is in the cart and the search field in the customer
  // panel: this ref lets one put the cursor in the other.
  const customerSearchRef = useRef(null);
  const term = search.trim();

  function handleSearch(e) {
    setSearch(e.target.value);
  }

  function handleAdd(product) {
    setResult(null);
    dispatch({ type: 'add', product });
  }

  // The cart is emptied only after the API confirms. If it rejects the sale,
  // the cart and the customer stay so the seller can fix it.
  async function handleCheckout() {
    setRegistering(true);
    setResult(null);
    try {
      const sale = await registerSale(cart, customer);
      dispatch({ type: 'reset' });
      setCustomer(null);
      setResult({ sale });
    } catch (err) {
      if (err.kind === 'UNAUTHORIZED') {
        logout({ expired: true });
        return;
      }
      setResult({ error: saleError(err, cart) });
      // Without connection, loading again would only lose the list
      if (err.kind === 'NETWORK') return;
    } finally {
      setRegistering(false);
    }
    setReloads((count) => count + 1);
  }

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        setError(null);
        const response = await getProducts(term);
        if (cancelled) return;
        if (!term) setHasProducts(response.total > 0);
        setProducts(response.data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const searchDebounce = setTimeout(loadProducts, term ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(searchDebounce);
    };
  }, [term, reloads]);

  return (
    <>
      <h1>Ventas</h1>

      <form role="search" className="group"
        onSubmit={(e) => e.preventDefault()}>
        <input type="search" aria-label="Buscar productos"
          placeholder="Busca productos"
          value={search}
          onChange={handleSearch}
          disabled={loading || !hasProducts}
        />
      </form>

      {/* A disabled fieldset disables every button and field inside it */}
      <fieldset className="sales-layout" disabled={registering}>
        <section>
          <ProductsList loading={loading} error={error} products={products}
            search={term} cart={cart}
            onAdd={handleAdd}
          />
        </section>
        <div>
          <SaleCustomer customer={customer} onChange={setCustomer}
            searchRef={customerSearchRef} />
          <Cart cart={cart} dispatch={dispatch} customer={customer}
            onAddCustomer={() => customerSearchRef.current?.focus()}
            onCheckout={handleCheckout} registering={registering} />
          {/* Next to "Cobrar": above a long cart it would be off screen */}
          {result && <SaleResult {...result} />}
        </div>
      </fieldset>
    </>
  );
}

export default Sales;
