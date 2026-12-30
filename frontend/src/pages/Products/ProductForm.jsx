import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  createProduct,
  updateProduct,
} from '../../services/productService.js';
import {
  toProduct,
  toFields,
  changedFields,
  productErrors,
} from '../../utils/productForm.js';

function Field({ label, name, value, error, onChange, ...inputProps }) {
  const errorId = `product-${name}-error`;
  return (
    <label>
      {label}
      <input
        name={name}
        value={value}
        autoComplete="off"
        onChange={(event) => onChange(name, event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && <small id={errorId}>{error}</small>}
    </label>
  );
}

// Creates a product, or edits the one it receives. The fields start with that
// product and then belong to the form: Products gives it another key to start
// over with a different one, instead of copying props to state in an effect.
function ProductForm({ product, onSubmitting, onSaved, onCancel }) {
  const { logout } = useAuth();
  const [fields, setFields] = useState(() => toFields(product));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const edited = toProduct(fields);
  const changes = product ? changedFields(product, edited) : edited;
  const isEmpty = Object.values(fields).some((text) => !text.trim());
  const hasChanges = Object.keys(changes).length > 0;

  const change = (name, text) => setFields({ ...fields, [name]: text });

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    onSubmitting();
    setErrors({});
    let saved;
    try {
      saved = product
        ? await updateProduct(product.id, changes)
        : await createProduct(edited);
    } catch (err) {
      setSubmitting(false);
      if (err.kind === 'UNAUTHORIZED') logout({ expired: true });
      else setErrors(productErrors(err));
      return;
    }
    // Products replaces this form with an empty one
    onSaved(saved);
  };

  return (
    <article className="product-form">
      <h2>{product ? `Editar ${product.name}` : 'Registrar producto'}</h2>
      {errors.general && (
        <p className="product-form-error" role="alert">{errors.general}</p>
      )}
      <form onSubmit={onSubmit} noValidate>
        <Field label="Nombre" name="name" value={fields.name}
          error={errors.fields?.name} onChange={change}
          autoFocus={Boolean(product)} />
        <div className="grid">
          <Field label="Precio" name="price" value={fields.price}
            error={errors.fields?.price} onChange={change}
            inputMode="decimal" />
          <Field label="Existencia" name="stock" value={fields.stock}
            error={errors.fields?.stock} onChange={change}
            inputMode="numeric" />
        </div>
        <div className="product-form-actions">
          <button
            type="submit"
            disabled={isEmpty || !hasChanges || submitting}
            aria-busy={submitting}
          >{product ? 'Guardar cambios' : 'Registrar'}</button>
          {product && (
            <button
              type="button"
              className="outline secondary"
              disabled={submitting}
              onClick={onCancel}
            >Cancelar</button>
          )}
        </div>
      </form>
    </article>
  );
}

export default ProductForm;
