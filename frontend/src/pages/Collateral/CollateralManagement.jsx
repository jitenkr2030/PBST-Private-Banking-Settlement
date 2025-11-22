import React, { useState, useEffect } from 'react';
import { HomeIcon, TruckIcon, DocumentTextIcon, CheckCircleIcon, XCircleIcon, ClockIcon } from '@heroicons/react/24/outline';
import axios from 'axios';

const CollateralManagement = () => {
  const [collaterals, setCollaterals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showValuationModal, setShowValuationModal] = useState(false);
  const [selectedCollateral, setSelectedCollateral] = useState(null);
  const [stats, setStats] = useState({
    totalCollateral: 0,
    activeCollateral: 0,
    totalValue: 0,
    pendingValuations: 0
  });

  const [collateralForm, setCollateralForm] = useState({
    loan_id: '',
    collateral_type: 'PROPERTY',
    description: '',
    estimated_value: '',
    location: '',
    ownership_proof: ''
  });

  const [valuationForm, setValuationForm] = useState({
    collateral_id: '',
    valuation_amount: '',
    valuation_method: 'MARKET_COMPARISON',
    valuer_name: '',
    remarks: ''
  });

  useEffect(() => {
    fetchCollaterals();
    fetchStats();
  }, []);

  const fetchCollaterals = async () => {
    try {
      const response = await axios.get('/api/collateral/list', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCollaterals(response.data.collaterals || []);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch collaterals:', error);
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/collateral/statistics', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleRegisterCollateral = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/collateral/register', collateralForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setShowRegisterModal(false);
      setCollateralForm({
        loan_id: '',
        collateral_type: 'PROPERTY',
        description: '',
        estimated_value: '',
        location: '',
        ownership_proof: ''
      });
      fetchCollaterals();
      fetchStats();
    } catch (error) {
      console.error('Failed to register collateral:', error);
      alert('Failed to register collateral');
    }
  };

  const handleSubmitValuation = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/collateral/valuation', valuationForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setShowValuationModal(false);
      setValuationForm({
        collateral_id: '',
        valuation_amount: '',
        valuation_method: 'MARKET_COMPARISON',
        valuer_name: '',
        remarks: ''
      });
      fetchCollaterals();
      fetchStats();
    } catch (error) {
      console.error('Failed to submit valuation:', error);
      alert('Failed to submit valuation');
    }
  };

  const handleVerifyCollateral = async (collateralId) => {
    try {
      await axios.post(`/api/collateral/${collateralId}/verify`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchCollaterals();
      fetchStats();
    } catch (error) {
      console.error('Failed to verify collateral:', error);
      alert('Failed to verify collateral');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      REGISTERED: 'bg-blue-100 text-blue-800',
      VERIFIED: 'bg-green-100 text-green-800',
      PLEDGED: 'bg-purple-100 text-purple-800',
      RELEASED: 'bg-gray-100 text-gray-800',
      LIQUIDATED: 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getTypeIcon = (type) => {
    const icons = {
      PROPERTY: <HomeIcon className="h-5 w-5 text-blue-500" />,
      VEHICLE: <TruckIcon className="h-5 w-5 text-green-500" />,
      SECURITIES: <DocumentTextIcon className="h-5 w-5 text-purple-500" />,
      GOLD: <DocumentTextIcon className="h-5 w-5 text-yellow-500" />
    };
    return icons[type] || <DocumentTextIcon className="h-5 w-5 text-gray-500" />;
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Collateral Management</h1>
        <button
          onClick={() => setShowRegisterModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
        >
          <HomeIcon className="h-5 w-5 mr-2" />
          Register Collateral
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Collaterals</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalCollateral}</p>
            </div>
            <HomeIcon className="h-12 w-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Collaterals</p>
              <p className="text-2xl font-bold text-green-900">{stats.activeCollateral}</p>
            </div>
            <CheckCircleIcon className="h-12 w-12 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Value</p>
              <p className="text-2xl font-bold text-gray-900">₹{stats.totalValue?.toLocaleString()}</p>
            </div>
            <DocumentTextIcon className="h-12 w-12 text-purple-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending Valuations</p>
              <p className="text-2xl font-bold text-orange-900">{stats.pendingValuations}</p>
            </div>
            <ClockIcon className="h-12 w-12 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Collaterals Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">All Collaterals</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loan ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Value</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    Loading collaterals...
                  </td>
                </tr>
              ) : collaterals.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    No collaterals found
                  </td>
                </tr>
              ) : (
                collaterals.map((collateral) => (
                  <tr key={collateral.collateral_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {collateral.collateral_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {collateral.loan_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        {getTypeIcon(collateral.collateral_type)}
                        <span className="ml-2">{collateral.collateral_type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {collateral.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{collateral.estimated_value?.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {collateral.location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(collateral.status)}`}>
                        {collateral.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {collateral.status === 'REGISTERED' && (
                        <button
                          onClick={() => handleVerifyCollateral(collateral.collateral_id)}
                          className="text-blue-600 hover:text-blue-900 mr-3"
                        >
                          Verify
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setSelectedCollateral(collateral);
                          setValuationForm({...valuationForm, collateral_id: collateral.collateral_id});
                          setShowValuationModal(true);
                        }}
                        className="text-green-600 hover:text-green-900 mr-3"
                      >
                        Valuate
                      </button>
                      <button
                        onClick={() => setSelectedCollateral(collateral)}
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

      {/* Register Collateral Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Register New Collateral</h3>
              <form onSubmit={handleRegisterCollateral}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Loan ID</label>
                  <input
                    type="text"
                    required
                    value={collateralForm.loan_id}
                    onChange={(e) => setCollateralForm({...collateralForm, loan_id: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Collateral Type</label>
                  <select
                    value={collateralForm.collateral_type}
                    onChange={(e) => setCollateralForm({...collateralForm, collateral_type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="PROPERTY">Property</option>
                    <option value="VEHICLE">Vehicle</option>
                    <option value="SECURITIES">Securities</option>
                    <option value="GOLD">Gold</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    required
                    value={collateralForm.description}
                    onChange={(e) => setCollateralForm({...collateralForm, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Estimated Value</label>
                  <input
                    type="number"
                    required
                    value={collateralForm.estimated_value}
                    onChange={(e) => setCollateralForm({...collateralForm, estimated_value: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                  <input
                    type="text"
                    required
                    value={collateralForm.location}
                    onChange={(e) => setCollateralForm({...collateralForm, location: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ownership Proof</label>
                  <input
                    type="text"
                    required
                    value={collateralForm.ownership_proof}
                    onChange={(e) => setCollateralForm({...collateralForm, ownership_proof: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Document reference number"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Register
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Valuation Modal */}
      {showValuationModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Submit Valuation</h3>
              <form onSubmit={handleSubmitValuation}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Valuation Amount</label>
                  <input
                    type="number"
                    required
                    value={valuationForm.valuation_amount}
                    onChange={(e) => setValuationForm({...valuationForm, valuation_amount: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Valuation Method</label>
                  <select
                    value={valuationForm.valuation_method}
                    onChange={(e) => setValuationForm({...valuationForm, valuation_method: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="MARKET_COMPARISON">Market Comparison</option>
                    <option value="COST_APPROACH">Cost Approach</option>
                    <option value="INCOME_APPROACH">Income Approach</option>
                    <option value="PROFESSIONAL_APPRAISAL">Professional Appraisal</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Valuer Name</label>
                  <input
                    type="text"
                    required
                    value={valuationForm.valuer_name}
                    onChange={(e) => setValuationForm({...valuationForm, valuer_name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Remarks</label>
                  <textarea
                    value={valuationForm.remarks}
                    onChange={(e) => setValuationForm({...valuationForm, remarks: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowValuationModal(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Submit Valuation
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

export default CollateralManagement;
