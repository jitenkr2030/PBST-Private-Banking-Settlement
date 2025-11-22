import React, { useState, useEffect } from 'react';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedNotifications, setSelectedNotifications] = useState([]);

  const notificationTypes = {
    transaction: { icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z', color: 'bg-blue-100 text-blue-600' },
    security: { icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z', color: 'bg-red-100 text-red-600' },
    system: { icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z', color: 'bg-gray-100 text-gray-600' },
    loan: { icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', color: 'bg-green-100 text-green-600' },
    kyc: { icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z', color: 'bg-purple-100 text-purple-600' },
    alert: { icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z', color: 'bg-yellow-100 text-yellow-600' }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    setTimeout(() => {
      setNotifications([
        {
          id: 'NOT001',
          type: 'transaction',
          title: 'Large Transaction Alert',
          message: 'A transaction of $500,000 was processed for account ACC-78234. Please verify if this was authorized.',
          timestamp: '2025-11-22 14:30:00',
          read: false,
          priority: 'high',
          actionUrl: '/transactions/TXN-89234'
        },
        {
          id: 'NOT002',
          type: 'security',
          title: 'Failed Login Attempt',
          message: 'Multiple failed login attempts detected for user john.smith@bank.com from IP 192.168.1.105.',
          timestamp: '2025-11-22 14:15:00',
          read: false,
          priority: 'high',
          actionUrl: '/security/audit-logs'
        },
        {
          id: 'NOT003',
          type: 'loan',
          title: 'Loan Application Approved',
          message: 'Loan application LOAN-45678 for customer Michael Chen has been approved. Disbursement pending.',
          timestamp: '2025-11-22 13:45:00',
          read: false,
          priority: 'medium',
          actionUrl: '/loans/LOAN-45678'
        },
        {
          id: 'NOT004',
          type: 'kyc',
          title: 'KYC Verification Required',
          message: 'Customer Emily Davis requires document re-verification. ID documents expired.',
          timestamp: '2025-11-22 12:30:00',
          read: true,
          priority: 'medium',
          actionUrl: '/kyc/KYC-34521'
        },
        {
          id: 'NOT005',
          type: 'system',
          title: 'Scheduled Maintenance',
          message: 'System maintenance scheduled for November 25, 2025, 02:00-04:00 UTC. Some services may be unavailable.',
          timestamp: '2025-11-22 10:00:00',
          read: true,
          priority: 'low',
          actionUrl: null
        },
        {
          id: 'NOT006',
          type: 'alert',
          title: 'AML Alert - Suspicious Activity',
          message: 'Suspicious transaction pattern detected for account ACC-56789. Multiple small deposits totaling $9,500.',
          timestamp: '2025-11-22 09:30:00',
          read: false,
          priority: 'high',
          actionUrl: '/compliance/aml/ALERT-8901'
        },
        {
          id: 'NOT007',
          type: 'transaction',
          title: 'International Transfer Completed',
          message: 'SWIFT transfer of $125,000 to beneficiary Deutsche Bank AG completed successfully.',
          timestamp: '2025-11-21 16:45:00',
          read: true,
          priority: 'low',
          actionUrl: '/transactions/TXN-88976'
        },
        {
          id: 'NOT008',
          type: 'system',
          title: 'Daily Report Generated',
          message: 'Your daily transaction summary report for November 21, 2025 is ready for download.',
          timestamp: '2025-11-21 08:00:00',
          read: true,
          priority: 'low',
          actionUrl: '/reports/daily/2025-11-21'
        },
        {
          id: 'NOT009',
          type: 'security',
          title: 'New Device Login',
          message: 'A new device was used to access your account. Location: New York, USA. Device: Chrome on Windows.',
          timestamp: '2025-11-20 14:20:00',
          read: true,
          priority: 'medium',
          actionUrl: '/security/devices'
        },
        {
          id: 'NOT010',
          type: 'loan',
          title: 'Loan Payment Due',
          message: 'Loan LOAN-34567 payment of $12,500 is due on November 25, 2025. Please ensure sufficient funds.',
          timestamp: '2025-11-20 09:00:00',
          read: true,
          priority: 'medium',
          actionUrl: '/loans/LOAN-34567'
        }
      ]);
      setLoading(false);
    }, 500);
  };

  const markAsRead = (id) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, read: true } : n
    ));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const deleteSelected = () => {
    setNotifications(prev => prev.filter(n => !selectedNotifications.includes(n.id)));
    setSelectedNotifications([]);
  };

  const toggleSelect = (id) => {
    setSelectedNotifications(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedNotifications.length === filteredNotifications.length) {
      setSelectedNotifications([]);
    } else {
      setSelectedNotifications(filteredNotifications.map(n => n.id));
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.read;
    if (filter === 'high') return n.priority === 'high';
    return n.type === filter;
  });

  const unreadCount = notifications.filter(n => !n.read).length;
  const highPriorityCount = notifications.filter(n => n.priority === 'high' && !n.read).length;

  const getPriorityBadge = (priority) => {
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-gray-100 text-gray-600'
    };
    return colors[priority] || colors.low;
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
            <p className="text-gray-600 mt-2">Stay updated with system alerts and activities</p>
          </div>
          <div className="flex items-center gap-4">
            {unreadCount > 0 && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                {unreadCount} unread
              </span>
            )}
            {highPriorityCount > 0 && (
              <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                {highPriorityCount} high priority
              </span>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4">
            <p className="text-sm text-gray-500">Total</p>
            <p className="text-2xl font-bold text-gray-900">{notifications.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4">
            <p className="text-sm text-gray-500">Unread</p>
            <p className="text-2xl font-bold text-blue-600">{unreadCount}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4">
            <p className="text-sm text-gray-500">High Priority</p>
            <p className="text-2xl font-bold text-red-600">{highPriorityCount}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4">
            <p className="text-sm text-gray-500">This Week</p>
            <p className="text-2xl font-bold text-green-600">
              {notifications.filter(n => {
                const date = new Date(n.timestamp);
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                return date > weekAgo;
              }).length}
            </p>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'all', label: 'All' },
                { value: 'unread', label: 'Unread' },
                { value: 'high', label: 'High Priority' },
                { value: 'transaction', label: 'Transactions' },
                { value: 'security', label: 'Security' },
                { value: 'loan', label: 'Loans' },
                { value: 'kyc', label: 'KYC' },
                { value: 'system', label: 'System' }
              ].map(f => (
                <button
                  key={f.value}
                  onClick={() => setFilter(f.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === f.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {selectedNotifications.length > 0 && (
                <button
                  onClick={deleteSelected}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Delete Selected ({selectedNotifications.length})
                </button>
              )}
              <button
                onClick={markAllAsRead}
                className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              >
                Mark All Read
              </button>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-12 text-center">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <p className="text-gray-500">No notifications found</p>
            </div>
          ) : (
            <>
              {/* Select All Header */}
              <div className="px-6 py-3 bg-gray-50 border-b border-gray-200 flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={selectedNotifications.length === filteredNotifications.length}
                  onChange={selectAll}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-600">
                  {selectedNotifications.length > 0 
                    ? `${selectedNotifications.length} selected`
                    : 'Select all'}
                </span>
              </div>

              {/* Notifications */}
              <div className="divide-y divide-gray-200">
                {filteredNotifications.map(notification => (
                  <div
                    key={notification.id}
                    className={`px-6 py-4 hover:bg-gray-50 transition-colors ${
                      !notification.read ? 'bg-blue-50 bg-opacity-30' : ''
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <input
                        type="checkbox"
                        checked={selectedNotifications.includes(notification.id)}
                        onChange={() => toggleSelect(notification.id)}
                        className="w-4 h-4 mt-1 text-blue-600 rounded focus:ring-blue-500"
                      />
                      
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${notificationTypes[notification.type]?.color || 'bg-gray-100'}`}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={notificationTypes[notification.type]?.icon} />
                        </svg>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className={`font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                            {notification.title}
                          </h4>
                          {!notification.read && (
                            <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityBadge(notification.priority)}`}>
                            {notification.priority}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
                        <div className="flex items-center gap-4">
                          <span className="text-xs text-gray-400">{formatTimestamp(notification.timestamp)}</span>
                          {notification.actionUrl && (
                            <button className="text-xs text-blue-600 hover:underline">
                              View Details
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {!notification.read && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Mark as read"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(notification.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Notification Settings Link */}
        <div className="mt-6 text-center">
          <a href="/settings" className="text-blue-600 hover:underline text-sm">
            Manage notification preferences in Settings
          </a>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
