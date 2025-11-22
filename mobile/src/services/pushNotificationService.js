import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PushNotification, { Importance } from 'react-native-push-notification';
import { Platform } from 'react-native';

class PushNotificationService {
  constructor() {
    this.configure();
    this.createDefaultChannels();
  }

  // Configure push notifications
  configure() {
    PushNotification.configure({
      // Called when Token is generated (iOS and Android)
      onRegister: function (token) {
        console.log('FCM Token:', token);
        AsyncStorage.setItem('fcm_token', token.token);
      },

      // Called when a remote or local notification is opened or received
      onNotification: function (notification) {
        console.log('Notification received:', notification);

        // Process notification
        if (notification.userInteraction) {
          // User tapped on notification
          this.handleNotificationTap(notification);
        }

        // Required on iOS only
        notification.finish(PushNotificationIOS.FetchResult.NoData);
      },

      // Permissions
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      // Should the initial notification be popped automatically
      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });
  }

  // Create notification channels (Android)
  createDefaultChannels() {
    PushNotification.createChannel(
      {
        channelId: 'default-channel',
        channelName: 'Default Channel',
        channelDescription: 'Default notification channel',
        playSound: true,
        soundName: 'default',
        importance: Importance.HIGH,
        vibrate: true,
      },
      (created) => console.log(`Default channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'transaction-channel',
        channelName: 'Transactions',
        channelDescription: 'Transaction notifications',
        playSound: true,
        soundName: 'default',
        importance: Importance.HIGH,
        vibrate: true,
      },
      (created) => console.log(`Transaction channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'security-channel',
        channelName: 'Security Alerts',
        channelDescription: 'Security and fraud alerts',
        playSound: true,
        soundName: 'default',
        importance: Importance.HIGH,
        vibrate: true,
      },
      (created) => console.log(`Security channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'loan-channel',
        channelName: 'Loan Updates',
        channelDescription: 'Loan application and payment notifications',
        playSound: true,
        soundName: 'default',
        importance: Importance.DEFAULT,
        vibrate: true,
      },
      (created) => console.log(`Loan channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'system-channel',
        channelName: 'System Notifications',
        channelDescription: 'System updates and maintenance alerts',
        playSound: false,
        importance: Importance.LOW,
        vibrate: false,
      },
      (created) => console.log(`System channel created: ${created}`)
    );
  }

  // Request notification permissions
  async requestPermissions() {
    try {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('Notification permission granted');
        await this.getFCMToken();
        return true;
      } else {
        console.log('Notification permission denied');
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  // Get FCM token
  async getFCMToken() {
    try {
      const fcmToken = await messaging().getToken();
      if (fcmToken) {
        console.log('FCM Token:', fcmToken);
        await AsyncStorage.setItem('fcm_token', fcmToken);
        
        // Send token to backend for registration
        await this.registerTokenWithBackend(fcmToken);
        
        return fcmToken;
      }
      return null;
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  // Register token with backend
  async registerTokenWithBackend(token) {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      const deviceId = await AsyncStorage.getItem('device_id');

      // Make API call to register token
      // This is a placeholder - implement actual API call
      console.log('Registering FCM token with backend:', {
        userId,
        deviceId,
        token,
        platform: Platform.OS
      });

      // await api.post('/notifications/register-device', {
      //   userId,
      //   deviceId,
      //   fcmToken: token,
      //   platform: Platform.OS
      // });
    } catch (error) {
      console.error('Error registering token with backend:', error);
    }
  }

  // Listen for token refresh
  onTokenRefresh(callback) {
    return messaging().onTokenRefresh((token) => {
      console.log('FCM token refreshed:', token);
      AsyncStorage.setItem('fcm_token', token);
      this.registerTokenWithBackend(token);
      if (callback) callback(token);
    });
  }

  // Listen for foreground messages
  onForegroundMessage(callback) {
    return messaging().onMessage(async (remoteMessage) => {
      console.log('Foreground message received:', remoteMessage);

      // Show local notification
      this.showLocalNotification({
        title: remoteMessage.notification?.title,
        message: remoteMessage.notification?.body,
        data: remoteMessage.data,
        channelId: this.getChannelId(remoteMessage.data?.type)
      });

      if (callback) callback(remoteMessage);
    });
  }

  // Listen for background messages
  onBackgroundMessage(callback) {
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('Background message received:', remoteMessage);
      if (callback) callback(remoteMessage);
    });
  }

  // Handle notification opened from quit/background state
  onNotificationOpenedApp(callback) {
    messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('Notification opened app from background:', remoteMessage);
      if (callback) callback(remoteMessage);
    });
  }

  // Check if notification opened app from quit state
  async getInitialNotification(callback) {
    const remoteMessage = await messaging().getInitialNotification();
    if (remoteMessage) {
      console.log('Notification opened app from quit state:', remoteMessage);
      if (callback) callback(remoteMessage);
    }
  }

  // Show local notification
  showLocalNotification({ title, message, data = {}, channelId = 'default-channel' }) {
    PushNotification.localNotification({
      channelId,
      title: title || 'PBST Banking',
      message: message || 'You have a new notification',
      playSound: true,
      soundName: 'default',
      importance: Importance.HIGH,
      vibrate: true,
      vibration: 300,
      userInfo: data,
      largeIcon: 'ic_launcher',
      smallIcon: 'ic_notification',
    });
  }

  // Schedule local notification
  scheduleLocalNotification({ title, message, date, channelId = 'default-channel', data = {} }) {
    PushNotification.localNotificationSchedule({
      channelId,
      title: title || 'PBST Banking',
      message: message || 'You have a scheduled notification',
      date: new Date(date),
      allowWhileIdle: true,
      playSound: true,
      soundName: 'default',
      userInfo: data,
    });
  }

  // Cancel specific notification
  cancelNotification(id) {
    PushNotification.cancelLocalNotification(id);
  }

  // Cancel all notifications
  cancelAllNotifications() {
    PushNotification.cancelAllLocalNotifications();
  }

  // Get all scheduled notifications
  getScheduledNotifications(callback) {
    PushNotification.getScheduledLocalNotifications(callback);
  }

  // Set badge number (iOS)
  setBadgeNumber(number) {
    PushNotification.setApplicationIconBadgeNumber(number);
  }

  // Get badge number (iOS)
  getBadgeNumber(callback) {
    PushNotification.getApplicationIconBadgeNumber(callback);
  }

  // Clear badge (iOS)
  clearBadge() {
    PushNotification.setApplicationIconBadgeNumber(0);
  }

  // Handle notification tap
  handleNotificationTap(notification) {
    const { data } = notification;

    // Navigate based on notification type
    switch (data?.type) {
      case 'transaction':
        // Navigate to transaction details
        console.log('Navigate to transaction:', data.transactionId);
        break;
      case 'loan':
        // Navigate to loan details
        console.log('Navigate to loan:', data.loanId);
        break;
      case 'security':
        // Navigate to security alerts
        console.log('Navigate to security alerts');
        break;
      case 'kyc':
        // Navigate to KYC verification
        console.log('Navigate to KYC:', data.kycId);
        break;
      default:
        // Navigate to notifications screen
        console.log('Navigate to notifications');
    }
  }

  // Get appropriate channel ID based on notification type
  getChannelId(type) {
    switch (type) {
      case 'transaction':
        return 'transaction-channel';
      case 'security':
        return 'security-channel';
      case 'loan':
        return 'loan-channel';
      case 'system':
        return 'system-channel';
      default:
        return 'default-channel';
    }
  }

  // Send transaction notification
  sendTransactionNotification(amount, type, status) {
    this.showLocalNotification({
      title: 'Transaction Alert',
      message: `${type} of $${amount.toLocaleString()} - ${status}`,
      channelId: 'transaction-channel',
      data: { type: 'transaction', amount, transactionType: type, status }
    });
  }

  // Send security alert
  sendSecurityAlert(message) {
    this.showLocalNotification({
      title: 'Security Alert',
      message,
      channelId: 'security-channel',
      data: { type: 'security', priority: 'high' }
    });
  }

  // Send loan update
  sendLoanUpdate(loanId, status, message) {
    this.showLocalNotification({
      title: 'Loan Update',
      message,
      channelId: 'loan-channel',
      data: { type: 'loan', loanId, status }
    });
  }

  // Unregister device from backend
  async unregisterDevice() {
    try {
      const fcmToken = await AsyncStorage.getItem('fcm_token');
      const userId = await AsyncStorage.getItem('user_id');

      // Make API call to unregister device
      // await api.post('/notifications/unregister-device', {
      //   userId,
      //   fcmToken
      // });

      await AsyncStorage.removeItem('fcm_token');
      console.log('Device unregistered from push notifications');
    } catch (error) {
      console.error('Error unregistering device:', error);
    }
  }
}

// Create singleton instance
const pushNotificationService = new PushNotificationService();

// Hook for using push notifications in components
export const usePushNotifications = () => {
  const [fcmToken, setFcmToken] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    initializePushNotifications();
    return () => {
      // Cleanup listeners
    };
  }, []);

  const initializePushNotifications = async () => {
    // Request permissions
    const granted = await pushNotificationService.requestPermissions();
    setPermissionGranted(granted);

    if (granted) {
      // Get FCM token
      const token = await pushNotificationService.getFCMToken();
      setFcmToken(token);

      // Listen for foreground messages
      pushNotificationService.onForegroundMessage((message) => {
        console.log('Foreground message:', message);
      });

      // Listen for notification opened
      pushNotificationService.onNotificationOpenedApp((message) => {
        console.log('Notification opened:', message);
      });

      // Check initial notification
      await pushNotificationService.getInitialNotification((message) => {
        console.log('Initial notification:', message);
      });
    }
  };

  const sendTestNotification = () => {
    pushNotificationService.showLocalNotification({
      title: 'Test Notification',
      message: 'This is a test notification from PBST Banking',
      data: { type: 'test' }
    });
  };

  return {
    fcmToken,
    permissionGranted,
    sendTestNotification,
    showNotification: (title, message, data) =>
      pushNotificationService.showLocalNotification({ title, message, data }),
    scheduleNotification: (title, message, date, data) =>
      pushNotificationService.scheduleLocalNotification({ title, message, date, data }),
    cancelAllNotifications: () => pushNotificationService.cancelAllNotifications(),
    setBadge: (number) => pushNotificationService.setBadgeNumber(number),
    clearBadge: () => pushNotificationService.clearBadge()
  };
};

export default pushNotificationService;
