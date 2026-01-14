import { ChangeEvent, useState } from 'react';
import { createNotification } from '../services/notificationService';

/**
 * Custom hook which handles sending notificaiton about events to currently RSVPed users.
 *
 * @params eventId - ID of an event which this notification will correspond to. Needed for user navigation when clicked on the notification.
 * @params eventName - The name of the event. This will be included in the notification text.
 * @params listUsers - List of username of currently RSVPed users. Notifications will be sent to these users.
 */
const useEventNotificationSender = (eventId: string, eventName: string, listUsers: string[]) => {
  // Notification text currently typed in by host user.
  const [notificationText, setNotificationText] = useState<string>('');
  // Status message of wether notification was sent.
  const [notificationSentStatus, setNotificationSentStatus] = useState<string>('');

  // Error message which will be displayed if some unexpected error occurs in the backend side.
  const [err, setErr] = useState<string>('');

  /**
   * Handles change in notification text which is typed in the text area.
   */
  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setNotificationText(e.target.value);
    setNotificationSentStatus('');
    setErr('');
  };

  /**
   * Send notification to all users in listUsers. Sent notification will navigate to
   * the event homepage of event of given ID, when clicked on it.
   */
  const sendNotifications = async () => {
    if (notificationText === '') {
      setErr('Cannot send empty notification');
      return;
    }

    try {
      await Promise.all(
        listUsers.map(u => {
          const result = createNotification(
            u,
            `Event Notification for ${eventName}: ${notificationText}`,
            'event',
            `/events/global/${eventId}`,
          );
          return result;
        }),
      );
      setErr('');
      setNotificationText('');
      setNotificationSentStatus('Notifications sent!');
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  return {
    notificationText,
    handleTextChange,
    sendNotifications,
    notificationSentStatus,
    err,
  };
};

export default useEventNotificationSender;
