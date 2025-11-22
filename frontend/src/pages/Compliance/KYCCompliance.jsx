import React, { useState, useEffect } from 'react';
import { ShieldCheckIcon, UserIcon, DocumentCheckIcon, ExclamationTriangleIcon, ClockIcon } from '@heroicons/react/24/outline';
import axios from 'axios';

const KYCCompliance = () => {
  const [kycRecords, setKycRecords] = useState([]);
  const [amlAlerts, setAmlAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('kyc');
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [stats, setStats] = useState({
    totalKYC: 0,
    pendingVerification: 0,
    verified: 0,
    amlAlerts: 0,
    riskScore: 0
  });

  const [verificationForm, setVerificationForm] = useState({
    kyc_id: '',
    status: 'APPROVED',
    remarks: '',
    verified_by: ''
  });

  useEffect(() => {
    fetchKYCRecords();
    fetchAMLAlerts();
    fetchStats();
  }, []);

  const fetchKYCRecords = async () => {
    try {
      const response = await axios.get('/api/kyc/list', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setKycRecords(response.data.records || []);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch KYC records:', error);
      setLoading(false);
    }
  };

  const fetchAMLAlerts = async () => {
    try {
      const response = await axios.get('/api/aml/alerts', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAmlAlerts(response.data.alerts || []);
    } catch (error) {
      console.error('Failed to fetch AML alerts:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/kyc/statistics', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleVerifyKYC = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/kyc/verify', verificationForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setShowVerifyModal(false);
      setVerificationForm({
        kyc_id: '',
        status: 'APPROVED',
        remarks: '',
        verified_by: ''
      });
      fetchKYCRecords();
      fetchStats();
    } catch (error) {
      console.error('Failed to verify KYC:', error);
      alert('Failed to verify KYC');
    }
  };

  const handleAMLScreening = async (customerId) => {
    try {
      await axios.post('/api/aml/screen', { customer_id: customerId }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchAMLAlerts();
      fetchStats();
    } catch (error) {
      console.error('Failed to run AML screening:', error);
      alert('Failed to run AML screening');
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await axios.post(`/api/aml/alerts/${alertId}/resolve`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchAMLAlerts();
      fetchStats();
    } catch (error) {
      console.error('Failed to resolve alert:', error);
      alert('Failed to resolve alert');
    }
  };

  const getKYCStatusBadge = (status) => {
    const badges = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      EXPIRED: 'bg-gray-100 text-gray-800',
      UNDER_REVIEW: 'bg-blue-100 text-blue-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getRiskLevelBadge = (level) => {
    const badges = {
      LOW: 'bg-green-100 text-green-800',
      MEDIUM: 'bg-yellow-100 text-yellow-800',
      HIGH: 'bg-orange-100 text-orange-800',
      CRITICAL: 'bg-red-100 text-red-800'
    };
    return badges[level] || 'bg-gray-100 text-gray-800';
  };

  const getAlertTypeBadge = (type) => {
    const badges = {
      SUSPICIOUS_TRANSACTION: 'bg-red-100 text-red-800',
      PEP_MATCH: 'bg-purple-100 text-purple-800',
      SANCTIONS_MATCH: 'bg-red-100 text-red-800',
      HIGH_RISK_COUNTRY: 'bg-orange-100 text-orange-800',
      PATTERN_ANOMALY: 'bg-yellow-100 text-yellow-800'
    };
    return badges[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">KYC & AML Compliance</h1>
        <div className="flex space-x-3">
          <button
            onClick={() => setActiveTab('kyc')}
            className={`px-4 py-2 rounded-lg ${activeTab === 'kyc' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            KYC Management
          </button>
          <button
            onClick={() => setActiveTab('aml')}
            className={`px-4 py-2 rounded-lg ${activeTab === 'aml' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            AML Alerts
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total KYC</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalKYC}</p>
            </div>
            <UserIcon className="h-12 w-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-900">{stats.pendingVerification}</p>
            </div>
            <ClockIcon className="h-12 w-12 text-yellow-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Verified</p>
              <p className="text-2xl font-bold text-green-900">{stats.verified}</p>
            </div>
            <ShieldCheckIcon className="h-12 w-12 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">AML Alerts</p>
              <p className="text-2xl font-bold text-red-900">{stats.amlAlerts}</p>
            </div>
            <ExclamationTriangleIcon className="h-12 w-12 text-red-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Risk Score</p>
              <p className="text-2xl font-bold text-gray-900">{stats.riskScore?.toFixed(1)}</p>
            </div>
            <DocumentCheckIcon className="h-12 w-12 text-purple-500" />
          </div>
        </div>
      </div>

      {/* KYC Management Tab */}
      {activeTab === 'kyc' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">KYC Records</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">KYC ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Document Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Document No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Level</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                      Loading KYC records...
                    </td>
                  </tr>
                ) : kycRecords.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                      No KYC records found
                    </td>
                  </tr>
                ) : (
                  kycRecords.map((record) => (
                    <tr key={record.kyc_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {record.kyc_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.customer_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.document_type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.document_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRiskLevelBadge(record.risk_level)}`}>
                          {record.risk_level}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getKYCStatusBadge(record.status)}`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(record.submitted_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {record.status === 'PENDING' && (
                          <button
                            onClick={() => {
                              setSelectedRecord(record);
                              setVerificationForm({...verificationForm, kyc_id: record.kyc_id});
                              setShowVerifyModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-900 mr-3"
                          >
                            Verify
                          </button>
                        )}
                        <button
                          onClick={() => handleAMLScreening(record.customer_id)}
                          className="text-purple-600 hover:text-purple-900 mr-3"
                        >
                          AML Screen
                        </button>
                        <button
                          onClick={() => setSelectedRecord(record)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AML Alerts Tab */}
      {activeTab === 'aml' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">AML Alerts</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Alert ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Alert Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Level</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Detected</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {amlAlerts.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                      No AML alerts found
                    </td>
                  </tr>
                ) : (
                  amlAlerts.map((alert) => (
                    <tr key={alert.alert_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {alert.alert_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {alert.customer_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getAlertTypeBadge(alert.alert_type)}`}>
                          {alert.alert_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRiskLevelBadge(alert.risk_level)}`}>
                          {alert.risk_level}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {alert.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(alert.detected_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${alert.status === 'OPEN' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                          {alert.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {alert.status === 'OPEN' && (
                          <button
                            onClick={() => handleResolveAlert(alert.alert_id)}
                            className="text-green-600 hover:text-green-900 mr-3"
                          >
                            Resolve
                          </button>
                        )}
                        <button
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          Investigate
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Verify KYC Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Verify KYC</h3>
              <form onSubmit={handleVerifyKYC}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Verification Status</label>
                  <select
                    value={verificationForm.status}
                    onChange={(e) => setVerificationForm({...verificationForm, status: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="APPROVED">Approve</option>
                    <option value="REJECTED">Reject</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Verified By</label>
                  <input
                    type="text"
                    required
                    value={verificationForm.verified_by}
                    onChange={(e) => setVerificationForm({...verificationForm, verified_by: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Remarks</label>
                  <textarea
                    value={verificationForm.remarks}
                    onChange={(e) => setVerificationForm({...verificationForm, remarks: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="4"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowVerifyModal(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Submit Verification
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KYCCompliance;
