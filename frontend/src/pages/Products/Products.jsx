import { useEffect, useState } from 'react';
import { getProducts } from '../../services/productService.js';
import { ERROR_MESSAGES } from '../../constants/errorMessages.js';
import { PRODUCT_MESSAGES } from '../../constants/productMessages.js';
import { formatMoney } from '../../utils/formatMoney.js';
import ProductForm from './ProductForm.jsx';

function ProductsTable({ products, editingId, saving, onEdit }) {
  return (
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
        {products.map((product) => (
          <tr key={product.id}>
            <td>{product.name}</td>
            <td>{formatMoney(product.price)}</td>
            <td>{product.stock}</td>
            <td className="product-list-action">
              <button
                type="button"
                className="secondary"
                aria-label={`Editar ${product.name}`}
                disabled={saving || product.id === editingId}
                onClick={() => onEdit(product)}
              >Editar</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// The catalog, for the admin (App.jsx does not let a seller in).
function Products() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  // Here and not in the form: "Editar" would replace the form while it waits
  // for the API, and its answer would be lost
  const [saving, setSaving] = useState(false);
  // Goes up with every saved product: loads the list again and, as part of
  // the form's key, empties it
  const [saves, setSaves] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const { data } = await getProducts();
        if (cancelled) return;
        setProducts(data);
        setError('');
      } catch (err) {
        if (cancelled) return;
        setError(err.kind === 'NETWORK'
          ? ERROR_MESSAGES.NETWORK
          : PRODUCT_MESSAGES.LOADING_ERROR);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [saves]);

  const startEditing = (product) => {
    setNotice('');
    setEditing(product);
  };

  const handleSave = () => {
    setNotice('');
    setSaving(true);
  };

  const handleSaved = (product) => {
    setSaving(false);
    const text = editing
      ? PRODUCT_MESSAGES.UPDATED
      : PRODUCT_MESSAGES.REGISTERED;
    setNotice(`${text}: ${product.name}`);
    setEditing(null);
    setSaves((count) => count + 1);
  };

  return (
    <>
      <h1>Productos</h1>
      <div className="products-layout">
        <section>
          {error && <article role="alert">{error}</article>}
          {!products && !error && (
            <>
              <p>{PRODUCT_MESSAGES.LOADING}</p>
              <progress />
            </>
          )}
          {products?.length === 0 && (
            <article>{PRODUCT_MESSAGES.EMPTY}</article>
          )}
          {products?.length > 0 && (
            <ProductsTable products={products} editingId={editing?.id}
              saving={saving} onEdit={startEditing} />
          )}
        </section>
        <div>
          <div role="status">
            {notice && <article className="product-notice">{notice}</article>}
          </div>
          <ProductForm key={`${editing?.id ?? 'new'}-${saves}`}
            product={editing} saving={saving}
            onSave={handleSave} onSaved={handleSaved}
            onError={() => setSaving(false)}
            onCancel={() => setEditing(null)} />
        </div>
      </div>
    </>
  );
}

export default Products;
