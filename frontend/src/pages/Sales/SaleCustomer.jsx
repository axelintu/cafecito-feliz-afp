import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { searchCustomers } from '../../services/customerService.js';
import { formatPhone } from '../../utils/formatPhone.js';
import { purchasesText } from '../../utils/customerText.js';
import { CUSTOMER_MESSAGES } from '../../constants/customerMessages.js';
import { ERROR_MESSAGES } from '../../constants/errorMessages.js';

const MIN_LENGTH = 2;
const DEBOUNCE_MS = 300;

// What is under the search field. result is the last answer and remembers
// which term it is for: if the field already says something else, it is old
// and "Buscando..." is shown instead.
function SearchResults({ term, result, onSelect, onRetry }) {
  const navigate = useNavigate();

  if (!term) return null;
  if (term.length < MIN_LENGTH) return <p>{CUSTOMER_MESSAGES.TOO_SHORT}</p>;
  if (result?.term !== term) return <p>{CUSTOMER_MESSAGES.SEARCHING}</p>;
  if (result.error) {
    return (
      <>
        <p>{result.error}</p>
        <button type="button" className="secondary" onClick={onRetry}>
          Reintentar
        </button>
      </>
    );
  }
  if (result.customers.length === 0) {
    return (
      <>
        <p>
          {CUSTOMER_MESSAGES.SEARCH_EMPTY}
          <span className="search-term">"{term}"</span>
        </p>
        <button type="button" onClick={() => navigate('/clientes')}>
          Registrar cliente
        </button>
      </>
    );
  }
  return (
    <>
      <ul className="customer-options">
        {result.customers.map((customer) => (
          <li key={customer.id}>
            <button
              type="button"
              className="outline"
              onClick={() => onSelect(customer)}
            >
              <strong>{customer.name}</strong>
              <span>{formatPhone(customer.phoneOrEmail)}</span>
            </button>
          </li>
        ))}
      </ul>
      {result.total > result.customers.length && (
        <small>
          Mostrando {result.customers.length} de {result.total}.
          Escribe más para encontrar al cliente.
        </small>
      )}
    </>
  );
}

function CustomerSearch({ onSelect, autoFocus, inputRef }) {
  const { logout } = useAuth();
  const [search, setSearch] = useState('');
  const [result, setResult] = useState(null);
  // Only there to run the effect again with the same term after an error
  const [attempt, setAttempt] = useState(0);
  const term = search.trim();

  useEffect(() => {
    if (term.length < MIN_LENGTH) return;
    // An answer that arrives after the term changed is ignored
    let cancelled = false;

    const load = async () => {
      try {
        const { data, total } = await searchCustomers(term);
        if (!cancelled) setResult({ term, customers: data, total });
      } catch (err) {
        if (cancelled) return;
        if (err.kind === 'UNAUTHORIZED') {
          logout({ expired: true });
          return;
        }
        setResult({
          term,
          error: err.kind === 'NETWORK'
            ? ERROR_MESSAGES.NETWORK
            : CUSTOMER_MESSAGES.SEARCH_ERROR,
        });
      }
    };

    const debounce = setTimeout(load, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(debounce);
    };
  }, [term, attempt, logout]);

  const retry = () => {
    setResult(null);
    setAttempt(attempt + 1);
  };

  return (
    <>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <input
          ref={inputRef}
          type="search"
          aria-label="Buscar cliente"
          placeholder="Nombre, teléfono o correo"
          autoFocus={autoFocus}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </form>
      <div aria-live="polite">
        <SearchResults
          term={term}
          result={result}
          onSelect={onSelect}
          onRetry={retry}
        />
      </div>
    </>
  );
}

// The customer of the sale in progress. Without one, the search is open. With
// one, the search only opens with "Cambiar cliente", and the customer stays
// linked until another one is chosen.
function SaleCustomer({ customer, onChange, searchRef }) {
  const [changing, setChanging] = useState(false);
  const [removed, setRemoved] = useState(false);
  // The button that was pressed disappears, and the keyboard focus with it.
  // After choosing, the focus goes to the customer; after removing, to the
  // search field.
  const focusCustomer = useRef(false);

  const select = (next) => {
    focusCustomer.current = true;
    onChange(next);
    setChanging(false);
  };

  const remove = () => {
    onChange(null);
    setChanging(false);
    setRemoved(true);
  };

  const customerRef = (node) => {
    if (!node || !focusCustomer.current) return;
    focusCustomer.current = false;
    node.focus();
  };

  return (
    <article className="sale-customer">
      <h2>Cliente</h2>
      {customer && (
        <>
          <p role="status" tabIndex={-1} ref={customerRef}>
            Cliente: <strong>{customer.name}</strong>
            , {purchasesText(customer)}
          </p>
          <div className="sale-customer-actions">
            <button
              type="button"
              className="secondary"
              aria-expanded={changing}
              onClick={() => setChanging(!changing)}
            >{changing ? 'Cancelar' : 'Cambiar cliente'}</button>
            <button
              type="button"
              className="outline secondary"
              onClick={remove}
            >Quitar cliente</button>
          </div>
        </>
      )}
      {(!customer || changing) && (
        <CustomerSearch
          onSelect={select}
          autoFocus={changing || removed}
          inputRef={searchRef}
        />
      )}
    </article>
  );
}

export default SaleCustomer;
