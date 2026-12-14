
import AdminUsers from './AdminUsers';
import AdminOrders from './AdminOrders';
import AdminProducts from './AdminProducts';
import { useState, useEffect } from 'react';
import api from './services/api';
import './App.css';

// Get the overall order status from individual item statuses.
const getOrderDisplayStatus = (order) => {
    const itemStatuses = (order.items || [])
        .map(item => item.status)
        .filter(Boolean)
        .map(status => String(status).toLowerCase());

    if (itemStatuses.length === 0) {
        return String(order.status || 'pending').toLowerCase();
    }

    const uniqueStatuses = [...new Set(itemStatuses)];

    if (uniqueStatuses.length === 1) {
        return uniqueStatuses[0];
    }

    return 'partially fulfilled';
};

function App() {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    // Authentication states
    const [isLoggedIn, setIsLoggedIn] = useState(
        !!sessionStorage.getItem('access')
    );

    const [username, setUsername] = useState(
        sessionStorage.getItem('username') || ''
    );

    const [userRole, setUserRole] = useState('unknown');

    const [showAuth, setShowAuth] = useState(false);
    const [authMode, setAuthMode] = useState('login');

    const [authData, setAuthData] = useState({
        username: '',
        email: '',
        password: '',
        phone: ''
    });

    const [authLoading, setAuthLoading] = useState(false);
    const [cartLoading, setCartLoading] = useState(false);
    const [checkoutLoading, setCheckoutLoading] = useState(false);

    // Shopping Cart states
    const [cartItems, setCartItems] = useState([]);
    const [showCart, setShowCart] = useState(false);

    // Order Confirmation
    const [orderConfirmation, setOrderConfirmation] = useState(null);

    // Customer Orders
    const [orders, setOrders] = useState([]);
    const [showOrders, setShowOrders] = useState(false);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Vendor Dashboard states
    const [showVendorDashboard, setShowVendorDashboard] = useState(false);
    const [vendorProducts, setVendorProducts] = useState([]);
    const [vendorLoading, setVendorLoading] = useState(false);
    const [vendorSaving, setVendorSaving] = useState(false);
    const [editingProductId, setEditingProductId] = useState(null);
    const [showProductForm, setShowProductForm] = useState(false);

    // Vendor Statistics
    const [vendorStats, setVendorStats] = useState(null);
    const [vendorStatsLoading, setVendorStatsLoading] = useState(false);

    // Vendor Orders
    const [vendorOrders, setVendorOrders] = useState([]);
    const [vendorOrdersLoading, setVendorOrdersLoading] = useState(false);
    const [updatingVendorItemId, setUpdatingVendorItemId] = useState(null);
    const [vendorOrderSearch, setVendorOrderSearch] = useState('');
    const [vendorOrderStatusFilter, setVendorOrderStatusFilter] = useState('all');
    const [vendorOrderStatusDrafts, setVendorOrderStatusDrafts] = useState({});

    // Admin Dashboard
    const [showAdminDashboard, setShowAdminDashboard] = useState(false);

    // Mobile Navigation
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const vendorOrderStatuses = [
        'pending',
        'confirmed',
        'shipped',
        'delivered',
        'cancelled'
    ];

    const emptyProductForm = {
        name: '',
        description: '',
        price: '',
        stock: ''
    };

    const [vendorForm, setVendorForm] = useState(emptyProductForm);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    // Authorization headers
    const getAuthHeaders = () => ({
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem('access')}`
        }
    });

    // Identify user role
    const identifyUserRole = async (token) => {

        // STEP 1: Check admin permission first
        try {
            await api.get('/Accounts/admin/users/', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setUserRole('admin');
            console.log('User identified as ADMIN');
            return;

        } catch (err) {
            console.log('Admin access not available. Checking other roles.');
        }

        // STEP 2: Check vendor permission
        try {
            await api.get('/Products/my-products/', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setUserRole('vendor');
            console.log('User identified as VENDOR');
            return;

        } catch (err) {
            if (err.response?.status === 401) {
                setUserRole('unknown');
                return;
            }
        }

        // STEP 3: Identify customer
        setUserRole('customer');
        console.log('User identified as CUSTOMER');
    };

    // Check role when existing session is available
    useEffect(() => {
        const token = sessionStorage.getItem('access');

        if (token) {
            identifyUserRole(token);
        }
    }, []);

    // Fetch Public Products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await api.get('/Products/all-products/');

                setProducts(
                    response.data.results ?? response.data
                );

            } catch (err) {
                console.error('Product API Error:', err);
                setError('Unable to load products.');
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    // Authentication input changes
    const handleChange = (e) => {
        setAuthData({
            ...authData,
            [e.target.name]: e.target.value
        });
    };

    // Customer Registration
    const handleRegister = async (e) => {
        e.preventDefault();

        setError('');
        setMessage('');
        setAuthLoading(true);

        try {
            await api.post('/Accounts/register/', {
                username: authData.username,
                email: authData.email,
                password: authData.password,
                phone: authData.phone,
                role: 'customer'
            });

            setMessage('Registration successful! Please login.');
            setAuthMode('login');

            setAuthData({
                username: authData.username,
                email: '',
                password: '',
                phone: ''
            });

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Registration failed.'
            ));
        } finally {
            setAuthLoading(false);
        }
    };

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        setError('');
        setMessage('');
        setAuthLoading(true);

        try {
            const response = await api.post('/api/Token/', {
                username: authData.username,
                password: authData.password
            });

            const { access, refresh } = response.data;

            sessionStorage.setItem('access', access);
            sessionStorage.setItem('refresh', refresh);
            sessionStorage.setItem('username', authData.username);

            setUsername(authData.username);
            setIsLoggedIn(true);

            await identifyUserRole(access);

            setShowAuth(false);

            setAuthData({
                username: '',
                email: '',
                password: '',
                phone: ''
            });

            setMessage('Login successful! Welcome to ShopZone.');

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Login failed. Check credentials.'
            ));
        } finally {
            setAuthLoading(false);
        }
    };

    // Logout
    const handleLogout = () => {
        sessionStorage.removeItem('access');
        sessionStorage.removeItem('refresh');
        sessionStorage.removeItem('username');

        setIsLoggedIn(false);
        setUsername('');
        setUserRole('unknown');

        setCartItems([]);
        setShowCart(false);
        setOrderConfirmation(null);

        setOrders([]);
        setShowOrders(false);
        setSelectedOrder(null);

        setVendorProducts([]);
        setVendorStats(null);
        setVendorOrders([]);
        setVendorOrderStatusDrafts({});

        setShowVendorDashboard(false);
        setShowAdminDashboard(false);
        setShowProductForm(false);
        setEditingProductId(null);

        setMessage('You have logged out successfully.');
        setError('');
    };

    // Fetch Vendor Products
    const fetchVendorProducts = async () => {
        setVendorLoading(true);
        setError('');

        try {
            const response = await api.get(
                '/Products/my-products/',
                getAuthHeaders()
            );

            const data = response.data.results ?? response.data;

            setVendorProducts(data);
            setUserRole('vendor');

        } catch (err) {
            console.error('Vendor Products Error:', err.response?.data);

            if (err.response?.status === 401) {
                handleLogout();
                setError('Session expired. Please login again.');
                setShowAuth(true);
            } else if (err.response?.status === 403) {
                setUserRole('customer');
                setError('Only vendors can access this dashboard.');
            } else {
                setError(JSON.stringify(
                    err.response?.data || 'Unable to load vendor products.'
                ));
            }
        } finally {
            setVendorLoading(false);
        }
    };

    // Fetch Vendor Dashboard Statistics
    const fetchVendorStats = async () => {
        setVendorStatsLoading(true);

        try {
            const response = await api.get(
                '/Orders/vendor/dashboard/',
                getAuthHeaders()
            );

            setVendorStats(response.data);

        } catch (err) {
            console.error('Vendor Dashboard Error:', err.response?.data);

            setError(JSON.stringify(
                err.response?.data || 'Unable to load vendor statistics.'
            ));
        } finally {
            setVendorStatsLoading(false);
        }
    };

    // Fetch Vendor Orders
    const fetchVendorOrders = async () => {
        setVendorOrdersLoading(true);

        try {
            const response = await api.get(
                '/Orders/vendor/orders/',
                getAuthHeaders()
            );

            const data = response.data.results ?? response.data;

            setVendorOrders(data);

            const drafts = {};

            data.forEach(item => {
                drafts[item.id] = item.status;
            });

            setVendorOrderStatusDrafts(drafts);

        } catch (err) {
            console.error('Vendor Orders Error:', err.response?.data);

            setError(JSON.stringify(
                err.response?.data || 'Unable to load vendor orders.'
            ));
        } finally {
            setVendorOrdersLoading(false);
        }
    };

    // Refresh all Vendor Dashboard information
    const refreshVendorDashboard = async () => {
        await Promise.all([
            fetchVendorProducts(),
            fetchVendorStats(),
            fetchVendorOrders()
        ]);
    };

    // Open Vendor Dashboard
    const openVendorDashboard = async () => {
        setError('');
        setMessage('');

        setShowCart(false);
        setShowOrders(false);
        setShowAdminDashboard(false);
        setSelectedOrder(null);

        setShowVendorDashboard(true);
        setShowProductForm(false);

        await refreshVendorDashboard();
    };

    // Open Admin Dashboard
    const openAdminDashboard = () => {
        if (userRole !== 'admin') {
            setError('You are not authorized to access the Admin Dashboard.');
            return;
        }

        setError('');
        setMessage('');

        setShowCart(false);
        setShowOrders(false);
        setShowVendorDashboard(false);
        setShowProductForm(false);
        setSelectedOrder(null);

        setShowAdminDashboard(true);
    };

    // Vendor Form Input
    const handleVendorFormChange = (e) => {
        setVendorForm({
            ...vendorForm,
            [e.target.name]: e.target.value
        });
    };

    // Open Add Product Form
    const openAddProductForm = () => {
        setEditingProductId(null);
        setVendorForm(emptyProductForm);
        setShowProductForm(true);
        setError('');
        setMessage('');
    };

    // Open Edit Product Form
    const openEditProductForm = (product) => {
        setEditingProductId(product.id);

        setVendorForm({
            name: product.name,
            description: product.description,
            price: product.price,
            stock: product.stock
        });

        setShowProductForm(true);
        setError('');
        setMessage('');
    };

    // Add / Update Product
    const handleSaveProduct = async (e) => {
        e.preventDefault();

        setVendorSaving(true);
        setError('');
        setMessage('');

        const productData = {
            name: vendorForm.name.trim(),
            description: vendorForm.description.trim(),
            price: vendorForm.price,
            stock: vendorForm.stock
        };

        try {
            if (editingProductId) {
                await api.patch(
                    `/Products/my-products/${editingProductId}/update/`,
                    productData,
                    getAuthHeaders()
                );

                setMessage('Product updated successfully!');
            } else {
                await api.post(
                    '/Products/create/',
                    productData,
                    getAuthHeaders()
                );

                setMessage('Product added successfully!');
            }

            setVendorForm(emptyProductForm);
            setEditingProductId(null);
            setShowProductForm(false);

            await fetchVendorProducts();

            const response = await api.get('/Products/all-products/');
            setProducts(response.data.results ?? response.data);

        } catch (err) {
            console.error('Save Product Error:', err.response?.data);

            if (err.response?.status === 401) {
                handleLogout();
                setShowAuth(true);
                setError('Session expired. Please login again.');
            } else {
                setError(JSON.stringify(
                    err.response?.data || 'Unable to save product.'
                ));
            }
        } finally {
            setVendorSaving(false);
        }
    };

    // Delete Product
    const handleDeleteProduct = async (productId) => {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this product?'
        );

        if (!confirmDelete) return;

        setVendorSaving(true);
        setError('');
        setMessage('');

        try {
            await api.delete(
                `/Products/my-products/${productId}/delete/`,
                getAuthHeaders()
            );

            setMessage('Product deleted successfully!');

            await fetchVendorProducts();

            const response = await api.get('/Products/all-products/');
            setProducts(response.data.results ?? response.data);

        } catch (err) {
            console.error('Delete Product Error:', err.response?.data);

            setError(JSON.stringify(
                err.response?.data || 'Unable to delete product.'
            ));
        } finally {
            setVendorSaving(false);
        }
    };

    // Change Vendor Order Status Draft
    const handleVendorStatusChange = (itemId, status) => {
        setVendorOrderStatusDrafts(previous => ({
            ...previous,
            [itemId]: status
        }));
    };

    // Update Individual Vendor Order Item Status
    const handleUpdateVendorOrderStatus = async (item) => {
        const newStatus = vendorOrderStatusDrafts[item.id];

        if (!newStatus || newStatus === item.status) {
            return;
        }

        setUpdatingVendorItemId(item.id);
        setError('');
        setMessage('');

        try {
            await api.patch(
                `/Orders/vendor/update-item-status/${item.id}/`,
                {
                    status: newStatus
                },
                getAuthHeaders()
            );

            setVendorOrders(previous =>
                previous.map(orderItem =>
                    orderItem.id === item.id
                        ? { ...orderItem, status: newStatus }
                        : orderItem
                )
            );

            setMessage(
                `Order #${item.order_id} item status updated to ${newStatus}.`
            );

            await fetchVendorStats();

        } catch (err) {
            console.error('Vendor Status Update Error:', err.response?.data);

            setError(JSON.stringify(
                err.response?.data || 'Unable to update order status.'
            ));

            setVendorOrderStatusDrafts(previous => ({
                ...previous,
                [item.id]: item.status
            }));
        } finally {
            setUpdatingVendorItemId(null);
        }
    };

    // Fetch Shopping Cart
    const fetchCart = async () => {
        if (!sessionStorage.getItem('access')) {
            setAuthMode('login');
            setShowAuth(true);
            setMessage('Please login to view your cart.');
            return;
        }

        setCartLoading(true);
        setError('');

        try {
            const response = await api.get(
                '/Cart/view-cart/',
                getAuthHeaders()
            );

            setCartItems(response.data.results ?? response.data);
            setShowCart(true);
            setShowOrders(false);
            setShowVendorDashboard(false);
            setShowAdminDashboard(false);
            setSelectedOrder(null);

        } catch (err) {
            console.error('View Cart Error:', err.response?.data);

            if (err.response?.status === 401) {
                handleLogout();
                setAuthMode('login');
                setShowAuth(true);
                setError('Session expired. Please login again.');
            } else {
                setError(JSON.stringify(
                    err.response?.data || 'Unable to load cart.'
                ));
            }
        } finally {
            setCartLoading(false);
        }
    };

    // Add Product to Cart
    const handleAddToCart = async (productId) => {
        setError('');
        setMessage('');

        if (!sessionStorage.getItem('access')) {
            setAuthMode('login');
            setShowAuth(true);
            setMessage('Please login before adding products.');
            return;
        }

        setCartLoading(true);

        try {
            await api.post(
                '/Cart/add-to-cart/',
                {
                    product: productId,
                    quantity: 1
                },
                getAuthHeaders()
            );

            setMessage('Product added to cart successfully!');

            if (showCart) {
                const response = await api.get(
                    '/Cart/view-cart/',
                    getAuthHeaders()
                );

                setCartItems(response.data.results ?? response.data);
            }

        } catch (err) {
            console.error('Add to Cart Error:', err.response?.data);

            setError(JSON.stringify(
                err.response?.data || 'Unable to add product to cart.'
            ));
        } finally {
            setCartLoading(false);
        }
    };

    // Update Cart Quantity
    const handleUpdateQuantity = async (cartId, newQuantity) => {
        if (newQuantity < 1) {
            setError('Quantity must be at least 1.');
            return;
        }

        setCartLoading(true);
        setError('');

        try {
            await api.patch(
                `/Cart/update-cart/${cartId}/`,
                { quantity: newQuantity },
                getAuthHeaders()
            );

            const response = await api.get(
                '/Cart/view-cart/',
                getAuthHeaders()
            );

            setCartItems(response.data.results ?? response.data);
            setMessage('Cart quantity updated successfully!');

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to update cart quantity.'
            ));
        } finally {
            setCartLoading(false);
        }
    };

    // Remove Cart Item
    const handleDeleteCartItem = async (cartId) => {
        setCartLoading(true);
        setError('');

        try {
            await api.delete(
                `/Cart/delete-cart/${cartId}/`,
                getAuthHeaders()
            );

            setCartItems(previous =>
                previous.filter(item => item.id !== cartId)
            );

            setMessage('Product removed from cart.');

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to remove product.'
            ));
        } finally {
            setCartLoading(false);
        }
    };

    // Clear Cart
    const handleClearCart = async () => {
        if (!cartItems.length) return;

        if (!window.confirm('Are you sure you want to clear your cart?')) {
            return;
        }

        setCartLoading(true);

        try {
            await api.delete('/Cart/clear-cart/', getAuthHeaders());
            setCartItems([]);
            setMessage('Your cart has been cleared.');

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to clear cart.'
            ));
        } finally {
            setCartLoading(false);
        }
    };

    // Checkout
    const handlePlaceOrder = async () => {
        if (!cartItems.length) {
            setError('Your cart is empty.');
            return;
        }

        if (!window.confirm('Are you sure you want to place this order?')) {
            return;
        }

        setCheckoutLoading(true);
        setError('');
        setOrderConfirmation(null);

        try {
            const response = await api.post(
                '/Orders/place/',
                {},
                getAuthHeaders()
            );

            setOrderConfirmation(response.data);
            setCartItems([]);
            setMessage('Order placed successfully!');

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to place your order.'
            ));
        } finally {
            setCheckoutLoading(false);
        }
    };

    // Fetch Customer Order History
    const fetchOrders = async () => {
        if (!sessionStorage.getItem('access')) {
            setAuthMode('login');
            setShowAuth(true);
            setMessage('Please login to view your orders.');
            return;
        }

        setOrdersLoading(true);
        setError('');

        try {
            const response = await api.get(
                '/Orders/history/',
                getAuthHeaders()
            );

            setOrders(response.data.results ?? response.data);
            setShowCart(false);
            setShowOrders(true);
            setShowVendorDashboard(false);
            setShowAdminDashboard(false);
            setSelectedOrder(null);

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to load order history.'
            ));
        } finally {
            setOrdersLoading(false);
        }
    };

    // Individual Order Details
    const handleViewOrderDetails = async (orderId) => {
        setOrdersLoading(true);
        setError('');

        try {
            const response = await api.get(
                `/Orders/order_detail/${orderId}/`,
                getAuthHeaders()
            );

            setSelectedOrder(response.data);

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to load order details.'
            ));
        } finally {
            setOrdersLoading(false);
        }
    };

    // Cancel Customer Order
    const handleCancelOrder = async (orderId) => {
        if (!window.confirm(`Cancel Order #${orderId}?`)) return;

        setOrdersLoading(true);
        setError('');

        try {
            await api.post(
                `/Orders/cancel-order/${orderId}/`,
                {},
                getAuthHeaders()
            );

            setMessage(`Order #${orderId} cancelled successfully!`);
            setSelectedOrder(null);

            const response = await api.get(
                '/Orders/history/',
                getAuthHeaders()
            );

            setOrders(response.data.results ?? response.data);

        } catch (err) {
            setError(JSON.stringify(
                err.response?.data || 'Unable to cancel order.'
            ));
        } finally {
            setOrdersLoading(false);
        }
    };

    // Product details
    const getProductDetails = (productId) => {
        return products.find(
            product => String(product.id) === String(productId)
        );
    };

    // Cart calculations
    const cartTotal = cartItems.reduce((total, item) => {
        const product = getProductDetails(item.product);

        return total +
            Number(product?.price || 0) *
            Number(item.quantity || 0);
    }, 0);

    const totalCartQuantity = cartItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    // Product search
    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(search.toLowerCase())
    );

    // Filter Vendor Orders
    const filteredVendorOrders = vendorOrders.filter(item => {
        const matchesStatus =
            vendorOrderStatusFilter === 'all' ||
            item.status?.toLowerCase() === vendorOrderStatusFilter;

        const searchText = vendorOrderSearch.toLowerCase();

        const matchesSearch =
            String(item.order_id).includes(searchText) ||
            String(item.product_name || '').toLowerCase().includes(searchText) ||
            String(item.id).includes(searchText);

        return matchesStatus && matchesSearch;
    });

    // Navigation
    const handleHomeNavigation = () => {
        setShowCart(false);
        setShowOrders(false);
        setShowVendorDashboard(false);
        setShowAdminDashboard(false);
        setShowProductForm(false);
        setSelectedOrder(null);
    };

    // Vendor Product Statistics
    const totalVendorProducts = vendorProducts.length;

    const inStockProducts = vendorProducts.filter(
        product => Number(product.stock) > 0
    ).length;

    const outOfStockProducts = vendorProducts.filter(
        product => Number(product.stock) === 0
    ).length;

    // Dashboard statistics
    const getStat = (key) => {
        return vendorStats?.[key] ?? 0;
    };

    return (
        <div className="app">

            {/* Navbar */}
            <nav className="navbar">

                <h2 className="logo">ShopZone</h2>

                <input
                    type="text"
                    placeholder="Search products..."
                    className="search-box"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                {/* Mobile Hamburger Button */}
                <button
                    className="menu-toggle"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    aria-label="Toggle navigation menu"
                    aria-expanded={isMobileMenuOpen}
                >
                    {isMobileMenuOpen ? '✕' : '☰'}
                </button>

                {/* Navigation Menu */}
                <div className={`navbar-menu ${isMobileMenuOpen ? 'open' : ''}`}>

                    <div className="nav-links">
                        <a
                            href="#home"
                            onClick={() => {
                                handleHomeNavigation();
                                setIsMobileMenuOpen(false);
                            }}
                        >
                            Home
                        </a>

                        <a
                            href="#products"
                            onClick={() => {
                                handleHomeNavigation();
                                setIsMobileMenuOpen(false);
                            }}
                        >
                            Products
                        </a>

                        <a
                            href="#about"
                            onClick={() => {
                                handleHomeNavigation();
                                setIsMobileMenuOpen(false);
                            }}
                        >
                            About
                        </a>
                    </div>

                    <div className="nav-actions">

                        {isLoggedIn ? (
                            <>
                                {userRole === 'admin' && (
                                    <button
                                        className="vendor-nav-btn"
                                        onClick={() => {
                                            openAdminDashboard();
                                            setIsMobileMenuOpen(false);
                                        }}
                                    >
                                        🛡️ Admin Dashboard
                                    </button>
                                )}

                                {userRole === 'vendor' && (
                                    <button
                                        className="vendor-nav-btn"
                                        onClick={() => {
                                            openVendorDashboard();
                                            setIsMobileMenuOpen(false);
                                        }}
                                    >
                                        🏪 Vendor Dashboard
                                    </button>
                                )}

                                <button
                                    className="cart-nav-btn"
                                    onClick={() => {
                                        fetchCart();
                                        setIsMobileMenuOpen(false);
                                    }}
                                    disabled={cartLoading}
                                >
                                    🛒 Cart ({totalCartQuantity})
                                </button>

                                <button
                                    className="cart-nav-btn"
                                    onClick={() => {
                                        fetchOrders();
                                        setIsMobileMenuOpen(false);
                                    }}
                                    disabled={ordersLoading}
                                >
                                    📦 My Orders
                                </button>

                                <span>Hi, {username}</span>

                                <button
                                    className="login-btn"
                                    onClick={() => {
                                        handleLogout();
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <button
                                className="login-btn"
                                onClick={() => {
                                    setAuthMode('login');
                                    setError('');
                                    setMessage('');
                                    setShowAuth(true);
                                    setIsMobileMenuOpen(false);
                                }}
                            >
                                Login
                            </button>
                        )}

                    </div>

                </div>

            </nav>

            {/* Notifications */}
            {message && <p className="success-message">{message}</p>}

            {error && !showAuth && (
                <p className="error-message">{error}</p>
            )}

            {/* Order Confirmation */}
            {orderConfirmation && (
                <div className="order-confirmation">
                    <h2>🎉 Order Placed Successfully!</h2>
                    <p>Thank you for shopping with ShopZone.</p>
                    <p>Order ID: #{orderConfirmation.id ?? 'N/A'}</p>
                    <p>Total Amount: ₹{orderConfirmation.total_amount ?? 'N/A'}</p>
                    <p>Status: {orderConfirmation.status ?? 'Pending'}</p>

                    <button
                        className="back-shopping-btn"
                        onClick={() => {
                            setOrderConfirmation(null);
                            setShowCart(false);
                            setMessage('');
                        }}
                    >
                        Continue Shopping
                    </button>
                </div>
            )}

            {/* Home / Public Products */}
            {!showCart &&
                !showOrders &&
                !showVendorDashboard &&
                !showAdminDashboard && (
                    <>
                        <section className="hero" id="home">
                            <div>
                                <p className="hero-tag">WELCOME TO SHOPZONE</p>
                                <h1>Discover Products<br />You'll Love.</h1>
                                <p>
                                    Find the best products at amazing prices.
                                    Your shopping journey starts here.
                                </p>
                                <a href="#products" className="shop-btn">
                                    Shop Now →
                                </a>
                            </div>
                        </section>

                        <section className="categories">
                            <h2>Shop by Category</h2>
                            <div className="category-list">
                                <div className="category">📱 Electronics</div>
                                <div className="category">👕 Fashion</div>
                                <div className="category">🎒 Accessories</div>
                                <div className="category">🏠 Home & Living</div>
                            </div>
                        </section>

                        <section className="products-section" id="products">
                            <div className="section-heading">
                                <div>
                                    <h2>Popular Products</h2>
                                    <p>Explore our latest collection</p>
                                </div>
                                <span>{filteredProducts.length} Products</span>
                            </div>

                            {loading && <p>Loading products...</p>}

                            {!loading && (
                                <div className="product-grid">
                                    {filteredProducts.map(product => (
                                        <div className="product-card" key={product.id}>
                                            <div className="product-placeholder">🛍️</div>

                                            <div className="product-info">
                                                <h3>{product.name}</h3>
                                                <p>{product.description}</p>
                                                <h3 className="price">₹{product.price}</h3>
                                                <p>Stock: {product.stock}</p>

                                                <button
                                                    className="add-cart-btn"
                                                    onClick={() => handleAddToCart(product.id)}
                                                    disabled={cartLoading}
                                                >
                                                    {cartLoading ? 'Please wait...' : 'Add to Cart'}
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                    {filteredProducts.length === 0 && (
                                        <p>No products found.</p>
                                    )}
                                </div>
                            )}
                        </section>

                        {/* About ShopZone */}
                        <section className="about-section" id="about">
                            <div className="about-content">
                                <p className="hero-tag">ABOUT SHOPZONE</p>
                                <h2>Your One-Stop Destination for Everyday Shopping</h2>

                                <p>
                                    Welcome to ShopZone, an online shopping platform designed
                                    to make shopping simple, convenient and enjoyable.
                                </p>

                                <p>
                                    Explore a variety of products, discover great deals and
                                    enjoy a smooth shopping experience. ShopZone connects
                                    customers with vendors through an easy-to-use platform.
                                </p>

                                <div className="about-features">
                                    <div>
                                        <h3>🛍️ Easy Shopping</h3>
                                        <p>Browse products and add your favourites to your cart.</p>
                                    </div>

                                    <div>
                                        <h3>🏪 Vendor Friendly</h3>
                                        <p>Vendors can manage products and track customer orders.</p>
                                    </div>

                                    <div>
                                        <h3>📦 Order Tracking</h3>
                                        <p>View order history and track your purchases.</p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </>
                )}

            {/* Admin Dashboard */}
            {showAdminDashboard && userRole === 'admin' && (
                <section className="admin-dashboard-section">
                    <div className="vendor-heading">
                        <div>
                            <p className="hero-tag">SHOPZONE ADMIN PANEL</p>
                            <h1>Admin Dashboard</h1>
                            <p>Manage ShopZone users and accounts.</p>
                        </div>

                        <button
                            className="back-shopping-btn"
                            onClick={handleHomeNavigation}
                        >
                            ← Back to Shop
                        </button>
                    </div>

                    <AdminUsers />
                    <AdminProducts />
                    <AdminOrders />
                </section>
            )}

            {/* Vendor Dashboard */}
            {showVendorDashboard && (
                <section className="vendor-dashboard">

                    <div className="vendor-heading">
                        <div>
                            <p className="hero-tag">SHOPZONE SELLER PANEL</p>
                            <h1>Vendor Dashboard</h1>
                            <p>Manage your products, sales and orders.</p>
                        </div>

                        <button
                            className="back-shopping-btn"
                            onClick={handleHomeNavigation}
                        >
                            ← Back to Shop
                        </button>
                    </div>

                    {/* Dashboard Statistics */}
                    <div className="vendor-stats">

                        <div className="vendor-stat-card">
                            <h2>{totalVendorProducts}</h2>
                            <p>Total Products</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>{inStockProducts}</h2>
                            <p>In Stock</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>{outOfStockProducts}</h2>
                            <p>Out of Stock</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('total_orders')}
                            </h2>
                            <p>Total Orders</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('total_order_items')}
                            </h2>
                            <p>Total Order Items</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('pending_items')}
                            </h2>
                            <p>Pending Items</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('confirmed_items')}
                            </h2>
                            <p>Confirmed Items</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('shipped_items')}
                            </h2>
                            <p>Shipped Items</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('delivered_items')}
                            </h2>
                            <p>Delivered Items</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                {vendorStatsLoading ? '...' : getStat('cancelled_items')}
                            </h2>
                            <p>Cancelled Items</p>
                        </div>

                        <div className="vendor-stat-card">
                            <h2>
                                ₹{Number(getStat('total_sales')).toLocaleString('en-IN')}
                            </h2>
                            <p>Total Sales</p>
                            <small>Delivered items only</small>
                        </div>

                    </div>

                    <div className="vendor-dashboard-actions">
                        <button
                            className="back-shopping-btn"
                            onClick={refreshVendorDashboard}
                            disabled={
                                vendorLoading ||
                                vendorStatsLoading ||
                                vendorOrdersLoading
                            }
                        >
                            ↻ Refresh Dashboard
                        </button>
                    </div>

                    {/* Product Form */}
                    {showProductForm && (
                        <div className="vendor-form-card">
                            <h2>
                                {editingProductId
                                    ? 'Edit Product'
                                    : 'Add New Product'}
                            </h2>

                            <form onSubmit={handleSaveProduct}>
                                <label>Product Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={vendorForm.name}
                                    onChange={handleVendorFormChange}
                                    placeholder="Enter product name"
                                    required
                                />

                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={vendorForm.description}
                                    onChange={handleVendorFormChange}
                                    placeholder="Enter product description"
                                    rows="4"
                                    required
                                />

                                <label>Price (₹)</label>
                                <input
                                    type="number"
                                    name="price"
                                    value={vendorForm.price}
                                    onChange={handleVendorFormChange}
                                    placeholder="Enter price"
                                    min="0.01"
                                    step="0.01"
                                    required
                                />

                                <label>Stock Quantity</label>
                                <input
                                    type="number"
                                    name="stock"
                                    value={vendorForm.stock}
                                    onChange={handleVendorFormChange}
                                    placeholder="Enter stock quantity"
                                    min="0"
                                    step="1"
                                    required
                                />

                                <div className="vendor-form-actions">
                                    <button
                                        type="submit"
                                        className="vendor-save-btn"
                                        disabled={vendorSaving}
                                    >
                                        {vendorSaving
                                            ? 'Saving...'
                                            : editingProductId
                                                ? 'Update Product'
                                                : 'Add Product'}
                                    </button>

                                    <button
                                        type="button"
                                        className="vendor-cancel-btn"
                                        onClick={() => {
                                            setShowProductForm(false);
                                            setEditingProductId(null);
                                            setVendorForm(emptyProductForm);
                                            setError('');
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* My Products */}
                    <div className="vendor-products-heading">
                        <div>
                            <h2>My Products</h2>
                            <p>View and manage your listed products.</p>
                        </div>

                        <button
                            className="vendor-add-btn"
                            onClick={openAddProductForm}
                            disabled={vendorSaving}
                        >
                            + Add New Product
                        </button>
                    </div>

                    {vendorLoading && (
                        <p className="loading-message">
                            Loading your products...
                        </p>
                    )}

                    {!vendorLoading && vendorProducts.length === 0 && (
                        <div className="empty-orders">
                            <h3>No products added yet!</h3>
                            <p>Start selling by adding your first product.</p>
                            <button
                                className="vendor-add-btn"
                                onClick={openAddProductForm}
                            >
                                + Add Product
                            </button>
                        </div>
                    )}

                    {!vendorLoading && vendorProducts.length > 0 && (
                        <div className="vendor-product-grid">
                            {vendorProducts.map(product => (
                                <div className="vendor-product-card" key={product.id}>
                                    <div className="vendor-product-icon">🛍️</div>

                                    <div className="vendor-product-info">
                                        <h3>{product.name}</h3>
                                        <p>{product.description}</p>

                                        <h3 className="price">
                                            ₹{product.price}
                                        </h3>

                                        <p>
                                            Stock: <strong>{product.stock}</strong>
                                        </p>

                                        <p>
                                            <span className={
                                                Number(product.stock) > 0
                                                    ? 'stock-available'
                                                    : 'stock-unavailable'
                                            }>
                                                {Number(product.stock) > 0
                                                    ? 'In Stock'
                                                    : 'Out of Stock'}
                                            </span>
                                        </p>

                                        <p className="vendor-product-date">
                                            Added: {product.created_at
                                                ? new Date(product.created_at).toLocaleDateString()
                                                : 'N/A'}
                                        </p>

                                        <div className="vendor-product-actions">
                                            <button
                                                className="vendor-edit-btn"
                                                onClick={() => openEditProductForm(product)}
                                                disabled={vendorSaving}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="vendor-delete-btn"
                                                onClick={() => handleDeleteProduct(product.id)}
                                                disabled={vendorSaving}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Vendor Orders */}
                    <div className="vendor-orders-section">

                        <div className="vendor-products-heading">
                            <div>
                                <h2>Manage Orders 📦</h2>
                                <p>
                                    View your product orders and update their fulfillment status.
                                </p>
                            </div>

                            <button
                                className="back-shopping-btn"
                                onClick={fetchVendorOrders}
                                disabled={vendorOrdersLoading}
                            >
                                {vendorOrdersLoading ? 'Loading...' : '↻ Refresh Orders'}
                            </button>
                        </div>

                        <div className="vendor-order-filters">

                            <input
                                type="text"
                                placeholder="Search by order ID or product name..."
                                value={vendorOrderSearch}
                                onChange={e => setVendorOrderSearch(e.target.value)}
                            />

                            <select
                                value={vendorOrderStatusFilter}
                                onChange={e => setVendorOrderStatusFilter(e.target.value)}
                            >
                                <option value="all">All Orders</option>
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="shipped">Shipped</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                            </select>

                        </div>

                        <p className="vendor-order-count">
                            Showing {filteredVendorOrders.length} of {vendorOrders.length} order items
                        </p>

                        {vendorOrdersLoading && (
                            <p className="loading-message">
                                Loading vendor orders...
                            </p>
                        )}

                        {!vendorOrdersLoading && vendorOrders.length === 0 && (
                            <div className="empty-orders">
                                <h3>No orders received yet!</h3>
                                <p>Your customer orders will appear here.</p>
                            </div>
                        )}

                        {!vendorOrdersLoading &&
                            vendorOrders.length > 0 &&
                            filteredVendorOrders.length === 0 && (
                                <div className="empty-orders">
                                    <h3>No matching orders found.</h3>
                                    <p>Try changing your search or status filter.</p>
                                </div>
                            )}

                        {!vendorOrdersLoading && filteredVendorOrders.length > 0 && (
                            <div className="vendor-orders-list">

                                {filteredVendorOrders.map(item => {
                                    const selectedStatus =
                                        vendorOrderStatusDrafts[item.id] ?? item.status;

                                    const isUpdating =
                                        updatingVendorItemId === item.id;

                                    return (
                                        <div
                                            className="vendor-order-card"
                                            key={item.id}
                                        >

                                            <div className="vendor-order-info">

                                                <div className="vendor-order-top">
                                                    <h3>Order #{item.order_id}</h3>

                                                    <span className={`vendor-order-status status-${item.status}`}>
                                                        {item.status?.toUpperCase()}
                                                    </span>
                                                </div>

                                                <p>
                                                    <strong>Order Item ID:</strong> #{item.id}
                                                </p>

                                                <p>
                                                    <strong>Product:</strong> {item.product_name}
                                                </p>

                                                <p>
                                                    <strong>Product ID:</strong> {item.product}
                                                </p>

                                                <p>
                                                    <strong>Quantity:</strong> {item.quantity}
                                                </p>

                                                <p>
                                                    <strong>Unit Price:</strong> ₹
                                                    {Number(item.price).toFixed(2)}
                                                </p>

                                                <p>
                                                    <strong>Item Total:</strong> ₹
                                                    {(Number(item.price) * Number(item.quantity)).toFixed(2)}
                                                </p>

                                            </div>

                                            <div className="vendor-order-update">

                                                <label>
                                                    Update Item Status
                                                </label>

                                                <select
                                                    value={selectedStatus}
                                                    onChange={e =>
                                                        handleVendorStatusChange(
                                                            item.id,
                                                            e.target.value
                                                        )
                                                    }
                                                    disabled={isUpdating}
                                                >
                                                    {vendorOrderStatuses.map(status => (
                                                        <option
                                                            key={status}
                                                            value={status}
                                                        >
                                                            {status.charAt(0).toUpperCase() + status.slice(1)}
                                                        </option>
                                                    ))}
                                                </select>

                                                <button
                                                    className="vendor-save-btn"
                                                    onClick={() => handleUpdateVendorOrderStatus(item)}
                                                    disabled={
                                                        isUpdating ||
                                                        selectedStatus === item.status
                                                    }
                                                >
                                                    {isUpdating ? 'Updating...' : 'Update Status'}
                                                </button>

                                            </div>

                                        </div>
                                    );
                                })}

                            </div>
                        )}

                    </div>

                </section>
            )}

            {/* Shopping Cart */}
            {showCart && (
                <section className="shopping-cart-section">
                    <div className="cart-heading">
                        <div>
                            <h2>My Shopping Cart 🛒</h2>
                            <p>Review and manage your selected products.</p>
                        </div>

                        <button
                            className="back-shopping-btn"
                            onClick={handleHomeNavigation}
                        >
                            ← Continue Shopping
                        </button>
                    </div>

                    {cartLoading && <p>Loading cart...</p>}

                    {!cartLoading && cartItems.length === 0 && (
                        <div className="empty-cart">
                            <h2>Your cart is empty!</h2>
                            <p>Add some products to start shopping.</p>
                            <button
                                className="back-shopping-btn"
                                onClick={handleHomeNavigation}
                            >
                                Shop Now
                            </button>
                        </div>
                    )}

                    {!cartLoading && cartItems.length > 0 && (
                        <>
                            <div className="cart-items">
                                {cartItems.map(item => {
                                    const product = getProductDetails(item.product);

                                    return (
                                        <div className="cart-item" key={item.id}>
                                            <div className="cart-product-icon">🛍️</div>

                                            <div className="cart-product-details">
                                                <h3>
                                                    {product?.name || `Product #${item.product}`}
                                                </h3>
                                                <p>
                                                    {product?.description || 'Product details unavailable'}
                                                </p>
                                                <p>Price: ₹{product?.price ?? 'N/A'}</p>
                                                <p>
                                                    Subtotal: ₹
                                                    {product
                                                        ? (Number(product.price) * Number(item.quantity)).toFixed(2)
                                                        : 'N/A'}
                                                </p>
                                            </div>

                                            <div className="cart-quantity">
                                                <button
                                                    onClick={() => handleUpdateQuantity(
                                                        item.id,
                                                        Number(item.quantity) - 1
                                                    )}
                                                    disabled={cartLoading || Number(item.quantity) <= 1}
                                                >
                                                    −
                                                </button>

                                                <span>{item.quantity}</span>

                                                <button
                                                    onClick={() => handleUpdateQuantity(
                                                        item.id,
                                                        Number(item.quantity) + 1
                                                    )}
                                                    disabled={cartLoading}
                                                >
                                                    +
                                                </button>
                                            </div>

                                            <button
                                                className="remove-cart-btn"
                                                onClick={() => handleDeleteCartItem(item.id)}
                                                disabled={cartLoading}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="cart-summary">
                                <h2>Order Summary</h2>
                                <p>Total Items: {totalCartQuantity}</p>
                                <h3>Total Amount: ₹{cartTotal.toFixed(2)}</h3>

                                <button
                                    className="clear-cart-btn"
                                    onClick={handleClearCart}
                                    disabled={cartLoading || checkoutLoading}
                                >
                                    Clear Cart
                                </button>

                                <button
                                    className="checkout-btn"
                                    onClick={handlePlaceOrder}
                                    disabled={checkoutLoading || cartLoading}
                                >
                                    {checkoutLoading
                                        ? 'Processing Order...'
                                        : 'Proceed to Checkout'}
                                </button>
                            </div>
                        </>
                    )}
                </section>
            )}

            {/* Customer My Orders */}
            {showOrders && (
                <section className="shopping-cart-section">
                    <div className="cart-heading">
                        <div>
                            <h2>My Orders 📦</h2>
                            <p>View your order history and track your purchases.</p>
                        </div>

                        <button
                            className="back-shopping-btn"
                            onClick={handleHomeNavigation}
                        >
                            ← Continue Shopping
                        </button>
                    </div>

                    {ordersLoading && <p>Loading orders...</p>}

                    {!ordersLoading && orders.length === 0 && (
                        <div className="empty-cart">
                            <h2>No orders found!</h2>
                            <p>You haven't placed any orders yet.</p>
                        </div>
                    )}

                    {!ordersLoading && orders.length > 0 && (
                        <div className="cart-items">
                            {orders.map(order => {
                                const displayStatus = getOrderDisplayStatus(order);

                                return (
                                    <div className="cart-item" key={order.id}>
                                        <div className="cart-product-details">
                                            <h3>Order #{order.id}</h3>

                                            <p>
                                                Date: {new Date(order.created_at).toLocaleString()}
                                            </p>

                                            <p>Total Amount: ₹{order.total_amount}</p>

                                            <p>
                                                Order Status:{' '}
                                                <strong className="order-status">
                                                    {displayStatus.toUpperCase()}
                                                </strong>
                                            </p>

                                            <p><strong>Products:</strong></p>

                                            {order.items?.map(item => (
                                                <div
                                                    key={item.id}
                                                    className="order-item-details"
                                                >
                                                    <p>
                                                        <strong>Product:</strong> {item.product_name}
                                                    </p>

                                                    <p>
                                                        <strong>Quantity:</strong> {item.quantity}
                                                    </p>

                                                    <p>
                                                        <strong>Price:</strong> ₹{item.price}
                                                    </p>

                                                    <p>
                                                        <strong>Item Status:</strong>{' '}
                                                        <strong className="order-status">
                                                            {String(
                                                                item.status || order.status || 'pending'
                                                            ).toUpperCase()}
                                                        </strong>
                                                    </p>
                                                </div>
                                            ))}

                                            <button
                                                className="back-shopping-btn"
                                                onClick={() => handleViewOrderDetails(order.id)}
                                                disabled={ordersLoading}
                                            >
                                                View Details
                                            </button>

                                            {order.status?.toLowerCase() === 'pending' && (
                                                <button
                                                    className="remove-cart-btn"
                                                    onClick={() => handleCancelOrder(order.id)}
                                                    disabled={ordersLoading}
                                                >
                                                    Cancel Order
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Selected Order Details */}
                    {selectedOrder && (
                        <div className="cart-summary">
                            <h2>Order Details #{selectedOrder.id}</h2>

                            <p>
                                Order Status:{' '}
                                <strong className="order-status">
                                    {getOrderDisplayStatus(selectedOrder).toUpperCase()}
                                </strong>
                            </p>

                            <p>Total Amount: ₹{selectedOrder.total_amount}</p>

                            <h3>Ordered Products</h3>

                            {selectedOrder.items?.map(item => (
                                <div
                                    key={item.id}
                                    className="order-item-details"
                                >
                                    <p>
                                        <strong>Product:</strong> {item.product_name}
                                    </p>

                                    <p>
                                        <strong>Quantity:</strong> {item.quantity}
                                    </p>

                                    <p>
                                        <strong>Price:</strong> ₹{item.price}
                                    </p>

                                    <p>
                                        <strong>Item Status:</strong>{' '}
                                        <strong className="order-status">
                                            {String(
                                                item.status || selectedOrder.status || 'pending'
                                            ).toUpperCase()}
                                        </strong>
                                    </p>
                                </div>
                            ))}

                            <button
                                className="back-shopping-btn"
                                onClick={() => setSelectedOrder(null)}
                            >
                                Close Details
                            </button>
                        </div>
                    )}
                </section>
            )}

            {/* Login / Registration Modal */}
            {showAuth && (
                <div className="auth-overlay">
                    <div className="auth-box">
                        <button
                            className="auth-close"
                            onClick={() => setShowAuth(false)}
                        >
                            ✕
                        </button>

                        <h2>
                            {authMode === 'login'
                                ? 'Customer / Vendor Login'
                                : 'Create Account'}
                        </h2>

                        <p>
                            {authMode === 'login'
                                ? 'Login to continue to ShopZone.'
                                : 'Register as a new ShopZone customer.'}
                        </p>

                        <form
                            onSubmit={authMode === 'login' ? handleLogin : handleRegister}
                        >
                            <input
                                type="text"
                                name="username"
                                placeholder="Username"
                                value={authData.username}
                                onChange={handleChange}
                                required
                            />

                            {authMode === 'register' && (
                                <>
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Email"
                                        value={authData.email}
                                        onChange={handleChange}
                                        required
                                    />

                                    <input
                                        type="text"
                                        name="phone"
                                        placeholder="Phone"
                                        value={authData.phone}
                                        onChange={handleChange}
                                        required
                                    />
                                </>
                            )}

                            <input
                                type="password"
                                name="password"
                                placeholder="Password"
                                value={authData.password}
                                onChange={handleChange}
                                minLength={8}
                                required
                            />

                            {error && <p className="error-message">{error}</p>}

                            <button
                                type="submit"
                                className="auth-submit"
                                disabled={authLoading}
                            >
                                {authLoading
                                    ? 'Please wait...'
                                    : authMode === 'login'
                                        ? 'Login'
                                        : 'Register'}
                            </button>
                        </form>

                        <p className="auth-switch">
                            {authMode === 'login'
                                ? "Don't have an account?"
                                : 'Already have an account?'}

                            <button
                                type="button"
                                onClick={() => {
                                    setAuthMode(
                                        authMode === 'login' ? 'register' : 'login'
                                    );
                                    setError('');
                                    setMessage('');
                                }}
                            >
                                {authMode === 'login' ? 'Register' : 'Login'}
                            </button>
                        </p>
                    </div>
                </div>
            )}

            {/* Footer */}
            <footer id="footer">
                <h2>ShopZone</h2>
                <p>Your destination for everyday shopping.</p>
                <p>© 2026 ShopZone. All rights reserved.</p>
            </footer>

        </div>
    );
}

export default App;
