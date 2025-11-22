/**
 * PBST Banking System - CBDC Transactions Page
 * Manage CBDC (RBI Digital Rupee) transactions
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

import React, { useEffect, useState } from 'react';
import {
    BanknotesIcon,
    ArrowDownIcon,
    ArrowUpIcon,
    ClockIcon,
    CheckCircleIcon,
    XCircleIcon,
    WalletIcon
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

const CBDCTransactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [showDisburseModal, setShowDisburseModal] = useState(false);
    const [acceptForm, setAcceptForm] = useState({
        customerId: '',
        customerCBDCWallet: '',
        amount: '',
        pbstAccountNumber: ''
    });
    const [disburseForm, setDisburseForm] = useState({
        customerId: '',
        customerCBDCWallet: '',
        pbstAmount: '',
        pbstAccountNumber: ''
    });

    useEffect(() => {
        fetchTransactions();
        const interval = setInterval(fetchTransactions, 10000); // Refresh every 10 seconds
        return () => clearInterval(interval);
    }, []);

    const fetchTransactions = async () => {
        try {
            const response = await api.get('/api/cbdc/transactions');
            setTransactions(response.data.data);
        } catch (error) {
            toast.error('Failed to load CBDC transactions');
        } finally {
            setLoading(false);
        }
    };

    const handleAcceptCBDC = async (e) => {
        e.preventDefault();
        
        try {
            const response = await api.post('/api/cbdc/accept', acceptForm);
            toast.success('CBDC accepted and converted to PBST successfully');
            setShowAcceptModal(false);
            setAcceptForm({
                customerId: '',
                customerCBDCWallet: '',
                amount: '',
                pbstAccountNumber: ''
            });
            fetchTransactions();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to accept CBDC');
        }
    };

    const handleDisburseCBDC = async (e) => {
        e.preventDefault();
        
        try {
            const response = await api.post('/api/cbdc/disburse', disburseForm);
            toast.success('PBST converted and disbursed as CBDC successfully');
            setShowDisburseModal(false);
            setDisburseForm({
                customerId: '',
                customerCBDCWallet: '',
                pbstAmount: '',
                pbstAccountNumber: ''
            });
            fetchTransactions();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to disburse CBDC');
        }
    };

    const getTransactionTypeBadge = (type) => {
        const badges = {
            ACCEPT: {
                color: 'bg-green-100 text-green-800',
                icon: ArrowDownIcon,
                text: 'Accept'
            },
            DISBURSE: {
                color: 'bg-blue-100 text-blue-800',
                icon: ArrowUpIcon,
                text: 'Disburse'
            },
            WHOLESALE_SETTLEMENT: {
                color: 'bg-purple-100 text-purple-800',
                icon: BanknotesIcon,
                text: 'Wholesale'
            }
        };

        const badge = badges[type] || badges.ACCEPT;
        const Icon = badge.icon;

        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
                <Icon className="mr-1 h-3 w-3" />
                {badge.text}
            </span>
        );
    };

    const getCBDCTypeBadge = (type) => {
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                type === 'RETAIL' ? 'bg-indigo-100 text-indigo-800' : 'bg-orange-100 text-orange-800'
            }`}>
                {type}
            </span>
        );
    };

    const getStatusBadge = (status) => {
        const badges = {
            PENDING: {
                color: 'bg-yellow-100 text-yellow-800',
                icon: ClockIcon
            },
            COMPLETED: {
                color: 'bg-green-100 text-green-800',
                icon: CheckCircleIcon
            },
            FAILED: {
                color: 'bg-red-100 text-red-800',
                icon: XCircleIcon
            }
        };

        const badge = badges[status] || badges.PENDING;
        const Icon = badge.icon;

        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
                <Icon className="mr-1 h-3 w-3" />
                {status}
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
                    <h1 className="text-2xl font-bold text-gray-900">CBDC Transactions</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        RBI Digital Rupee - PBST Conversion Management
                    </p>
                </div>
                <div className="flex space-x-3">
                    <button
                        onClick={() => setShowAcceptModal(true)}
                        className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
                    >
                        <ArrowDownIcon className="mr-2 h-5 w-5" />
                        Accept CBDC
                    </button>
                    <button
                        onClick={() => setShowDisburseModal(true)}
                        className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                    >
                        <ArrowUpIcon className="mr-2 h-5 w-5" />
                        Disburse CBDC
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-4">
                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <ArrowDownIcon className="h-8 w-8 text-green-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    CBDC Accepted
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    {transactions.filter(t => t.transactionType === 'ACCEPT' && t.status === 'COMPLETED').length}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <ArrowUpIcon className="h-8 w-8 text-blue-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    CBDC Disbursed
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    {transactions.filter(t => t.transactionType === 'DISBURSE' && t.status === 'COMPLETED').length}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <BanknotesIcon className="h-8 w-8 text-indigo-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    Total Volume
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    ₹{transactions
                                        .filter(t => t.status === 'COMPLETED')
                                        .reduce((sum, t) => sum + parseFloat(t.amount), 0)
                                        .toLocaleString()}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                        <div className="flex-shrink-0">
                            <ClockIcon className="h-8 w-8 text-yellow-500" />
                        </div>
                        <div className="ml-5 w-0 flex-1">
                            <dl>
                                <dt className="text-sm font-medium text-gray-500 truncate">
                                    Pending
                                </dt>
                                <dd className="text-2xl font-bold text-gray-900">
                                    {transactions.filter(t => t.status === 'PENDING').length}
                                </dd>
                            </dl>
                        </div>
                    </div>
                </div>
            </div>

            {/* Transactions Table */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">Transaction History</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Transaction ID
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Type
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    CBDC Type
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Customer
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Amount
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Fee
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Time
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {transactions.map((transaction) => (
                                <tr key={transaction.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {transaction.id}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {getTransactionTypeBadge(transaction.transactionType)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {getCBDCTypeBadge(transaction.cbdcType)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {transaction.customerId || '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        ₹{parseFloat(transaction.amount).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        ₹{parseFloat(transaction.fee || 0).toFixed(2)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {getStatusBadge(transaction.status)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {format(new Date(transaction.createdAt), 'PPp')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Accept CBDC Modal */}
            {showAcceptModal && (
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">
                            Accept CBDC from Customer
                        </h3>
                        <form onSubmit={handleAcceptCBDC} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Customer ID
                                </label>
                                <input
                                    type="text"
                                    value={acceptForm.customerId}
                                    onChange={(e) => setAcceptForm({ ...acceptForm, customerId: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Customer CBDC Wallet
                                </label>
                                <input
                                    type="text"
                                    value={acceptForm.customerCBDCWallet}
                                    onChange={(e) => setAcceptForm({ ...acceptForm, customerCBDCWallet: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    CBDC Amount
                                </label>
                                <input
                                    type="number"
                                    value={acceptForm.amount}
                                    onChange={(e) => setAcceptForm({ ...acceptForm, amount: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                    min="0.01"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    PBST Account Number
                                </label>
                                <input
                                    type="text"
                                    value={acceptForm.pbstAccountNumber}
                                    onChange={(e) => setAcceptForm({ ...acceptForm, pbstAccountNumber: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowAcceptModal(false)}
                                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
                                >
                                    Accept CBDC
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Disburse CBDC Modal */}
            {showDisburseModal && (
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">
                            Disburse CBDC to Customer
                        </h3>
                        <form onSubmit={handleDisburseCBDC} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Customer ID
                                </label>
                                <input
                                    type="text"
                                    value={disburseForm.customerId}
                                    onChange={(e) => setDisburseForm({ ...disburseForm, customerId: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    Customer CBDC Wallet
                                </label>
                                <input
                                    type="text"
                                    value={disburseForm.customerCBDCWallet}
                                    onChange={(e) => setDisburseForm({ ...disburseForm, customerCBDCWallet: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    PBST Amount
                                </label>
                                <input
                                    type="number"
                                    value={disburseForm.pbstAmount}
                                    onChange={(e) => setDisburseForm({ ...disburseForm, pbstAmount: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                    min="0.01"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">
                                    PBST Account Number
                                </label>
                                <input
                                    type="text"
                                    value={disburseForm.pbstAccountNumber}
                                    onChange={(e) => setDisburseForm({ ...disburseForm, pbstAccountNumber: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            </div>

                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowDisburseModal(false)}
                                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                                >
                                    Disburse CBDC
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CBDCTransactions;
