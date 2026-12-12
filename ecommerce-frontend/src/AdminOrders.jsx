
import { useEffect, useState } from 'react';
import api from './services/api';

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [statusDrafts, setStatusDrafts] = useState({});

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const [totalOrders, setTotalOrders] = useState(0);
    const [offset, setOffset] = useState(0);

    const limit = 10;

    const getAuthHeaders = () => ({
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem('access')}`
        }
    });

    // Valid order status transitions
    const getNextStatus = (currentStatus) => {
        const transitions = {
            pending: ['confirmed'],
            confirmed: ['shipped'],
            shipped: ['delivered'],
            delivered: [],
            cancelled: []
        };

        return transitions[currentStatus] || [];
    };

    // Fetch admin orders using the actual Django URL
    const fetchOrders = async (pageOffset = offset) => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get(
                `/Orders/admin/admin-order-list/?limit=${limit}&offset=${pageOffset}`,
                getAuthHeaders()
            );

            const data = response.data;

            const orderList = Array.isArray(data)
                ? data
                : data.results || [];

            setOrders(orderList);

            setTotalOrders(
                Array.isArray(data) ? data.length : data.count || 0
            );

            setOffset(pageOffset);

            const drafts = {};

            orderList.forEach(order => {
                drafts[order.id] = order.status;
            });

            setStatusDrafts(drafts);

        } catch (err) {
            console.error('Admin Orders Error:', err.response?.data);

            setError(
                typeof err.response?.data === 'string'
                    ? err.response.data
                    : JSON.stringify(
                        err.response?.data || 'Unable to load orders.'
                    )
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders(0);
    }, []);

    // Search and filter orders
    const filteredOrders = orders.filter(order => {
        const customerName = (
            order.username ||
            order.customer_username ||
            order.user_username ||
            ''
        ).toLowerCase();

        const orderId = String(order.id);
        const searchText = search.toLowerCase();

        const matchesSearch =
            orderId.includes(searchText) ||
            customerName.includes(searchText) ||
            String(
    order.user?.username ||
    order.user_username ||
    order.username ||
    order.user?.id ||
    order.user ||
    ''
).toLowerCase().includes(searchText);

        const matchesStatus =
            statusFilter === 'all' ||
            order.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // Update order status using the actual Django URL
    const handleUpdateStatus = async (order) => {
        const newStatus = statusDrafts[order.id];

        if (!newStatus || newStatus === order.status) {
            return;
        }

        const allowedStatuses = getNextStatus(order.status);

        if (!allowedStatuses.includes(newStatus)) {
            setError(`Invalid status transition from ${order.status}.`);
            return;
        }

        setUpdatingId(order.id);
        setError('');
        setMessage('');

        try {
            await api.patch(
                `/Orders/admin/status/${order.id}/`,
                { status: newStatus },
                getAuthHeaders()
            );

            setMessage(
                `Order #${order.id} status updated to ${newStatus}.`
            );

            await fetchOrders(offset);

        } catch (err) {
            console.error('Order Status Update Error:', err.response?.data);

            setError(
                JSON.stringify(
                    err.response?.data || 'Unable to update order status.'
                )
            );

            setStatusDrafts(previous => ({
                ...previous,
                [order.id]: order.status
            }));
        } finally {
            setUpdatingId(null);
        }
    };

    const getCustomerName = (order) => {
    return (
        order.username ||
        order.customer_username ||
        order.user_username ||
        order.user?.username ||
        `Customer #${order.user?.id ?? order.user}`
    );
};

    const getOrderItems = (order) => {
        return order.items || [];
    };

    const currentPage = Math.floor(offset / limit) + 1;
    const totalPages = Math.max(1, Math.ceil(totalOrders / limit));

    const pageOrders = orders.length;

    return (
        <section className="admin-orders-section">

            {/* Heading */}
            <div className="admin-orders-heading">
                <div>
                    <h2>Order Management 📦</h2>
                    <p>View customer orders and manage their delivery status.</p>
                </div>

                <button
                    className="back-shopping-btn"
                    onClick={() => fetchOrders(offset)}
                    disabled={loading}
                >
                    {loading ? 'Loading...' : '↻ Refresh Orders'}
                </button>
            </div>

            {/* Statistics */}
            <div className="admin-order-stats">

                <div className="admin-order-stat-card">
                    <h3>{totalOrders}</h3>
                    <p>Total Orders</p>
                </div>

                <div className="admin-order-stat-card">
                    <h3>
                        {orders.filter(order => order.status === 'pending').length}
                    </h3>
                    <p>Pending on This Page</p>
                </div>

                <div className="admin-order-stat-card">
                    <h3>
                        {orders.filter(order => order.status === 'shipped').length}
                    </h3>
                    <p>Shipped on This Page</p>
                </div>

                <div className="admin-order-stat-card">
                    <h3>
                        {orders.filter(order => order.status === 'delivered').length}
                    </h3>
                    <p>Delivered on This Page</p>
                </div>

            </div>

            {/* Messages */}
            {message && (
                <p className="success-message">{message}</p>
            )}

            {error && (
                <p className="error-message">{error}</p>
            )}

            {/* Search and Filter */}
            <div className="admin-order-filters">

                <input
                    type="text"
                    placeholder="Search by order ID or customer..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Orders</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                </select>

            </div>

            <p className="admin-order-count">
                Showing {filteredOrders.length} of {pageOrders} orders on this page
            </p>

            {/* Orders */}
            {loading ? (
                <p className="loading-message">Loading orders...</p>
            ) : filteredOrders.length === 0 ? (
                <div className="empty-orders">
                    <h3>No orders found.</h3>
                    <p>Try changing your search or status filter.</p>
                </div>
            ) : (
                <div className="admin-orders-list">

                    {filteredOrders.map(order => {
                        const nextStatuses = getNextStatus(order.status);

                        const selectedStatus =
                            statusDrafts[order.id] ?? order.status;

                        const isUpdating = updatingId === order.id;

                        return (
                            <div className="admin-order-card" key={order.id}>

                                <div className="admin-order-card-heading">

                                    <div>
                                        <h3>Order #{order.id}</h3>

                                        <p>
                                            Customer: {getCustomerName(order)}
                                        </p>

                                        <p>
        Customer ID: {order.user?.id ?? order.user}
    </p>
                                        </div>

                                    <span className={`admin-order-status status-${order.status}`}>
                                        {order.status?.toUpperCase()}
                                    </span>

                                </div>

                                <div className="admin-order-summary">

                                    <p>
                                        <strong>Total Amount:</strong>{' '}
                                        ₹{Number(order.total_amount || 0).toFixed(2)}
                                    </p>

                                    <p>
                                        <strong>Order Date:</strong>{' '}
                                        {order.created_at
                                            ? new Date(order.created_at).toLocaleString()
                                            : 'N/A'}
                                    </p>

                                </div>

                                {/* Order Items */}
                                <div className="admin-order-items">

                                    <h4>Ordered Products</h4>

                                    {getOrderItems(order).length > 0 ? (
                                        getOrderItems(order).map((item, index) => (
                                            <div
                                                className="admin-order-item"
                                                key={item.id || index}
                                            >
                                                <p>
                                                    <strong>
                                                        {item.product_name ||
                                                            item.name ||
                                                            `Product #${item.product}`}
                                                    </strong>
                                                </p>

                                                <p>
                                                    Quantity: {item.quantity}
                                                </p>

                                                <p>
                                                    Unit Price: ₹
                                                    {Number(item.price || 0).toFixed(2)}
                                                </p>

                                                <p>
                                                    Subtotal: ₹
                                                    {(
                                                        Number(item.price || 0) *
                                                        Number(item.quantity || 0)
                                                    ).toFixed(2)}
                                                </p>
                                            </div>
                                        ))
                                    ) : (
                                        <p>Order item details are not available.</p>
                                    )}

                                </div>

                                {/* Status Update */}
                                <div className="admin-order-status-update">

                                    <div>
                                        <label>Update Order Status</label>

                                        <select
                                            value={selectedStatus}
                                            onChange={e =>
                                                setStatusDrafts(previous => ({
                                                    ...previous,
                                                    [order.id]: e.target.value
                                                }))
                                            }
                                            disabled={
                                                isUpdating ||
                                                nextStatuses.length === 0
                                            }
                                        >
                                            <option value={order.status}>
                                                {order.status?.toUpperCase()}
                                            </option>

                                            {nextStatuses.map(status => (
                                                <option
                                                    key={status}
                                                    value={status}
                                                >
                                                    {status.charAt(0).toUpperCase() +
                                                        status.slice(1)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <button
                                        className="vendor-save-btn"
                                        onClick={() => handleUpdateStatus(order)}
                                        disabled={
                                            isUpdating ||
                                            nextStatuses.length === 0 ||
                                            selectedStatus === order.status
                                        }
                                    >
                                        {isUpdating
                                            ? 'Updating...'
                                            : 'Update Status'}
                                    </button>

                                </div>

                            </div>
                        );
                    })}

                </div>
            )}

            {/* Pagination */}
            {!loading && totalOrders > limit && (
                <div className="admin-order-pagination">

                    <button
                        className="back-shopping-btn"
                        disabled={offset === 0}
                        onClick={() => fetchOrders(Math.max(0, offset - limit))}
                    >
                        ← Previous
                    </button>

                    <span>
                        Page {currentPage} of {totalPages}
                    </span>

                    <button
                        className="back-shopping-btn"
                        disabled={offset + limit >= totalOrders}
                        onClick={() => fetchOrders(offset + limit)}
                    >
                        Next →
                    </button>

                </div>
            )}

        </section>
    );
}

export default AdminOrders;
