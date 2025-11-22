import pushNotificationService, { usePushNotifications } from '../pushNotificationService';
import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PushNotification from 'react-native-push-notification';
import { renderHook, act, waitFor } from '@testing-library/react-native';

// Mock dependencies
jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    requestPermission: jest.fn(),
    getToken: jest.fn(),
    onTokenRefresh: jest.fn(),
    onMessage: jest.fn(),
    setBackgroundMessageHandler: jest.fn(),
    onNotificationOpenedApp: jest.fn(),
    getInitialNotification: jest.fn(),
  })),
  AuthorizationStatus: {
    AUTHORIZED: 1,
    PROVISIONAL: 2,
    DENIED: 0
  }
}));

jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native-push-notification');

describe('PushNotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestPermissions', () => {
    test('returns true when permission is granted', async () => {
      messaging().requestPermission = jest.fn().mockResolvedValue(1); // AUTHORIZED
      messaging().getToken = jest.fn().mockResolvedValue('test-fcm-token');
      AsyncStorage.setItem = jest.fn().mockResolvedValue(undefined);

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe(true);
      expect(messaging().requestPermission).toHaveBeenCalled();
    });

    test('returns false when permission is denied', async () => {
      messaging().requestPermission = jest.fn().mockResolvedValue(0); // DENIED

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe(false);
    });

    test('handles permission request errors', async () => {
      messaging().requestPermission = jest.fn().mockRejectedValue(new Error('Permission error'));

      const result = await pushNotificationService.requestPermissions();

      expect(result).toBe(false);
    });
  });

  describe('getFCMToken', () => {
    test('retrieves and stores FCM token', async () => {
      const mockToken = 'test-fcm-token-123';
      messaging().getToken = jest.fn().mockResolvedValue(mockToken);
      AsyncStorage.setItem = jest.fn().mockResolvedValue(undefined);

      const token = await pushNotificationService.getFCMToken();

      expect(token).toBe(mockToken);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('fcm_token', mockToken);
    });

    test('returns null when token retrieval fails', async () => {
      messaging().getToken = jest.fn().mockRejectedValue(new Error('Token error'));

      const token = await pushNotificationService.getFCMToken();

      expect(token).toBeNull();
    });
  });

  describe('showLocalNotification', () => {
    test('displays local notification with correct parameters', () => {
      const notificationData = {
        title: 'Test Notification',
        message: 'This is a test message',
        data: { type: 'transaction' },
        channelId: 'transaction-channel'
      };

      pushNotificationService.showLocalNotification(notificationData);

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Test Notification',
          message: 'This is a test message',
          channelId: 'transaction-channel'
        })
      );
    });

    test('uses default values when not provided', () => {
      pushNotificationService.showLocalNotification({});

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'PBST Banking',
          message: 'You have a new notification',
          channelId: 'default-channel'
        })
      );
    });
  });

  describe('scheduleLocalNotification', () => {
    test('schedules notification for future date', () => {
      const futureDate = new Date(Date.now() + 3600000); // 1 hour from now

      pushNotificationService.scheduleLocalNotification({
        title: 'Scheduled Notification',
        message: 'This is scheduled',
        date: futureDate
      });

      expect(PushNotification.localNotificationSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Scheduled Notification',
          message: 'This is scheduled',
          date: expect.any(Date)
        })
      );
    });
  });

  describe('sendTransactionNotification', () => {
    test('sends transaction notification with correct data', () => {
      pushNotificationService.sendTransactionNotification(5000, 'Transfer', 'Success');

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Transaction Alert',
          message: expect.stringContaining('5,000'),
          channelId: 'transaction-channel'
        })
      );
    });
  });

  describe('sendSecurityAlert', () => {
    test('sends security alert with high priority', () => {
      pushNotificationService.sendSecurityAlert('Suspicious login detected');

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Security Alert',
          message: 'Suspicious login detected',
          channelId: 'security-channel'
        })
      );
    });
  });

  describe('sendLoanUpdate', () => {
    test('sends loan update notification', () => {
      pushNotificationService.sendLoanUpdate('LOAN-123', 'approved', 'Your loan has been approved');

      expect(PushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Loan Update',
          message: 'Your loan has been approved',
          channelId: 'loan-channel'
        })
      );
    });
  });

  describe('cancelNotification', () => {
    test('cancels specific notification', () => {
      pushNotificationService.cancelNotification(123);

      expect(PushNotification.cancelLocalNotification).toHaveBeenCalledWith(123);
    });
  });

  describe('cancelAllNotifications', () => {
    test('cancels all notifications', () => {
      pushNotificationService.cancelAllNotifications();

      expect(PushNotification.cancelAllLocalNotifications).toHaveBeenCalled();
    });
  });

  describe('setBadgeNumber', () => {
    test('sets badge number correctly', () => {
      pushNotificationService.setBadgeNumber(5);

      expect(PushNotification.setApplicationIconBadgeNumber).toHaveBeenCalledWith(5);
    });
  });

  describe('clearBadge', () => {
    test('clears badge number', () => {
      pushNotificationService.clearBadge();

      expect(PushNotification.setApplicationIconBadgeNumber).toHaveBeenCalledWith(0);
    });
  });

  describe('getChannelId', () => {
    test('returns correct channel ID for transaction', () => {
      const channelId = pushNotificationService.getChannelId('transaction');
      expect(channelId).toBe('transaction-channel');
    });

    test('returns correct channel ID for security', () => {
      const channelId = pushNotificationService.getChannelId('security');
      expect(channelId).toBe('security-channel');
    });

    test('returns correct channel ID for loan', () => {
      const channelId = pushNotificationService.getChannelId('loan');
      expect(channelId).toBe('loan-channel');
    });

    test('returns default channel ID for unknown type', () => {
      const channelId = pushNotificationService.getChannelId('unknown');
      expect(channelId).toBe('default-channel');
    });
  });

  describe('unregisterDevice', () => {
    test('removes FCM token from storage', async () => {
      AsyncStorage.getItem = jest.fn().mockResolvedValue('test-token');
      AsyncStorage.removeItem = jest.fn().mockResolvedValue(undefined);

      await pushNotificationService.unregisterDevice();

      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('fcm_token');
    });
  });
});

describe('usePushNotifications Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('initializes with correct default values', async () => {
    messaging().requestPermission = jest.fn().mockResolvedValue(1);
    messaging().getToken = jest.fn().mockResolvedValue('test-token');
    AsyncStorage.setItem = jest.fn().mockResolvedValue(undefined);

    const { result } = renderHook(() => usePushNotifications());

    await waitFor(() => {
      expect(result.current.fcmToken).toBe('test-token');
      expect(result.current.permissionGranted).toBe(true);
    });
  });

  test('sendTestNotification works correctly', () => {
    const { result } = renderHook(() => usePushNotifications());

    act(() => {
      result.current.sendTestNotification();
    });

    expect(PushNotification.localNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Test Notification',
        message: expect.stringContaining('test notification')
      })
    );
  });

  test('showNotification works correctly', () => {
    const { result } = renderHook(() => usePushNotifications());

    act(() => {
      result.current.showNotification('Title', 'Message', { type: 'test' });
    });

    expect(PushNotification.localNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Title',
        message: 'Message'
      })
    );
  });

  test('scheduleNotification works correctly', () => {
    const { result } = renderHook(() => usePushNotifications());
    const futureDate = new Date(Date.now() + 3600000);

    act(() => {
      result.current.scheduleNotification('Title', 'Message', futureDate, {});
    });

    expect(PushNotification.localNotificationSchedule).toHaveBeenCalled();
  });

  test('cancelAllNotifications works correctly', () => {
    const { result } = renderHook(() => usePushNotifications());

    act(() => {
      result.current.cancelAllNotifications();
    });

    expect(PushNotification.cancelAllLocalNotifications).toHaveBeenCalled();
  });

  test('setBadge works correctly', () => {
    const { result } = renderHook(() => usePushNotifications());

    act(() => {
      result.current.setBadge(10);
    });

    expect(PushNotification.setApplicationIconBadgeNumber).toHaveBeenCalledWith(10);
  });

  test('clearBadge works correctly', () => {
    const { result } = renderHook(() => usePushNotifications());

    act(() => {
      result.current.clearBadge();
    });

    expect(PushNotification.setApplicationIconBadgeNumber).toHaveBeenCalledWith(0);
  });
});
