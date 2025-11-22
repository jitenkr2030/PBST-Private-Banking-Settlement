import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { StatusBar, Platform } from 'react-native';

import store from './store';
import { loadAuthToken } from './store/authSlice';

// Screens
import SplashScreen from './screens/SplashScreen';
import LoginScreen from './screens/Auth/LoginScreen';
import BiometricLoginScreen from './screens/Auth/BiometricLoginScreen';
import DashboardScreen from './screens/Dashboard/DashboardScreen';
import TransactionsScreen from './screens/Transactions/TransactionsScreen';
import TransactionDetailScreen from './screens/Transactions/TransactionDetailScreen';
import InterbankScreen from './screens/Interbank/InterbankScreen';
import CBDCScreen from './screens/CBDC/CBDCScreen';
import LoansScreen from './screens/Loans/LoansScreen';
import LoanDetailScreen from './screens/Loans/LoanDetailScreen';
import SettingsScreen from './screens/Settings/SettingsScreen';
import ProfileScreen from './screens/Settings/ProfileScreen';
import NotificationsScreen from './screens/Notifications/NotificationsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Main Tab Navigator
const MainTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Dashboard') {
            iconName = focused ? 'view-dashboard' : 'view-dashboard-outline';
          } else if (route.name === 'Transactions') {
            iconName = focused ? 'swap-horizontal' : 'swap-horizontal';
          } else if (route.name === 'Loans') {
            iconName = focused ? 'cash-multiple' : 'cash-multiple';
          } else if (route.name === 'More') {
            iconName = focused ? 'menu' : 'menu';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#6b7280',
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 90 : 60,
          paddingBottom: Platform.OS === 'ios' ? 20 : 8,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: '#2563eb',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{
          title: 'PBST Banking',
        }}
      />
      <Tab.Screen 
        name="Transactions" 
        component={TransactionsScreen}
        options={{
          title: 'Transactions',
        }}
      />
      <Tab.Screen 
        name="Loans" 
        component={LoansScreen}
        options={{
          title: 'Loans',
        }}
      />
      <Tab.Screen 
        name="More" 
        component={SettingsScreen}
        options={{
          title: 'More',
        }}
      />
    </Tab.Navigator>
  );
};

// Main App Component
const App = () => {
  useEffect(() => {
    // Load saved auth token on app start
    store.dispatch(loadAuthToken());
  }, []);

  return (
    <Provider store={store}>
      <StatusBar barStyle="light-content" backgroundColor="#2563eb" />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: '#2563eb',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          {/* Auth Screens */}
          <Stack.Screen 
            name="Splash" 
            component={SplashScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Login" 
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="BiometricLogin" 
            component={BiometricLoginScreen}
            options={{ headerShown: false }}
          />
          
          {/* Main App */}
          <Stack.Screen 
            name="Main" 
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          
          {/* Detail Screens */}
          <Stack.Screen 
            name="TransactionDetail" 
            component={TransactionDetailScreen}
            options={{ title: 'Transaction Details' }}
          />
          <Stack.Screen 
            name="LoanDetail" 
            component={LoanDetailScreen}
            options={{ title: 'Loan Details' }}
          />
          <Stack.Screen 
            name="Interbank" 
            component={InterbankScreen}
            options={{ title: 'Inter-Bank Settlements' }}
          />
          <Stack.Screen 
            name="CBDC" 
            component={CBDCScreen}
            options={{ title: 'CBDC Transactions' }}
          />
          <Stack.Screen 
            name="Notifications" 
            component={NotificationsScreen}
            options={{ title: 'Notifications' }}
          />
          <Stack.Screen 
            name="Profile" 
            component={ProfileScreen}
            options={{ title: 'Profile Settings' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </Provider>
  );
};

export default App;
