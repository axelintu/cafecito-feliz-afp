const PRODUCT_MESSAGES = {
	LOADING: 'Cargando productos...',
	LOADING_ERROR: 'Error al cargar los productos',
	EMPTY: 'No hay productos disponibles',
	SEARCH_EMPTY: 'No hay productos que coincidan con ',
	REGISTERED: 'Producto registrado',
	UPDATED: 'Producto actualizado',
	INVALID_NAME: 'El nombre debe tener entre 2 y 100 caracteres',
	INVALID_PRICE:
		'El precio debe ser un número mayor a 0, con máximo 2 decimales',
	INVALID_STOCK: 'La existencia debe ser un número entero, 0 o más',
	DUPLICATE: 'Ya existe un producto con ese nombre',
	DUPLICATE_INACTIVE: 'Ya existe un producto desactivado con ese nombre',
	NOT_FOUND: 'Ese producto ya no existe',
	FORBIDDEN: 'Solo un administrador puede cambiar los productos',
};

export { PRODUCT_MESSAGES };
