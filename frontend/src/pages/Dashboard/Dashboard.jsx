/**
 * PBST Banking System - Dashboard Page
 * Main dashboard with key metrics and overview
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

import React, { useEffect, useState } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import {
    BanknotesIcon,
    ArrowTrendingUpIcon,
    ArrowTrendingDownIcon,
    ClockIcon,
    CheckCircleIcon,
    XCircleIcon,
    CurrencyRupeeIcon,
    BuildingLibraryIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { api } from '../../services/api';
import toast from 'react-hot-toast';

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
);

const Dashboard = () => {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalTransactions: 0,
        totalVolume: 0,
        pendingSettlements: 0,
        activeAccounts: 0,
        interbankSettlements: 0,
        cbdcTransactions: 0,
        successRate: 0,
        avgResponseTime: 0
    });
    const [recentTransactions, setRecentTransactions] = useState([]);
    const [settlementTrend, setSettlementTrend] = useState({ labels: [], data: [] });
    const [transactionsByChannel, setTransactionsByChannel] = useState({ labels: [], data: [] });

    useEffect(() => {
        fetchDashboardData();
        const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30 seconds
        return () => clearInterval(interval);
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            
            // Fetch all dashboard data in parallel
            const [
                statsResponse,
                transactionsResponse,
                settlementTrendResponse,
                channelDataResponse
            ] = await Promise.all([
                api.get('/api/dashboard/stats'),
                api.get('/api/transactions/recent?limit=10'),
                api.get('/api/analytics/settlement-trend?days=7'),
                api.get('/api/analytics/transactions-by-channel')
            ]);

            setStats(statsResponse.data.data);
            setRecentTransactions(transactionsResponse.data.data);
            setSettlementTrend(settlementTrendResponse.data.data);
            setTransactionsByChannel(channelDataResponse.data.data);
        } catch (error) {
            toast.error('Failed to load dashboard data');
            console.error('Dashboard data fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    // Stats Cards
    const statsCards = [
        {
            name: 'Total Transactions',
            value: stats.totalTransactions.toLocaleString(),
            icon: BanknotesIcon,
            change: '+12.5%',
            changeType: 'increase',
            color: 'bg-blue-500'
        },
        {
            name: 'Transaction Volume',
            value: `₹${(stats.totalVolume / 1000000).toFixed(2)}M`,
            icon: CurrencyRupeeIcon,
            change: '+8.2%',
            changeType: 'increase',
            color: 'bg-green-500'
        },
        {
            name: 'Pending Settlements',
            value: stats.pendingSettlements.toLocaleString(),
            icon: ClockIcon,
            change: '-3.1%',
            changeType: 'decrease',
            color: 'bg-yellow-500'
        },
        {
            name: 'Active Accounts',
            value: stats.activeAccounts.toLocaleString(),
            icon: BuildingLibraryIcon,
            change: '+5.4%',
            changeType: 'increase',
            color: 'bg-purple-500'
        },
        {
            name: 'Inter-Bank Settlements',
            value: stats.interbankSettlements.toLocaleString(),
            icon: ArrowTrendingUpIcon,
            change: '+24.8%',
            changeType: 'increase',
            color: 'bg-indigo-500'
        },
        {
            name: 'CBDC Transactions',
            value: stats.cbdcTransactions.toLocaleString(),
            icon: BanknotesIcon,
            change: 'NEW',
            changeType: 'neutral',
            color: 'bg-pink-500'
        },
        {
            name: 'Success Rate',
            value: `${stats.successRate}%`,
            icon: CheckCircleIcon,
            change: '+0.5%',
            changeType: 'increase',
            color: 'bg-teal-500'
        },
        {
            name: 'Avg Response Time',
            value: `${stats.avgResponseTime}ms`,
            icon: ClockIcon,
            change: '-12ms',
            changeType: 'decrease',
            color: 'bg-orange-500'
        }
    ];

    // Chart configurations
    const settlementChartData = {
        labels: settlementTrend.labels,
        datasets: [
            {
                label: 'Settlement Volume (₹)',
                data: settlementTrend.data,
                borderColor: 'rgb(99, 102, 241)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                tension: 0.4,
                fill: true
            }
        ]
    };

    const channelChartData = {
        labels: transactionsByChannel.labels,
        datasets: [
            {
                label: 'Transactions by Channel',
                data: transactionsByChannel.data,
                backgroundColor: [
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                    'rgba(139, 92, 246, 0.8)'
                ]
            }
        ]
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
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Overview of your banking operations
                    </p>
                </div>
                <div className="text-sm text-gray-500">
                    Last updated: {format(new Date(), 'PPpp')}
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {statsCards.map((stat) => (
                    <div
                        key={stat.name}
                        className="relative overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:px-6 hover:shadow-lg transition-shadow"
                    >
                        <dt>
                            <div className={`absolute rounded-md ${stat.color} p-3`}>
                                <stat.icon className="h-6 w-6 text-white" aria-hidden="true" />
                            </div>
                            <p className="ml-16 truncate text-sm font-medium text-gray-500">
                                {stat.name}
                            </p>
                        </dt>
                        <dd className="ml-16 flex items-baseline">
                            <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                            <p
                                className={`ml-2 flex items-baseline text-sm font-semibold ${
                                    stat.changeType === 'increase'
                                        ? 'text-green-600'
                                        : stat.changeType === 'decrease'
                                        ? 'text-red-600'
                                        : 'text-gray-500'
                                }`}
                            >
                                {stat.changeType === 'increase' && (
                                    <ArrowTrendingUpIcon className="h-5 w-5 flex-shrink-0 self-center text-green-500" />
                                )}
                                {stat.changeType === 'decrease' && (
                                    <ArrowTrendingDownIcon className="h-5 w-5 flex-shrink-0 self-center text-red-500" />
                                )}
                                <span className="ml-1">{stat.change}</span>
                            </p>
                        </dd>
                    </div>
                ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Settlement Trend */}
                <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                        Settlement Trend (7 Days)
                    </h3>
                    <Line
                        data={settlementChartData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: {
                                legend: {
                                    display: false
                                },
                                tooltip: {
                                    mode: 'index',
                                    intersect: false,
                                }
                            },
                            scales: {
                                y: {
                                    beginAtZero: true,
                                    ticks: {
                                        callback: (value) => `₹${(value / 1000000).toFixed(1)}M`
                                    }
                                }
                            }
                        }}
                    />
                </div>

                {/* Transactions by Channel */}
                <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                        Transactions by Channel
                    </h3>
                    <Doughnut
                        data={channelChartData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: true,
                            plugins: {
                                legend: {
                                    position: 'bottom'
                                }
                            }
                        }}
                    />
                </div>
            </div>

            {/* Recent Transactions */}
            <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">Recent Transactions</h3>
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
                                    Amount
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
                            {recentTransactions.map((transaction) => (
                                <tr key={transaction.transactionId} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {transaction.transactionId}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {transaction.type}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        ₹{transaction.amount.toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                transaction.status === 'COMPLETED'
                                                    ? 'bg-green-100 text-green-800'
                                                    : transaction.status === 'PENDING'
                                                    ? 'bg-yellow-100 text-yellow-800'
                                                    : 'bg-red-100 text-red-800'
                                            }`}
                                        >
                                            {transaction.status === 'COMPLETED' && (
                                                <CheckCircleIcon className="mr-1 h-4 w-4" />
                                            )}
                                            {transaction.status === 'FAILED' && (
                                                <XCircleIcon className="mr-1 h-4 w-4" />
                                            )}
                                            {transaction.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {format(new Date(transaction.timestamp), 'PPp')}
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

export default Dashboard;
