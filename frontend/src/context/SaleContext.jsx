import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext.jsx';
import { cartReducer, initialCart } from '../cart/cart.js';
import { registerSale } from '../services/saleService.js';
import { saleError } from '../utils/saleErrors.js';

const SaleContext = createContext(null);

// The sale in progress: the cart, the linked customer and the checkout. It
// lives above the routes because the seller can leave Ventas in the middle of
// a sale (to register a customer, or while the API answers) and has to find it
// as it was, or its result, when they come back.
// It is only in memory: reloading the page starts over.
function SaleProvider({ children }) {
  const { user, logout } = useAuth();
  const [cart, dispatch] = useReducer(cartReducer, initialCart);
  const [customer, setCustomer] = useState(null);
  const [registering, setRegistering] = useState(false);
  // { sale } or { error }: what happened with the last "Cobrar"
  const [result, setResult] = useState(null);
  // Goes up when the stock may have changed, so Ventas loads the products again
  const [stockVersion, setStockVersion] = useState(0);
  const [sellerId, setSellerId] = useState(user?.userId);
  // The seller right now, for checkout: after its await, sellerId is still the
  // one from when "Cobrar" was pressed
  const currentSeller = useRef(sellerId);

  useEffect(() => {
    currentSeller.current = sellerId;
  }, [sellerId]);

  // Another person logged in: they must not get the previous seller's sale.
  // Done while rendering, not in an effect, so the old sale is never painted.
  // The same seller coming back after an expired session keeps theirs.
  if (user && user.userId !== sellerId) {
    setSellerId(user.userId);
    setCustomer(null);
    setRegistering(false);
    setResult(null);
    dispatch({ type: 'reset' });
  }

  // Changing the sale removes the result of the last "Cobrar": it was about
  // the sale as it was before.
  const changeCart = (action) => {
    setResult(null);
    dispatch(action);
  };

  const changeCustomer = (next) => {
    setResult(null);
    setCustomer(next);
  };

  // The cart is emptied only after the API confirms. If it rejects the sale,
  // the cart and the customer stay so the seller can fix it.
  const checkout = async () => {
    setRegistering(true);
    setResult(null);
    let sale;
    let err;
    try {
      sale = await registerSale(cart, customer);
    } catch (error) {
      err = error;
    }

    // Another seller logged in while waiting: this answer is not about theirs
    if (currentSeller.current !== sellerId) return;

    setRegistering(false);
    if (sale) {
      dispatch({ type: 'reset' });
      setCustomer(null);
      setResult({ sale });
    } else if (err.kind === 'UNAUTHORIZED') {
      logout({ expired: true });
      return;
    } else {
      setResult({ error: saleError(err, cart) });
      // Without connection, loading the products would only lose the list
      if (err.kind === 'NETWORK') return;
    }
    setStockVersion((version) => version + 1);
  };

  const value = {
    cart,
    changeCart,
    customer,
    changeCustomer,
    registering,
    result,
    stockVersion,
    checkout,
  };
  return <SaleContext.Provider value={value}>{children}</SaleContext.Provider>;
}

function useSale() {
  const ctx = useContext(SaleContext);
  if (!ctx) {
    throw new Error('useSale debe usarse dentro de <SaleProvider>');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export { SaleProvider, useSale };
