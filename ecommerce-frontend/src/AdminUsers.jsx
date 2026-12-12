
import { useEffect, useState } from 'react';
import api from './services/api';

function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [selectedUser, setSelectedUser] = useState(null);
    const [busyUserId, setBusyUserId] = useState(null);

    const getAuthConfig = () => ({
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem('access')}`
        }
    });

    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get(
                '/Accounts/admin/users/',
                getAuthConfig()
            );

            setUsers(response.data);
        } catch (err) {
            console.error('Admin users error:', err.response?.data || err);
            setError(
                err.response?.data?.detail ||
                err.response?.data?.message ||
                'Unable to load users.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleViewUser = async (userId) => {
        try {
            setError('');

            const response = await api.get(
                `/Accounts/admin/users/${userId}/`,
                getAuthConfig()
            );

            setSelectedUser(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                'Unable to load user details.'
            );
        }
    };

    const handleToggleStatus = async (user) => {
        const newStatus = !user.is_active;
        const action = newStatus ? 'activate' : 'deactivate';

        if (!window.confirm(`Are you sure you want to ${action} ${user.username}?`)) {
            return;
        }

        try {
            setBusyUserId(user.id);
            setError('');

            await api.patch(
                `/Accounts/admin/users/${user.id}/status/`,
                { is_active: newStatus },
                getAuthConfig()
            );

            setUsers(previousUsers =>
                previousUsers.map(item =>
                    item.id === user.id
                        ? { ...item, is_active: newStatus }
                        : item
                )
            );

            if (selectedUser?.id === user.id) {
                setSelectedUser(previous => ({
                    ...previous,
                    is_active: newStatus
                }));
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                'Unable to update user status.'
            );
        } finally {
            setBusyUserId(null);
        }
    };

    const handleDeleteUser = async (user) => {
        if (!window.confirm(`Are you sure you want to delete ${user.username}?`)) {
            return;
        }

        try {
            setBusyUserId(user.id);
            setError('');

            await api.delete(
                `/Accounts/admin/users/${user.id}/delete/`,
                getAuthConfig()
            );

            setUsers(previousUsers =>
                previousUsers.filter(item => item.id !== user.id)
            );

            if (selectedUser?.id === user.id) {
                setSelectedUser(null);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.detail ||
                'Unable to delete this user.'
            );
        } finally {
            setBusyUserId(null);
        }
    };

    const filteredUsers = users.filter(user => {
        const searchText = search.toLowerCase();

        const matchesSearch =
            user.username?.toLowerCase().includes(searchText) ||
            user.email?.toLowerCase().includes(searchText) ||
            user.phone?.toLowerCase().includes(searchText);

        const matchesRole =
            roleFilter === 'all' || user.role === roleFilter;

        return matchesSearch && matchesRole;
    });

    return (
        <section className="admin-users-section">
            <div className="admin-users-heading">
                <div>
                    <span className="hero-tag">ADMIN PANEL</span>
                    <h1>User Management</h1>
                    <p>View and manage registered customers and vendors.</p>
                </div>

                <button className="admin-refresh-btn" onClick={fetchUsers}>
                    Refresh Users
                </button>
            </div>

            <div className="admin-user-stats">
                <div className="admin-user-stat">
                    <h2>{users.length}</h2>
                    <p>Total Users</p>
                </div>

                <div className="admin-user-stat">
                    <h2>{users.filter(user => user.role === 'customer').length}</h2>
                    <p>Customers</p>
                </div>

                <div className="admin-user-stat">
                    <h2>{users.filter(user => user.role === 'vendor').length}</h2>
                    <p>Vendors</p>
                </div>

                <div className="admin-user-stat">
                    <h2>{users.filter(user => user.is_active).length}</h2>
                    <p>Active Users</p>
                </div>
            </div>

            {error && <p className="admin-error">{error}</p>}

            <div className="admin-user-filters">
                <input
                    type="text"
                    placeholder="Search by username, email or phone..."
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                />

                <select
                    value={roleFilter}
                    onChange={event => setRoleFilter(event.target.value)}
                >
                    <option value="all">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="vendor">Vendors</option>
                </select>
            </div>

            {loading ? (
                <p className="loading-message">Loading users...</p>
            ) : filteredUsers.length === 0 ? (
                <div className="empty-orders">
                    <h3>No users found</h3>
                    <p>Try changing your search or role filter.</p>
                </div>
            ) : (
                <div className="admin-user-table-wrapper">
                    <table className="admin-user-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Username</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredUsers.map(user => (
                                <tr key={user.id}>
                                    <td>{user.id}</td>
                                    <td>{user.username}</td>
                                    <td>{user.email || '-'}</td>
                                    <td>
                                        <span className={`admin-role ${user.role}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`admin-user-status ${user.is_active ? 'active' : 'inactive'}`}>
                                            {user.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="admin-user-actions">
                                            <button
                                                className="admin-view-btn"
                                                onClick={() => handleViewUser(user.id)}
                                            >
                                                View
                                            </button>

                                            <button
                                                className="admin-status-btn"
                                                disabled={busyUserId === user.id}
                                                onClick={() => handleToggleStatus(user)}
                                            >
                                                {user.is_active ? 'Deactivate' : 'Activate'}
                                            </button>

                                            <button
                                                className="admin-delete-btn"
                                                disabled={busyUserId === user.id}
                                                onClick={() => handleDeleteUser(user)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedUser && (
                <div className="admin-user-detail-overlay">
                    <div className="admin-user-detail-card">
                        <button
                            className="admin-detail-close"
                            onClick={() => setSelectedUser(null)}
                        >
                            ×
                        </button>

                        <h2>User Details</h2>

                        <p><strong>ID:</strong> {selectedUser.id}</p>
                        <p><strong>Username:</strong> {selectedUser.username}</p>
                        <p><strong>Email:</strong> {selectedUser.email || '-'}</p>
                        <p><strong>Phone:</strong> {selectedUser.phone || '-'}</p>
                        <p><strong>Role:</strong> {selectedUser.role}</p>
                        <p>
                            <strong>Status:</strong>{' '}
                            {selectedUser.is_active ? 'Active' : 'Inactive'}
                        </p>
                        <p>
                            <strong>Date Joined:</strong>{' '}
                            {selectedUser.date_joined
                                ? new Date(selectedUser.date_joined).toLocaleString()
                                : '-'}
                        </p>

                        <button
                            className="admin-refresh-btn"
                            onClick={() => setSelectedUser(null)}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

export default AdminUsers;
