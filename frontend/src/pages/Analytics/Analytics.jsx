import React, { useState, useEffect } from 'react';
import { ChartBarIcon, DocumentChartBarIcon, ArrowDownTrayIcon, CalendarIcon } from '@heroicons/react/24/outline';
import { Line, Bar, Doughnut, Pie } from 'react-chartjs-2';
import axios from 'axios';

const Analytics = () => {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0]
  });
  const [reportType, setReportType] = useState('overview');

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/analytics/dashboard', {
        params: dateRange,
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAnalyticsData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      setLoading(false);
    }
  };

  const handleExportReport = async (format) => {
    try {
      const response = await axios.get(`/api/reports/export/${reportType}`, {
        params: { ...dateRange, format },
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report_${reportType}_${Date.now()}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Failed to export report:', error);
      alert('Failed to export report');
    }
  };

  // Transaction Trend Chart Data
  const transactionTrendData = {
    labels: analyticsData?.transaction_trend?.dates || [],
    datasets: [
      {
        label: 'Transaction Volume',
        data: analyticsData?.transaction_trend?.volumes || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4
      },
      {
        label: 'Transaction Value (₹)',
        data: analyticsData?.transaction_trend?.values || [],
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        yAxisID: 'y1'
      }
    ]
  };

  const transactionTrendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false
    },
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: {
          display: true,
          text: 'Volume'
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: {
          display: true,
          text: 'Value (₹)'
        },
        grid: {
          drawOnChartArea: false
        }
      }
    }
  };

  // Loan Performance Chart Data
  const loanPerformanceData = {
    labels: ['Active', 'Paid', 'Defaulted', 'Pending'],
    datasets: [{
      data: [
        analyticsData?.loan_stats?.active || 0,
        analyticsData?.loan_stats?.paid || 0,
        analyticsData?.loan_stats?.defaulted || 0,
        analyticsData?.loan_stats?.pending || 0
      ],
      backgroundColor: [
        'rgba(59, 130, 246, 0.8)',
        'rgba(16, 185, 129, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(251, 191, 36, 0.8)'
      ],
      borderWidth: 1
    }]
  };

  // Revenue Distribution Chart Data
  const revenueDistributionData = {
    labels: ['Interest Income', 'Fees', 'CBDC Conversion', 'Inter-bank Fees', 'Other'],
    datasets: [{
      data: [
        analyticsData?.revenue?.interest || 0,
        analyticsData?.revenue?.fees || 0,
        analyticsData?.revenue?.cbdc || 0,
        analyticsData?.revenue?.interbank || 0,
        analyticsData?.revenue?.other || 0
      ],
      backgroundColor: [
        'rgba(99, 102, 241, 0.8)',
        'rgba(139, 92, 246, 0.8)',
        'rgba(236, 72, 153, 0.8)',
        'rgba(251, 146, 60, 0.8)',
        'rgba(34, 197, 94, 0.8)'
      ],
      borderWidth: 1
    }]
  };

  // Risk Distribution Chart Data
  const riskDistributionData = {
    labels: ['Low Risk', 'Medium Risk', 'High Risk', 'Critical'],
    datasets: [{
      label: 'Number of Accounts',
      data: [
        analyticsData?.risk_distribution?.low || 0,
        analyticsData?.risk_distribution?.medium || 0,
        analyticsData?.risk_distribution?.high || 0,
        analyticsData?.risk_distribution?.critical || 0
      ],
      backgroundColor: [
        'rgba(16, 185, 129, 0.8)',
        'rgba(251, 191, 36, 0.8)',
        'rgba(249, 115, 22, 0.8)',
        'rgba(239, 68, 68, 0.8)'
      ]
    }]
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-screen">
        <div className="text-xl text-gray-600">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Analytics & Reports</h1>
        <div className="flex space-x-3">
          <button
            onClick={() => handleExportReport('pdf')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
          >
            <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
            Export PDF
          </button>
          <button
            onClick={() => handleExportReport('excel')}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
          >
            <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex items-center space-x-4">
          <CalendarIcon className="h-6 w-6 text-gray-500" />
          <div>
            <label className="text-sm text-gray-600 mr-2">Start Date:</label>
            <input
              type="date"
              value={dateRange.start_date}
              onChange={(e) => setDateRange({...dateRange, start_date: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="text-sm text-gray-600 mr-2">End Date:</label>
            <input
              type="date"
              value={dateRange.end_date}
              onChange={(e) => setDateRange({...dateRange, end_date: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="text-sm text-gray-600 mr-2">Report Type:</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="overview">Overview</option>
              <option value="transactions">Transactions</option>
              <option value="loans">Loans</option>
              <option value="compliance">Compliance</option>
              <option value="revenue">Revenue</option>
            </select>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Total Revenue</p>
              <p className="text-3xl font-bold">₹{analyticsData?.metrics?.total_revenue?.toLocaleString()}</p>
              <p className="text-sm mt-2 opacity-80">+{analyticsData?.metrics?.revenue_growth}% vs last period</p>
            </div>
            <ChartBarIcon className="h-12 w-12 opacity-80" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Active Loans</p>
              <p className="text-3xl font-bold">{analyticsData?.metrics?.active_loans}</p>
              <p className="text-sm mt-2 opacity-80">₹{analyticsData?.metrics?.loan_portfolio?.toLocaleString()} portfolio</p>
            </div>
            <DocumentChartBarIcon className="h-12 w-12 opacity-80" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Transaction Volume</p>
              <p className="text-3xl font-bold">{analyticsData?.metrics?.transaction_count}</p>
              <p className="text-sm mt-2 opacity-80">₹{analyticsData?.metrics?.transaction_value?.toLocaleString()} total</p>
            </div>
            <ChartBarIcon className="h-12 w-12 opacity-80" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">NPL Ratio</p>
              <p className="text-3xl font-bold">{analyticsData?.metrics?.npl_ratio}%</p>
              <p className="text-sm mt-2 opacity-80">Non-Performing Loans</p>
            </div>
            <DocumentChartBarIcon className="h-12 w-12 opacity-80" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Transaction Trend Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Transaction Trends</h3>
          <div style={{ height: '300px' }}>
            <Line data={transactionTrendData} options={transactionTrendOptions} />
          </div>
        </div>

        {/* Loan Performance Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Loan Performance</h3>
          <div style={{ height: '300px' }}>
            <Doughnut data={loanPerformanceData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Revenue Distribution Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Distribution</h3>
          <div style={{ height: '300px' }}>
            <Pie data={revenueDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Risk Distribution Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Distribution</h3>
          <div style={{ height: '300px' }}>
            <Bar data={riskDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Top Performers Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Top Performing Branches</h3>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Branch</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Growth</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {analyticsData?.top_branches?.map((branch, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {branch.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ₹{branch.revenue?.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                    +{branch.growth}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Top Products</h3>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Count</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Value</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {analyticsData?.top_products?.map((product, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {product.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {product.count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ₹{product.value?.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
