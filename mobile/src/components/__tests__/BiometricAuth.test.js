import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import BiometricAuth, { useBiometricAuth } from '../BiometricAuth';
import ReactNativeBiometrics from 'react-native-biometrics';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock dependencies
jest.mock('react-native-biometrics');
jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

describe('BiometricAuth Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders correctly when biometrics are available', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'FaceID'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('false');

    const { getByText } = render(<BiometricAuth />);

    await waitFor(() => {
      expect(getByText('Face ID Authentication')).toBeTruthy();
    });
  });

  test('renders unavailable message when biometrics not available', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: false,
      biometryType: null
    });

    const { getByText } = render(<BiometricAuth />);

    await waitFor(() => {
      expect(getByText(/not available/i)).toBeTruthy();
    });
  });

  test('enables biometric authentication', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'TouchID'
    });

    ReactNativeBiometrics.prototype.createKeys = jest.fn().mockResolvedValue({
      publicKey: 'test-public-key'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('false');
    AsyncStorage.setItem = jest.fn().mockResolvedValue(undefined);

    const { getByText } = render(<BiometricAuth />);

    await waitFor(() => {
      const enableButton = getByText(/Enable Touch ID/i);
      fireEvent.press(enableButton);
    });

    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('biometric_enabled', 'true');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('biometric_public_key', 'test-public-key');
    });
  });

  test('disables biometric authentication', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'FaceID'
    });

    ReactNativeBiometrics.prototype.deleteKeys = jest.fn().mockResolvedValue(true);

    AsyncStorage.getItem = jest.fn().mockResolvedValue('true');
    AsyncStorage.removeItem = jest.fn().mockResolvedValue(undefined);

    const { getByText } = render(<BiometricAuth />);

    await waitFor(() => {
      const disableButton = getByText(/Disable Face ID/i);
      fireEvent.press(disableButton);
    });

    await waitFor(() => {
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('biometric_enabled');
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('biometric_public_key');
    });
  });

  test('authenticates with biometrics successfully', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'FaceID'
    });

    ReactNativeBiometrics.prototype.createSignature = jest.fn().mockResolvedValue({
      success: true,
      signature: 'test-signature'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('true');

    const onSuccess = jest.fn();
    const { getByText } = render(<BiometricAuth onSuccess={onSuccess} />);

    await waitFor(() => {
      const authButton = getByText(/Authenticate with Face ID/i);
      fireEvent.press(authButton);
    });

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('test-signature');
    });
  });

  test('handles authentication failure', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'TouchID'
    });

    ReactNativeBiometrics.prototype.createSignature = jest.fn().mockRejectedValue(
      new Error('Authentication failed')
    );

    AsyncStorage.getItem = jest.fn().mockResolvedValue('true');

    const onError = jest.fn();
    const { getByText } = render(<BiometricAuth onError={onError} />);

    await waitFor(() => {
      const authButton = getByText(/Authenticate with Touch ID/i);
      fireEvent.press(authButton);
    });

    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
    });
  });

  test('displays correct biometric type icon', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'Biometrics'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('false');

    const { getByText } = render(<BiometricAuth />);

    await waitFor(() => {
      expect(getByText('Biometric Authentication')).toBeTruthy();
    });
  });

  test('shows loading state initially', () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    const { getByTestId } = render(<BiometricAuth />);

    // Component should show loading initially
    expect(() => getByTestId('loading-indicator')).not.toThrow();
  });
});

describe('useBiometricAuth Hook', () => {
  test('returns biometric availability status', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'FaceID'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('true');

    let hookResult;
    function TestComponent() {
      hookResult = useBiometricAuth();
      return null;
    }

    render(<TestComponent />);

    await waitFor(() => {
      expect(hookResult.biometricAvailable).toBe(true);
      expect(hookResult.biometricType).toBe('FaceID');
      expect(hookResult.isBiometricEnabled).toBe(true);
    });
  });

  test('authenticate function works correctly', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'TouchID'
    });

    ReactNativeBiometrics.prototype.createSignature = jest.fn().mockResolvedValue({
      success: true,
      signature: 'test-signature'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('true');

    let hookResult;
    function TestComponent() {
      hookResult = useBiometricAuth();
      return null;
    }

    render(<TestComponent />);

    await waitFor(async () => {
      const result = await hookResult.authenticate();
      expect(result.success).toBe(true);
      expect(result.signature).toBe('test-signature');
    });
  });

  test('enableBiometric function works correctly', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'FaceID'
    });

    ReactNativeBiometrics.prototype.createKeys = jest.fn().mockResolvedValue({
      publicKey: 'test-key'
    });

    AsyncStorage.getItem = jest.fn().mockResolvedValue('false');
    AsyncStorage.setItem = jest.fn().mockResolvedValue(undefined);

    let hookResult;
    function TestComponent() {
      hookResult = useBiometricAuth();
      return null;
    }

    render(<TestComponent />);

    await waitFor(async () => {
      const result = await hookResult.enableBiometric();
      expect(result.success).toBe(true);
    });
  });

  test('disableBiometric function works correctly', async () => {
    ReactNativeBiometrics.prototype.isSensorAvailable = jest.fn().mockResolvedValue({
      available: true,
      biometryType: 'FaceID'
    });

    ReactNativeBiometrics.prototype.deleteKeys = jest.fn().mockResolvedValue(true);

    AsyncStorage.getItem = jest.fn().mockResolvedValue('true');
    AsyncStorage.removeItem = jest.fn().mockResolvedValue(undefined);

    let hookResult;
    function TestComponent() {
      hookResult = useBiometricAuth();
      return null;
    }

    render(<TestComponent />);

    await waitFor(async () => {
      const result = await hookResult.disableBiometric();
      expect(result.success).toBe(true);
    });
  });
});
