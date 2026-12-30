import { createContext, useContext, useReducer, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { cartReducer, initialCart } from '../cart/cart.js';

const SaleContext = createContext(null);

// The sale in progress: the cart and the linked customer. It lives above the
// routes because the seller can leave Ventas in the middle of a sale (to
// register a customer) and has to find it as it was when they come back.
// It is only in memory: reloading the page starts over.
function SaleProvider({ children }) {
  const { user } = useAuth();
  const [cart, dispatch] = useReducer(cartReducer, initialCart);
  const [customer, setCustomer] = useState(null);
  // Here and not in Sales: if the seller leaves the page and comes back while
  // the sale is being registered, "Cobrar" is still disabled.
  const [registering, setRegistering] = useState(false);
  const [sellerId, setSellerId] = useState(user?.userId);

  // Another person logged in: they must not get the previous seller's sale.
  // Done while rendering, not in an effect, so the old sale is never painted.
  // The same seller coming back after an expired session keeps theirs.
  if (user && user.userId !== sellerId) {
    setSellerId(user.userId);
    setCustomer(null);
    dispatch({ type: 'reset' });
  }

  const value = {
    cart,
    dispatch,
    customer,
    setCustomer,
    registering,
    setRegistering,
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
