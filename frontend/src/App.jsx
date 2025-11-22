/**
 * PBST Banking System - React Dashboard
 * Main Application Component
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import store from './store';
import { useAuth } from './hooks/useAuth';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import Login from './pages/Auth/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import Accounts from './pages/Accounts/Accounts';
import Transactions from './pages/Transactions/Transactions';
import Settlements from './pages/Settlements/Settlements';
import InterbankSettlements from './pages/InterBank/InterbankSettlements';
import CBDCTransactions from './pages/CBDC/CBDCTransactions';
import CBDCWallets from './pages/CBDC/CBDCWallets';
import QuantumKeys from './pages/Security/QuantumKeys';
import Analytics from './pages/Analytics/Analytics';
import Reports from './pages/Reports/Reports';
import Integrations from './pages/Integrations/Integrations';
import Settings from './pages/Settings/Settings';
import NotFound from './pages/NotFound';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Main App Component
function App() {
    return (
        <Provider store={store}>
            <Router>
                <div className="App">
                    <Routes>
                        {/* Auth Routes */}
                        <Route path="/login" element={
                            <AuthLayout>
                                <Login />
                            </AuthLayout>
                        } />

                        {/* Protected Dashboard Routes */}
                        <Route path="/" element={
                            <ProtectedRoute>
                                <DashboardLayout />
                            </ProtectedRoute>
                        }>
                            <Route index element={<Dashboard />} />
                            <Route path="accounts" element={<Accounts />} />
                            <Route path="transactions" element={<Transactions />} />
                            <Route path="settlements" element={<Settlements />} />
                            
                            {/* Inter-Bank */}
                            <Route path="interbank">
                                <Route path="settlements" element={<InterbankSettlements />} />
                            </Route>
                            
                            {/* CBDC */}
                            <Route path="cbdc">
                                <Route path="transactions" element={<CBDCTransactions />} />
                                <Route path="wallets" element={<CBDCWallets />} />
                            </Route>
                            
                            {/* Security */}
                            <Route path="security">
                                <Route path="quantum-keys" element={<QuantumKeys />} />
                            </Route>
                            
                            {/* Analytics & Reports */}
                            <Route path="analytics" element={<Analytics />} />
                            <Route path="reports" element={<Reports />} />
                            
                            {/* Integrations */}
                            <Route path="integrations" element={<Integrations />} />
                            
                            {/* Settings */}
                            <Route path="settings" element={<Settings />} />
                        </Route>

                        {/* 404 */}
                        <Route path="*" element={<NotFound />} />
                    </Routes>

                    {/* Toast Notifications */}
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            duration: 4000,
                            style: {
                                background: '#363636',
                                color: '#fff',
                            },
                            success: {
                                duration: 3000,
                                iconTheme: {
                                    primary: '#10b981',
                                    secondary: '#fff',
                                },
                            },
                            error: {
                                duration: 5000,
                                iconTheme: {
                                    primary: '#ef4444',
                                    secondary: '#fff',
                                },
                            },
                        }}
                    />
                </div>
            </Router>
        </Provider>
    );
}

export default App;
