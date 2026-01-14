import { ObjectId } from 'mongodb';
import { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChatUpdatePayload,
  Message,
  PopulatedDatabaseChat,
  SafeDatabaseUser,
  NotificationUpdatePayload,
} from '../types/types';
import useUserContext from './useUserContext';
import { createChat, getChatById, getChatsByUser, sendMessage } from '../services/chatService';

const useDirectMessage = () => {
  const { user, socket } = useUserContext();
  const location = useLocation();
  const [showCreatePanel, setShowCreatePanel] = useState<boolean>(false);
  const [chatToCreate, setChatToCreate] = useState<string[]>([]);
  const [selectedChat, setSelectedChat] = useState<PopulatedDatabaseChat | null>(null);
  const [chats, setChats] = useState<PopulatedDatabaseChat[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<NotificationUpdatePayload | null>(null);

  const handleJoinChat = useCallback(
    (chatID: ObjectId) => {
      socket.emit('joinChat', String(chatID));
    },
    [socket],
  );

  const handleSendMessage = async () => {
    if (newMessage.trim() && selectedChat?._id) {
      const message: Omit<Message, 'type'> = {
        msg: newMessage,
        msgFrom: user.username,
        msgDateTime: new Date(),
      };

      const chat = await sendMessage(message, selectedChat._id);
      setSelectedChat(chat);
      setError(null);
      setNewMessage('');
    } else {
      setError('Message cannot be empty');
    }
  };

  const handleChatSelect = async (chatID: ObjectId | undefined) => {
    if (!chatID) {
      setError('Invalid chat ID');
      return;
    }

    const chat = await getChatById(chatID);
    setSelectedChat(chat);
    handleJoinChat(chatID);
  };

  const handleUserSelect = (selectedUser: SafeDatabaseUser) => {
    setChatToCreate(prev => {
      if (!prev.includes(selectedUser.username)) {
        return [...prev, selectedUser.username];
      }
      return prev;
    });
  };

  const handleRemoveUser = (usernameToRemove: string) => {
    setChatToCreate(prev => prev.filter(u => u !== usernameToRemove));
  };

  const handleCreateChat = async () => {
    if (!chatToCreate) {
      setError('Please select a user to chat with');
      return;
    }

    const chat = await createChat([user.username, ...chatToCreate]);
    setSelectedChat(chat);
    handleJoinChat(chat._id);
    setShowCreatePanel(false);
  };

  useEffect(() => {
    const fetchChats = async () => {
      const userChats = await getChatsByUser(user.username);
      setChats(userChats);

      // If chatId is provided in navigation state, select that chat
      const chatId = location.state?.chatId;
      if (chatId) {
        try {
          const chat = await getChatById(chatId);
          setSelectedChat(chat);
          handleJoinChat(chatId);
        } catch (err) {
          setError('Failed to load the selected chat');
        }
      }
    };

    const handleChatUpdate = (chatUpdate: ChatUpdatePayload) => {
      const { chat, type } = chatUpdate;

      switch (type) {
        case 'created': {
          if (chat.participants.includes(user.username)) {
            setChats(prevChats => [chat, ...prevChats]);
          }
          return;
        }
        case 'newMessage': {
          setSelectedChat(chat);
          return;
        }
        case 'newParticipant': {
          if (chat.participants.includes(user.username)) {
            setChats(prevChats => {
              if (prevChats.some(c => chat._id === c._id)) {
                return prevChats.map(c => (c._id === chat._id ? chat : c));
              }
              return [chat, ...prevChats];
            });
          }
          return;
        }
        default: {
          setError('Invalid chat update type');
        }
      }
    };

    const handleNotificationUpdate = (notif: NotificationUpdatePayload) => {
      // Clear any existing notification immediately
      setNotification(null);
      // Set the new notification after a brief delay to ensure clean state
      setTimeout(() => {
        setNotification(notif);
      }, 100);

      // Clear the notification after 5 seconds
      setTimeout(() => {
        setNotification(null);
      }, 5000);
    };

    if (user.username) {
      socket.emit('joinUserRoom', user.username);
    }

    fetchChats();
    socket.on('chatUpdate', handleChatUpdate);
    socket.on('notificationUpdate', handleNotificationUpdate);

    return () => {
      socket.off('chatUpdate', handleChatUpdate);
      socket.off('notificationUpdate', handleNotificationUpdate);
      socket.emit('leaveChat', String(selectedChat?._id));
      socket.emit('leaveUserRoom', user.username);
    };
  }, [user.username, socket, selectedChat?._id, location.state, handleJoinChat]);

  return {
    selectedChat,
    chatToCreate,
    chats,
    newMessage,
    setNewMessage,
    showCreatePanel,
    setShowCreatePanel,
    handleSendMessage,
    handleChatSelect,
    handleUserSelect,
    handleCreateChat,
    handleRemoveUser,
    notification,
    error,
  };
};

export default useDirectMessage;
