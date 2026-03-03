import { useState, useEffect } from 'react';
import { getChatMessages } from '../services/apis/message.service';
import { MessageResponse } from '../interfaces/message.interface'
import { useSocket } from '../context/socket.context';

export const useChatMessages = (chatId: number | null) => {
    const { socket } = useSocket();
    const [messages, setMessages] = useState<MessageResponse[]>([])

    useEffect(() => {
        if (!chatId) return;
        const fetchMessages = async () => {
            try {
                const response = await getChatMessages(chatId);
                setMessages(response);
            } catch (error) {
                console.error('Error fetching messages:', error);
            }
        }
        fetchMessages();
    }, [chatId])

    useEffect(() => {
        if (!socket || !chatId) return;

        socket.emit('join_chat', chatId);

        const handleNewMessage = (message: MessageResponse) => {
            if (message.chatId === chatId) {
                setMessages((prev) => {
                    // Prevent duplicate messages if any
                    if (prev.find(m => m.id === message.id)) return prev;
                    return [...prev, message];
                });
            }
        }

        const handleMessageUpdate = (updated: MessageResponse) => {
            setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        }

        const handleMessageDelete = (deletedMessageId: number) => {
            setMessages((prev) => prev.filter((m) => (m.id !== deletedMessageId)));
        }

        socket.on('new_message', handleNewMessage);
        socket.on('message_updated', handleMessageUpdate);
        socket.on('message_deleted', handleMessageDelete);

        return () => {
            socket.off('new_message', handleNewMessage);
            socket.off('message_updated', handleMessageUpdate);
            socket.off('message_deleted', handleMessageDelete);
        }
    }, [socket, chatId])

    return { messages, setMessages };
}

