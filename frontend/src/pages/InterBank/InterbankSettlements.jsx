/**
 * PBST Banking System - Inter-Bank Settlements Page
 * Manage inter-bank settlements with atomic swaps
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

import React, { useEffect, useState } from 'react';
import {
    ArrowsRightLeftIcon,
    CheckCircleIcon,
    ClockIcon,
    XCircleIcon,
    BuildingLibraryIcon,
    BanknotesIcon,
    ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

const InterbankSettlements = () => {
    const [settlements, setSettlements] = useState([]);
    const [banks, setBanks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showInitiateModal, setShowInitiateModal] = useState(false);
    const [selectedSettlement, setSelectedSettlement] = useState(null);
    const [formData, setFormData] = useState({
        destBankId: '',
        amount: '',
        currency: 'INR',
        sourceRef: '',
        metadata: {}
    });

    useEffect(() => {
        fetchSettlements();
        fetchBanks();
        const interval = setInterval(fetchSettlements, 10000); // Refresh every 10 seconds
        return () => clearInterval(interval);
    }, []);

    const fetchSettlements = async () => {
        try {
            const response = await api.get('/api/interbank/settlements');
            setSettlements(response.data.data);
        } catch (error) {
            toast.error('Failed to load settlements');
        } finally {
            setLoading(false);
        }
    };

    const fetchBanks = async () => {
        try {
            const response = await api.get('/api/interbank/banks');
            setBanks(response.data.data);
        } catch (error) {
            toast.error('Failed to load banks');
        }
    };

    const handleInitiateSettlement = async (e) => {
        e.preventDefault();
        
        try {
            const settlementId = `IB-${Date.now()}`;
            const response = await api.post('/api/interbank/settlements/initiate', {
                settlementId,
                sourceBankId: 'BANK001', // Current bank
                ...formData
            });

            toast.success('Settlement initiated successfully');
            setShowInitiateModal(false);
            setFormData({
                destBankId: '',
                amount: '',
                currency: 'INR',
                sourceRef: '',
                metadata: {}
            });
            fetchSettlements();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to initiate settlement');
        }
    };

    const handleAcceptSettlement = async (settlementId) => {
        try {
            await api.post(`/api/interbank/settlements/${settlementId}/accept`, {
                destBankId: 'BANK001',
                destRef: `ACCEPT-${Date.now()}`
            });
            toast.success('Settlement accepted');
            fetchSettlements();
        } catch (error) {
            toast.error('Failed to accept settlement');
        }
    };

    const handleCompleteSettlement = async (settlementId, secret) => {
        try {
            await api.post(`/api/interbank/settlements/${settlementId}/complete`, {
                sourceBankId: 'BANK001',
                secret
            });
            toast.success('Settlement completed');
            fetchSettlements();
        } catch (error) {
            toast.error('Failed to complete settlement');
        }
    };

    const handleCancelSettlement = async (settlementId) => {
        try {
            await api.post(`/api/interbank/settlements/${settlementId}/cancel`, {
                bankId: 'BANK001',
                reason: 'User cancellation'
            });
            toast.success('Settlement cancelled');
            fetchSettlements();
        } catch (error) {
            toast.error('Failed to cancel settlement');
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            INITIATED: {
                color: 'bg-yellow-100 text-yellow-800',
                icon: ClockIcon,
                text: 'Initiated'
            },
            ACCEPTED: {
                color: 'bg-blue-100 text-blue-800',
                icon: CheckCircleIcon,
                text: 'Accepted'
            },
            COMPLETED: {
                color: 'bg-green-100 text-green-800',
                icon: CheckCircleIcon,
                text: 'Completed'
            },
            CANCELLED: {
                color: 'bg-red-100 text-red-800',
                icon: XCircleIcon,
                text: 'Cancelled'
            }
        };

        const badge = badges[status] || badges.INITIATED;
        const Icon = badge.icon;

        return (
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                <Icon className="mr-1.5 h-4 w-4" />
                {badge.text}
            </span>
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Inter-Bank Settlements</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Atomic swap-based settlements between banks
                    </p>
                </div>
                <button
                    onClick={() => setShowInitiateModal(true)}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <ArrowsRightLeftIcon className="mr-2 h-5 w-5" />
                    Initiate Settlement
                </button>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <ClockIcon className="h-8 w-8 text-yellow-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    Pending Settlements
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    {settlements.filter(s => s.status === 'INITIATED' || s.status === 'ACCEPTED').length}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <CheckCircleIcon className="h-8 w-8 text-green-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    Completed Today
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    {settlements.filter(s => s.status === 'COMPLETED').length}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <BuildingLibraryIcon className="h-8 w-8 text-indigo-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    Connected Banks
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    {banks.length}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>
            </div>

            {/* Settlements Table */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">Settlement History</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Settlement ID
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Source → Destination
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Amount
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Time Lock
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {settlements.map((settlement) => (
                                <tr key={settlement.settlementId} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {settlement.settlementId}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <div className="flex items-center">
                                            <span className="font-medium text-gray-900">
                                                {settlement.sourceBankId}
                                            </span>
                                            <ArrowsRightLeftIcon className="mx-2 h-4 w-4 text-gray-400" />
                                            <span className="font-medium text-gray-900">
                                                {settlement.destBankId}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        <div className="flex items-center">
                                            <BanknotesIcon className="mr-1 h-4 w-4 text-green-500" />
                                            ₹{settlement.amount.toLocaleString()}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {getStatusBadge(settlement.status)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {settlement.timeLock ? (
                                            <div>
                                                <div>{format(new Date(settlement.timeLock), 'PPp')}</div>
                                                {new Date(settlement.timeLock) > new Date() ? (
                                                    <div className="text-xs text-green-600">Active</div>
                                                ) : (
                                                    <div className="text-xs text-red-600">Expired</div>
                                                )}
                                            </div>
                                        ) : (
                                            '-'
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                        {settlement.status === 'INITIATED' && (
                                            <>
                                                <button
                                                    onClick={() => handleAcceptSettlement(settlement.settlementId)}
                                                    className="text-green-600 hover:text-green-900"
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    onClick={() => handleCancelSettlement(settlement.settlementId)}
                                                    className="text-red-600 hover:text-red-900"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                        {settlement.status === 'ACCEPTED' && (
                                            <button
                                                onClick={() => setSelectedSettlement(settlement)}
                                                className="text-indigo-600 hover:text-indigo-900"
                                            >
                                                Complete
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Initiate Settlement Modal */}
            {showInitiateModal && (
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">
                            Initiate Inter-Bank Settlement
                        </h3>
                        <form onSubmit={handleInitiateSettlement} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Destination Bank
                                </label>
                                <select
                                    value={formData.destBankId}
                                    onChange={(e) => setFormData({ ...formData, destBankId: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                >
                                    <option value="">Select bank...</option>
                                    {banks.map((bank) => (
                                        <option key={bank.bankId} value={bank.bankId}>
                                            {bank.bankName} ({bank.swiftCode})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Amount
                                </label>
                                <input
                                    type="number"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                    min="0.01"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Reference
                                </label>
                                <input
                                    type="text"
                                    value={formData.sourceRef}
                                    onChange={(e) => setFormData({ ...formData, sourceRef: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowInitiateModal(false)}
                                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Initiate Settlement
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InterbankSettlements;
