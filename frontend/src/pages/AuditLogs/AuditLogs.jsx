import React, { useState, useEffect } from 'react';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [filters, setFilters] = useState({
    category: 'all',
    severity: 'all',
    user: '',
    dateFrom: '',
    dateTo: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 20;

  const categories = [
    { value: 'authentication', label: 'Authentication', color: 'bg-blue-100 text-blue-800' },
    { value: 'transaction', label: 'Transaction', color: 'bg-green-100 text-green-800' },
    { value: 'user_management', label: 'User Management', color: 'bg-purple-100 text-purple-800' },
    { value: 'system', label: 'System', color: 'bg-gray-100 text-gray-800' },
    { value: 'security', label: 'Security', color: 'bg-red-100 text-red-800' },
    { value: 'loan', label: 'Loan Operations', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'compliance', label: 'Compliance', color: 'bg-indigo-100 text-indigo-800' },
    { value: 'api', label: 'API Access', color: 'bg-cyan-100 text-cyan-800' }
  ];

  const severities = [
    { value: 'info', label: 'Info', color: 'bg-blue-500' },
    { value: 'warning', label: 'Warning', color: 'bg-yellow-500' },
    { value: 'error', label: 'Error', color: 'bg-red-500' },
    { value: 'critical', label: 'Critical', color: 'bg-red-700' }
  ];

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    setTimeout(() => {
      const mockLogs = [
        {
          id: 'LOG001',
          timestamp: '2025-11-22 14:45:32',
          category: 'authentication',
          action: 'USER_LOGIN',
          severity: 'info',
          user: 'john.smith@bank.com',
          ip: '192.168.1.105',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
          description: 'User successfully logged in',
          details: { method: 'password', mfa: true, location: 'New York, US' }
        },
        {
          id: 'LOG002',
          timestamp: '2025-11-22 14:42:18',
          category: 'transaction',
          action: 'TRANSFER_INITIATED',
          severity: 'info',
          user: 'sarah.j@bank.com',
          ip: '192.168.1.112',
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15',
          description: 'Wire transfer of $500,000 initiated',
          details: { amount: 500000, currency: 'USD', from: 'ACC-78234', to: 'ACC-89012', reference: 'TXN-89234' }
        },
        {
          id: 'LOG003',
          timestamp: '2025-11-22 14:38:45',
          category: 'security',
          action: 'FAILED_LOGIN',
          severity: 'warning',
          user: 'unknown',
          ip: '203.45.67.89',
          userAgent: 'curl/7.68.0',
          description: 'Multiple failed login attempts detected',
          details: { attempts: 5, targetUser: 'admin@bank.com', blocked: true }
        },
        {
          id: 'LOG004',
          timestamp: '2025-11-22 14:35:12',
          category: 'user_management',
          action: 'USER_CREATED',
          severity: 'info',
          user: 'john.smith@bank.com',
          ip: '192.168.1.105',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
          description: 'New user account created',
          details: { newUser: 'robert.w@bank.com', role: 'analyst', department: 'Finance' }
        },
        {
          id: 'LOG005',
          timestamp: '2025-11-22 14:30:00',
          category: 'loan',
          action: 'LOAN_APPROVED',
          severity: 'info',
          user: 'lisa.a@bank.com',
          ip: '192.168.1.118',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/121.0',
          description: 'Loan application approved',
          details: { loanId: 'LOAN-45678', amount: 250000, customer: 'Michael Chen', term: '60 months' }
        },
        {
          id: 'LOG006',
          timestamp: '2025-11-22 14:25:33',
          category: 'compliance',
          action: 'AML_ALERT',
          severity: 'critical',
          user: 'system',
          ip: 'internal',
          userAgent: 'PBST-AML-Engine/2.1',
          description: 'Suspicious transaction pattern detected',
          details: { account: 'ACC-56789', pattern: 'structuring', totalAmount: 9500, transactionCount: 12 }
        },
        {
          id: 'LOG007',
          timestamp: '2025-11-22 14:20:15',
          category: 'api',
          action: 'API_RATE_LIMIT',
          severity: 'warning',
          user: 'api-client-456',
          ip: '10.0.0.45',
          userAgent: 'PBST-Mobile/3.2.1',
          description: 'API rate limit exceeded',
          details: { endpoint: '/api/v1/transactions', limit: 1000, requests: 1247 }
        },
        {
          id: 'LOG008',
          timestamp: '2025-11-22 14:15:00',
          category: 'system',
          action: 'BACKUP_COMPLETED',
          severity: 'info',
          user: 'system',
          ip: 'internal',
          userAgent: 'PBST-Backup-Agent/1.0',
          description: 'Daily backup completed successfully',
          details: { size: '2.4 GB', duration: '45 minutes', destination: 's3://pbst-backups/' }
        },
        {
          id: 'LOG009',
          timestamp: '2025-11-22 14:10:22',
          category: 'security',
          action: 'PERMISSION_CHANGED',
          severity: 'warning',
          user: 'john.smith@bank.com',
          ip: '192.168.1.105',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
          description: 'User permissions modified',
          details: { targetUser: 'sarah.j@bank.com', added: ['approve_loans'], removed: [] }
        },
        {
          id: 'LOG010',
          timestamp: '2025-11-22 14:05:11',
          category: 'transaction',
          action: 'TRANSACTION_FAILED',
          severity: 'error',
          user: 'michael.chen@bank.com',
          ip: '192.168.1.120',
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1) Safari/605.1.15',
          description: 'Transaction failed - insufficient funds',
          details: { amount: 75000, currency: 'USD', from: 'ACC-34521', balance: 45000 }
        },
        {
          id: 'LOG011',
          timestamp: '2025-11-22 14:00:00',
          category: 'system',
          action: 'SERVICE_RESTART',
          severity: 'warning',
          user: 'system',
          ip: 'internal',
          userAgent: 'Kubernetes/1.28',
          description: 'Payment service restarted due to high memory usage',
          details: { service: 'payment-processor', memoryUsage: '95%', restartCount: 1 }
        },
        {
          id: 'LOG012',
          timestamp: '2025-11-22 13:55:45',
          category: 'authentication',
          action: 'PASSWORD_RESET',
          severity: 'info',
          user: 'emily.davis@bank.com',
          ip: '192.168.1.125',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/120.0.0.0',
          description: 'Password reset completed',
          details: { method: 'email_verification', mfaReenrolled: false }
        }
      ];
      setLogs(mockLogs);
      setLoading(false);
    }, 500);
  };

  const getCategoryConfig = (category) => {
    return categories.find(c => c.value === category) || { label: category, color: 'bg-gray-100 text-gray-800' };
  };

  const getSeverityConfig = (severity) => {
    return severities.find(s => s.value === severity) || { label: severity, color: 'bg-gray-500' };
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.user.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filters.category === 'all' || log.category === filters.category;
    const matchesSeverity = filters.severity === 'all' || log.severity === filters.severity;
    const matchesUser = !filters.user || log.user.toLowerCase().includes(filters.user.toLowerCase());
    
    return matchesSearch && matchesCategory && matchesSeverity && matchesUser;
  });

  const totalPages = Math.ceil(filteredLogs.length / logsPerPage);
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * logsPerPage,
    currentPage * logsPerPage
  );

  const exportLogs = (format) => {
    const data = filteredLogs.map(log => ({
      timestamp: log.timestamp,
      category: log.category,
      action: log.action,
      severity: log.severity,
      user: log.user,
      ip: log.ip,
      description: log.description
    }));

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
    } else if (format === 'csv') {
      const headers = Object.keys(data[0]).join(',');
      const rows = data.map(row => Object.values(row).join(','));
      const csv = [headers, ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    }
  };

  const stats = {
    total: logs.length,
    info: logs.filter(l => l.severity === 'info').length,
    warning: logs.filter(l => l.severity === 'warning').length,
    error: logs.filter(l => l.severity === 'error').length,
    critical: logs.filter(l => l.severity === 'critical').length
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
            <p className="text-gray-600 mt-2">Complete system activity and security audit trail</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => exportLogs('csv')}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </button>
            <button
              onClick={() => exportLogs('json')}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export JSON
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-gray-400">
            <p className="text-sm text-gray-500">Total Events</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500">Info</p>
            <p className="text-2xl font-bold text-blue-600">{stats.info}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-yellow-500">
            <p className="text-sm text-gray-500">Warnings</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.warning}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-red-500">
            <p className="text-sm text-gray-500">Errors</p>
            <p className="text-2xl font-bold text-red-600">{stats.error}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-red-700">
            <p className="text-sm text-gray-500">Critical</p>
            <p className="text-2xl font-bold text-red-800">{stats.critical}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Severity</label>
              <select
                value={filters.severity}
                onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Severities</option>
                {severities.map(sev => (
                  <option key={sev.value} value={sev.value}>{sev.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">User</label>
              <input
                type="text"
                placeholder="Filter by user..."
                value={filters.user}
                onChange={(e) => setFilters({ ...filters, user: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading audit logs...</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Timestamp</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Severity</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Action</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">User</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">IP Address</th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {paginatedLogs.map(log => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">{log.timestamp}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${getSeverityConfig(log.severity).color}`}></span>
                            <span className="text-sm capitalize">{log.severity}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryConfig(log.category).color}`}>
                            {getCategoryConfig(log.category).label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-900 text-sm">{log.action}</p>
                            <p className="text-xs text-gray-500">{log.description}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{log.user}</td>
                        <td className="px-6 py-4 text-sm text-gray-600 font-mono">{log.ip}</td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Showing {(currentPage - 1) * logsPerPage + 1} to {Math.min(currentPage * logsPerPage, filteredLogs.length)} of {filteredLogs.length} entries
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Detail Modal */}
        {selectedLog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900">Log Details</h2>
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Log ID</p>
                    <p className="font-mono text-gray-900">{selectedLog.id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Timestamp</p>
                    <p className="text-gray-900">{selectedLog.timestamp}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Category</p>
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getCategoryConfig(selectedLog.category).color}`}>
                      {getCategoryConfig(selectedLog.category).label}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Severity</p>
                    <div className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${getSeverityConfig(selectedLog.severity).color}`}></span>
                      <span className="capitalize">{selectedLog.severity}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Action</p>
                    <p className="font-medium text-gray-900">{selectedLog.action}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">User</p>
                    <p className="text-gray-900">{selectedLog.user}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">IP Address</p>
                    <p className="font-mono text-gray-900">{selectedLog.ip}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">User Agent</p>
                    <p className="text-gray-900 text-sm truncate" title={selectedLog.userAgent}>
                      {selectedLog.userAgent}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-2">Description</p>
                  <p className="text-gray-900">{selectedLog.description}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-2">Additional Details</p>
                  <pre className="bg-gray-50 p-4 rounded-lg overflow-x-auto text-sm">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
