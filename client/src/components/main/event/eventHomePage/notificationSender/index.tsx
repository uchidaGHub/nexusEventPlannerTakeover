import './index.css';
import useEventNotificationSender from '../../../../../hooks/useEventNotificationSender';

/**
 * Interface representing the props for the notification sender component.
 *
 * eventId - The ID of an event which this notification will correspond to.
 * eventName - The name of the event.
 * listUsers - List of users to send notifications to.
 */
interface NotificationSenderProps {
  eventId: string;
  eventName: string;
  listUsers: string[];
}

/**
 * Represents components where host user can send notifications to
 * currently RSVPed users.
 */
const NotificationSender = (props: NotificationSenderProps) => {
  const { notificationText, handleTextChange, sendNotifications, notificationSentStatus, err } =
    useEventNotificationSender(props.eventId, props.eventName, props.listUsers);

  return (
    <div className='notificationSender'>
      <h2>Send notification to RSVPed users</h2>
      <textarea
        id='notification-text'
        className='event-notification-input'
        rows={8}
        cols={60}
        value={notificationText}
        onChange={e => handleTextChange(e)}
        placeholder='Enter notification text'
      />
      <button className='send-notification-button' onClick={sendNotifications}>
        Send Notifications
      </button>
      {notificationSentStatus !== '' && (
        <h2 className='event-status-message'>{notificationSentStatus}</h2>
      )}
      {err !== '' && <h2 className='error-message'>{err}</h2>}
    </div>
  );
};

export default NotificationSender;
