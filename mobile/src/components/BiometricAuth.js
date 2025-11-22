import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });

const BiometricAuth = ({ onSuccess, onError }) => {
  const [biometricType, setBiometricType] = useState(null);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkBiometricSupport();
    checkBiometricEnabled();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();

      if (available) {
        setBiometricType(biometryType);
      } else {
        console.log('Biometric authentication is not available on this device');
      }
    } catch (error) {
      console.error('Error checking biometric support:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkBiometricEnabled = async () => {
    try {
      const enabled = await AsyncStorage.getItem('biometric_enabled');
      setIsBiometricEnabled(enabled === 'true');
    } catch (error) {
      console.error('Error checking biometric enabled status:', error);
    }
  };

  const enableBiometricAuth = async () => {
    try {
      // Create new keys for biometric authentication
      const { publicKey } = await rnBiometrics.createKeys();

      // Store public key (in production, send to backend)
      await AsyncStorage.setItem('biometric_public_key', publicKey);
      await AsyncStorage.setItem('biometric_enabled', 'true');

      setIsBiometricEnabled(true);

      Alert.alert(
        'Success',
        'Biometric authentication has been enabled successfully'
      );
    } catch (error) {
      console.error('Error enabling biometric auth:', error);
      Alert.alert('Error', 'Failed to enable biometric authentication');
    }
  };

  const disableBiometricAuth = async () => {
    try {
      await rnBiometrics.deleteKeys();
      await AsyncStorage.removeItem('biometric_public_key');
      await AsyncStorage.removeItem('biometric_enabled');

      setIsBiometricEnabled(false);

      Alert.alert(
        'Success',
        'Biometric authentication has been disabled'
      );
    } catch (error) {
      console.error('Error disabling biometric auth:', error);
      Alert.alert('Error', 'Failed to disable biometric authentication');
    }
  };

  const authenticateWithBiometrics = async () => {
    try {
      const { success, signature } = await rnBiometrics.createSignature({
        promptMessage: 'Authenticate to access your account',
        payload: Date.now().toString(),
        cancelButtonText: 'Cancel'
      });

      if (success) {
        console.log('Biometric authentication successful');
        console.log('Signature:', signature);

        // In production, verify signature with backend
        if (onSuccess) {
          onSuccess(signature);
        }

        return true;
      } else {
        console.log('Biometric authentication cancelled');
        return false;
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
      
      if (onError) {
        onError(error);
      }

      Alert.alert(
        'Authentication Failed',
        'Biometric authentication was not successful. Please try again.'
      );
      return false;
    }
  };

  const getBiometricIcon = () => {
    if (biometricType === BiometryTypes.FaceID) {
      return 'face-recognition';
    } else if (biometricType === BiometryTypes.TouchID || biometricType === BiometryTypes.Biometrics) {
      return 'fingerprint';
    }
    return 'shield-lock';
  };

  const getBiometricName = () => {
    if (biometricType === BiometryTypes.FaceID) {
      return 'Face ID';
    } else if (biometricType === BiometryTypes.TouchID) {
      return 'Touch ID';
    } else if (biometricType === BiometryTypes.Biometrics) {
      return 'Biometric';
    }
    return 'Biometric';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0066CC" />
      </View>
    );
  }

  if (!biometricType) {
    return (
      <View style={styles.container}>
        <Icon name="shield-off" size={60} color="#999" />
        <Text style={styles.unavailableText}>
          Biometric authentication is not available on this device
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Icon name={getBiometricIcon()} size={80} color="#0066CC" />
      
      <Text style={styles.title}>{getBiometricName()} Authentication</Text>
      
      <Text style={styles.description}>
        {isBiometricEnabled
          ? `${getBiometricName()} is enabled for quick and secure access`
          : `Enable ${getBiometricName()} for quick and secure access to your account`}
      </Text>

      {isBiometricEnabled ? (
        <>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={authenticateWithBiometrics}
          >
            <Icon name={getBiometricIcon()} size={24} color="#FFF" />
            <Text style={styles.primaryButtonText}>
              Authenticate with {getBiometricName()}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={disableBiometricAuth}
          >
            <Text style={styles.secondaryButtonText}>
              Disable {getBiometricName()}
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={enableBiometricAuth}
        >
          <Icon name="shield-check" size={24} color="#FFF" />
          <Text style={styles.primaryButtonText}>
            Enable {getBiometricName()}
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.infoBox}>
        <Icon name="information" size={20} color="#0066CC" />
        <Text style={styles.infoText}>
          {getBiometricName()} data is stored securely on your device and never leaves it
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F5F5F5'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0066CC',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    marginBottom: 15,
    minWidth: 280
  },
  primaryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10
  },
  secondaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0066CC',
    minWidth: 280
  },
  secondaryButtonText: {
    color: '#0066CC',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center'
  },
  unavailableText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 40
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 10,
    marginTop: 30,
    maxWidth: 320
  },
  infoText: {
    fontSize: 14,
    color: '#0066CC',
    marginLeft: 10,
    flex: 1
  }
});

// Hook for using biometric authentication
export const useBiometricAuth = () => {
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState(null);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);

  useEffect(() => {
    checkBiometric();
  }, []);

  const checkBiometric = async () => {
    try {
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();
      setBiometricAvailable(available);
      setBiometricType(biometryType);

      const enabled = await AsyncStorage.getItem('biometric_enabled');
      setIsBiometricEnabled(enabled === 'true');
    } catch (error) {
      console.error('Error checking biometric:', error);
    }
  };

  const authenticate = async () => {
    if (!isBiometricEnabled) {
      return { success: false, error: 'Biometric not enabled' };
    }

    try {
      const { success, signature } = await rnBiometrics.createSignature({
        promptMessage: 'Authenticate to continue',
        payload: Date.now().toString()
      });

      return { success, signature };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const enableBiometric = async () => {
    try {
      const { publicKey } = await rnBiometrics.createKeys();
      await AsyncStorage.setItem('biometric_public_key', publicKey);
      await AsyncStorage.setItem('biometric_enabled', 'true');
      setIsBiometricEnabled(true);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const disableBiometric = async () => {
    try {
      await rnBiometrics.deleteKeys();
      await AsyncStorage.removeItem('biometric_public_key');
      await AsyncStorage.removeItem('biometric_enabled');
      setIsBiometricEnabled(false);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  return {
    biometricAvailable,
    biometricType,
    isBiometricEnabled,
    authenticate,
    enableBiometric,
    disableBiometric
  };
};

export default BiometricAuth;
