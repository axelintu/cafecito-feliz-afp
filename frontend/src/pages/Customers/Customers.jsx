import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { createCustomer } from '../../services/customerService.js';
import { formatPhone } from '../../utils/formatPhone.js';
import { ERROR_MESSAGES } from '../../constants/errorMessages.js';
import { CUSTOMER_MESSAGES } from '../../constants/customerMessages.js';

const DEFAULT_AREA_CODE = '+52';

// The status decides the title (201 new, 200 existing). Each saved field goes
// on its own line, label on the left and value in bold on the right.
function customerSummary(status, customer) {
  const isPhone = customer.phoneOrEmail.startsWith('+');
  const count = customer.purchasesCount;
  return {
    title: status === 201
      ? CUSTOMER_MESSAGES.REGISTERED
      : CUSTOMER_MESSAGES.ALREADY_EXISTS,
    isNew: status === 201,
    fields: [
      ['Nombre', customer.name],
      ['ID de cliente', customer.id],
      isPhone
        ? ['Teléfono', formatPhone(customer.phoneOrEmail)]
        : ['Correo', customer.phoneOrEmail],
      ['Compras acumuladas',
        `${count} ${count === 1 ? 'compra' : 'compras'}`],
      ['Descuento', customer.discountPercent > 0
        ? `${customer.discountPercent}% de descuento`
        : CUSTOMER_MESSAGES.NO_DISCOUNT],
    ],
  };
}

function CustomerSummary({ summary }) {
  const modifier = summary.isNew ? 'is-new' : 'is-existing';
  return (
    <article className={`customer-result ${modifier}`} role="status">
      <header><strong>{summary.title}</strong></header>
      <dl className="customer-fields">
        {summary.fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd><strong>{value}</strong></dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

// The API answers 422 with { details: [{ field, message }] }. The text shown
// comes from the field, not from the API's message (same rule as the login).
// name has two possible errors; the length we sent tells which one it was.
function fieldErrors(details, sentName) {
  const errors = {};
  for (const { field } of details ?? []) {
    if (field === 'name') {
      errors.name = sentName.length < 2
        ? CUSTOMER_MESSAGES.NAME_TOO_SHORT
        : CUSTOMER_MESSAGES.NAME_TOO_LONG;
    }
    if (field === 'phoneOrEmail') {
      errors.phoneOrEmail = CUSTOMER_MESSAGES.INVALID_CONTACT;
    }
  }
  return errors;
}

function Customers() {
  const { logout } = useAuth();
  const [name, setName] = useState('');
  const [contactType, setContactType] = useState('phone');
  const [areaCode, setAreaCode] = useState(DEFAULT_AREA_CODE);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');

  const isPhone = contactType === 'phone';
  // Only "+52" with no number counts as empty (criterion 9, decision 6)
  const contactTyped = isPhone ? phoneNumber.trim() : email.trim();
  // The API cleans spaces, hyphens and parentheses (decision 4)
  const phoneOrEmail = isPhone
    ? `${areaCode.trim()}${phoneNumber.trim()}`
    : email.trim();

  const onSubmit = async (e) => {
    e.preventDefault();
    const sentName = name.trim();
    setSubmitting(true);
    setResult(null);
    setErrors({});
    setErrorMessage('');

    let response;
    try {
      response = await createCustomer({ name: sentName, phoneOrEmail });
    } catch (err) {
      handleError(err, sentName);
      return;
    } finally {
      setSubmitting(false);
    }

    // Outside the try: the customer is already saved, so a problem building
    // the message must not be reported as a failed registration.
    setResult(customerSummary(response.status, response.customer));
    setName('');
    setPhoneNumber('');
    setEmail('');
    setAreaCode(DEFAULT_AREA_CODE);
  };

  const handleError = (err, sentName) => {
    if (err.kind === 'VALIDATION') {
      setErrors(fieldErrors(err.data?.details, sentName));
    } else if (err.kind === 'UNAUTHORIZED') {
      // The token expired (or stopped being valid) while the page was open.
      // No navigate() here: this route's guard sees the logout and sends you
      // to /login with the notice. Navigating too would race with the guard.
      logout({ expired: true });
    } else if (err.kind === 'NETWORK') {
      setErrorMessage(ERROR_MESSAGES.NETWORK);
    } else {
      setErrorMessage(ERROR_MESSAGES.UNEXPECTED);
    }
  };

  return (
    <article className="customer-form-container">
      <h1>Clientes</h1>
      <h2>Registrar cliente frecuente</h2>

      {result && <CustomerSummary summary={result} />}
      {errorMessage && (
        <article className="customer-error" role="alert">
          <strong>{errorMessage}</strong>
        </article>
      )}

      <form onSubmit={onSubmit} noValidate>
        <label>
          Nombre
          <input
            name="name"
            value={name}
            placeholder="María González"
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {errors.name && <small id="name-error">{errors.name}</small>}
        </label>

        <fieldset>
          <legend>Contacto</legend>
          <label>
            <input
              type="radio"
              name="contactType"
              value="phone"
              checked={isPhone}
              onChange={() => setContactType('phone')}
            />
            Teléfono
          </label>
          <label>
            <input
              type="radio"
              name="contactType"
              value="email"
              checked={!isPhone}
              onChange={() => setContactType('email')}
            />
            Correo
          </label>
        </fieldset>

        {isPhone ? (
          <fieldset role="group" aria-label="Teléfono">
            <input
              className="customer-area-code"
              name="areaCode"
              value={areaCode}
              aria-label="Lada"
              inputMode="tel"
              onChange={(event) => setAreaCode(event.target.value)}
              aria-invalid={errors.phoneOrEmail ? true : undefined}
            />
            <input
              name="phone"
              type="tel"
              value={phoneNumber}
              placeholder="449 123 4567"
              aria-label="Número de teléfono"
              onChange={(event) => setPhoneNumber(event.target.value)}
              aria-invalid={errors.phoneOrEmail ? true : undefined}
              aria-describedby={errors.phoneOrEmail
                ? 'contact-error'
                : undefined}
            />
          </fieldset>
        ) : (
          <input
            name="email"
            type="email"
            value={email}
            placeholder="cliente@correo.com"
            aria-label="Correo"
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={errors.phoneOrEmail ? true : undefined}
            aria-describedby={errors.phoneOrEmail
              ? 'contact-error'
              : undefined}
          />
        )}
        {errors.phoneOrEmail && (
          <small id="contact-error" className="customer-field-error">
            {errors.phoneOrEmail}
          </small>
        )}

        <button
          type="submit"
          disabled={!name.trim() || !contactTyped || submitting}
          aria-busy={submitting}
        >Registrar</button>
      </form>
    </article>
  );
}

export default Customers;
