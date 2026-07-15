import Constants from 'expo-constants';
import { Platform } from 'react-native';

let notificationHandlerConfigured = false;

export function isExpoGo(): boolean {
  try {
    return (
      Constants.executionEnvironment === 'storeClient' ||
      (Constants.appOwnership as string) === 'expo' ||
      Platform.OS === 'web'
    );
  } catch {
    return true;
  }
}

async function getNotificationsModule() {
  if (isExpoGo()) {
    return null;
  }

  const Notifications = await import('expo-notifications');

  if (!notificationHandlerConfigured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
    notificationHandlerConfigured = true;
  }

  return Notifications;
}

export async function registerForPushNotifications() {
  const Notifications = await getNotificationsModule();

  if (!Notifications) {
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ||
    Constants.easConfig?.projectId ||
    undefined;

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  return token;
}

export async function scheduleBookingNotification(bookingDetails: {
  serviceName: string;
  date: string;
  time: string;
}) {
  const Notifications = await getNotificationsModule();

  if (!Notifications) {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Booking Confirmed',
      body: `Your ${bookingDetails.serviceName} session on ${bookingDetails.date} at ${bookingDetails.time} has been confirmed.`,
      data: { type: 'booking_confirmed' },
    },
    trigger: null,
  });
}
