
import { useEffect, useState } from 'react';
import api from './services/api';

function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [search, setSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [editingProductId, setEditingProductId] = useState(null);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const emptyForm = {
        name: '',
        description: '',
        price: '',
        stock: '',
        vendor: ''
    };

    const [form, setForm] = useState(emptyForm);

    const getAuthHeaders = () => ({
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem('access')}`
        }
    });

    // Fetch all products
    const fetchProducts = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get(
                '/Products/admin/list/',
                getAuthHeaders()
            );

            setProducts(response.data.results ?? response.data);

        } catch (err) {
            console.error('Admin Products Error:', err.response?.data);

            setError(
                JSON.stringify(
                    err.response?.data || 'Unable to load products.'
                )
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    // Search products
    const filteredProducts = products.filter(product => {
        const searchText = search.toLowerCase();

        return (
            String(product.id).includes(searchText) ||
            product.name?.toLowerCase().includes(searchText) ||
            product.vendor_username?.toLowerCase().includes(searchText) ||
            product.vendor_email?.toLowerCase().includes(searchText)
        );
    });

    // View individual product details
    const handleViewDetails = async (productId) => {
        setError('');
        setMessage('');

        try {
            const response = await api.get(
                `/Products/admin/detail/${productId}/`,
                getAuthHeaders()
            );

            setSelectedProduct(response.data);

        } catch (err) {
            setError(
                JSON.stringify(
                    err.response?.data || 'Unable to load product details.'
                )
            );
        }
    };

    // Open edit form
    const handleEdit = (product) => {
        setEditingProductId(product.id);

        setForm({
            name: product.name || '',
            description: product.description || '',
            price: product.price || '',
            stock: product.stock ?? '',
            vendor: product.vendor ?? ''
        });

        setSelectedProduct(null);
        setError('');
        setMessage('');
    };

    // Form input changes
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Update product
    const handleSave = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError('');
        setMessage('');

        const productData = {
            name: form.name.trim(),
            description: form.description.trim(),
            price: form.price,
            stock: Number(form.stock)
        };

        if (form.vendor !== '') {
            productData.vendor = Number(form.vendor);
        }

        try {
            await api.patch(
                `/Products/admin/update/${editingProductId}/`,
                productData,
                getAuthHeaders()
            );

            setMessage('Product updated successfully!');
            setEditingProductId(null);
            setForm(emptyForm);

            await fetchProducts();

        } catch (err) {
            console.error('Admin Product Update Error:', err.response?.data);

            setError(
                JSON.stringify(
                    err.response?.data || 'Unable to update product.'
                )
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete product
    const handleDelete = async (productId) => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete Product #${productId}?`
        );

        if (!confirmDelete) return;

        setDeletingId(productId);
        setError('');
        setMessage('');

        try {
            await api.delete(
                `/Products/admin/delete/${productId}/`,
                getAuthHeaders()
            );

            setMessage('Product deleted successfully!');
            setSelectedProduct(null);

            await fetchProducts();

        } catch (err) {
            console.error('Admin Product Delete Error:', err.response?.data);

            setError(
                JSON.stringify(
                    err.response?.data ||
                    'Unable to delete product. It may be linked to existing orders.'
                )
            );
        } finally {
            setDeletingId(null);
        }
    };

    // Cancel edit
    const handleCancelEdit = () => {
        setEditingProductId(null);
        setForm(emptyForm);
        setError('');
    };

    const totalProducts = products.length;

    const inStockProducts = products.filter(
        product => Number(product.stock) > 0
    ).length;

    const outOfStockProducts = products.filter(
        product => Number(product.stock) === 0
    ).length;

    return (
        <div className="admin-products-section">

            <div className="admin-products-heading">
                <div>
                    <h2>Product Management 📦</h2>
                    <p>View, update and delete products across all vendors.</p>
                </div>

                <button
                    className="back-shopping-btn"
                    onClick={fetchProducts}
                    disabled={loading}
                >
                    {loading ? 'Loading...' : '↻ Refresh Products'}
                </button>
            </div>

            {/* Product Statistics */}
            <div className="admin-product-stats">

                <div className="admin-product-stat-card">
                    <h3>{totalProducts}</h3>
                    <p>Total Products</p>
                </div>

                <div className="admin-product-stat-card">
                    <h3>{inStockProducts}</h3>
                    <p>In Stock</p>
                </div>

                <div className="admin-product-stat-card">
                    <h3>{outOfStockProducts}</h3>
                    <p>Out of Stock</p>
                </div>

            </div>

            {/* Notifications */}
            {message && (
                <p className="success-message">{message}</p>
            )}

            {error && (
                <p className="error-message">{error}</p>
            )}

            {/* Edit Product Form */}
            {editingProductId !== null && (
                <div className="admin-product-form">

                    <h2>Edit Product #{editingProductId}</h2>

                    <form onSubmit={handleSave}>

                        <label>Product Name</label>
                        <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            required
                        />

                        <label>Description</label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            rows="4"
                            required
                        />

                        <label>Price (₹)</label>
                        <input
                            type="number"
                            name="price"
                            value={form.price}
                            onChange={handleChange}
                            min="0.01"
                            step="0.01"
                            required
                        />

                        <label>Stock Quantity</label>
                        <input
                            type="number"
                            name="stock"
                            value={form.stock}
                            onChange={handleChange}
                            min="0"
                            step="1"
                            required
                        />

                        <label>Vendor ID</label>
                        <input
                            type="number"
                            name="vendor"
                            value={form.vendor}
                            onChange={handleChange}
                            min="1"
                            placeholder="Enter vendor ID"
                        />

                        <div className="admin-product-form-actions">

                            <button
                                type="submit"
                                className="vendor-save-btn"
                                disabled={saving}
                            >
                                {saving ? 'Updating...' : 'Update Product'}
                            </button>

                            <button
                                type="button"
                                className="vendor-cancel-btn"
                                onClick={handleCancelEdit}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                        </div>
                    </form>
                </div>
            )}

            {/* Product Search */}
            <div className="admin-product-search">
                <input
                    type="text"
                    placeholder="Search by product name, ID or vendor..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <p>
                    Showing {filteredProducts.length} of {products.length} products
                </p>
            </div>

            {/* Product Details */}
            {selectedProduct && (
                <div className="admin-product-details">

                    <div className="admin-product-details-heading">
                        <h2>Product Details #{selectedProduct.id}</h2>

                        <button
                            className="vendor-cancel-btn"
                            onClick={() => setSelectedProduct(null)}
                        >
                            Close
                        </button>
                    </div>

                    <p><strong>Name:</strong> {selectedProduct.name}</p>
                    <p><strong>Description:</strong> {selectedProduct.description}</p>
                    <p><strong>Price:</strong> ₹{selectedProduct.price}</p>
                    <p><strong>Stock:</strong> {selectedProduct.stock}</p>
                    <p><strong>Vendor ID:</strong> {selectedProduct.vendor}</p>
                    <p><strong>Vendor:</strong> {selectedProduct.vendor_username || 'N/A'}</p>
                    <p><strong>Vendor Email:</strong> {selectedProduct.vendor_email || 'N/A'}</p>

                    <p>
                        <strong>Created:</strong>{' '}
                        {selectedProduct.created_at
                            ? new Date(selectedProduct.created_at).toLocaleString()
                            : 'N/A'}
                    </p>

                </div>
            )}

            {/* Products Table */}
            {loading ? (
                <p className="loading-message">Loading products...</p>
            ) : filteredProducts.length === 0 ? (
                <div className="empty-orders">
                    <h3>No products found.</h3>
                    <p>Try another search term.</p>
                </div>
            ) : (
                <div className="admin-products-table-wrapper">

                    <table className="admin-products-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Product</th>
                                <th>Vendor</th>
                                <th>Price</th>
                                <th>Stock</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredProducts.map(product => (
                                <tr key={product.id}>

                                    <td>#{product.id}</td>

                                    <td>
                                        <strong>{product.name}</strong>
                                        <small>{product.description}</small>
                                    </td>

                                    <td>
                                        {product.vendor_username || `Vendor #${product.vendor}`}
                                        <small>{product.vendor_email || ''}</small>
                                    </td>

                                    <td>₹{product.price}</td>

                                    <td>{product.stock}</td>

                                    <td>
                                        <span className={
                                            Number(product.stock) > 0
                                                ? 'admin-stock-available'
                                                : 'admin-stock-unavailable'
                                        }>
                                            {Number(product.stock) > 0
                                                ? 'In Stock'
                                                : 'Out of Stock'}
                                        </span>
                                    </td>

                                    <td>
                                        <div className="admin-product-actions">

                                            <button
                                                className="admin-view-btn"
                                                onClick={() => handleViewDetails(product.id)}
                                            >
                                                View
                                            </button>

                                            <button
                                                className="vendor-edit-btn"
                                                onClick={() => handleEdit(product)}
                                                disabled={saving || deletingId !== null}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="vendor-delete-btn"
                                                onClick={() => handleDelete(product.id)}
                                                disabled={deletingId !== null || saving}
                                            >
                                                {deletingId === product.id
                                                    ? 'Deleting...'
                                                    : 'Delete'}
                                            </button>

                                        </div>
                                    </td>

                                </tr>
                            ))}
                        </tbody>

                    </table>
                </div>
            )}

        </div>
    );
}

export default AdminProducts;
