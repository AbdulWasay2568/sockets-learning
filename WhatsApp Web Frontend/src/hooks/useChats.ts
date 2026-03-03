import { useState, useEffect } from 'react';
import { getUserChats } from '../services/apis/chat.service';
import { ChatResponse } from '../interfaces/chat.interface';
import { useSocket } from '../context/socket.context';
import { useAuth } from '../context/Auth';

export const useChats = () => {
    const { userId } = useAuth();
    const { socket } = useSocket();
    const [chats, setChats] = useState<ChatResponse[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!userId) return;
        const fetchChats = async () => {
            setLoading(true);
            try {
                const response = await getUserChats(userId);
                setChats(response);
            } catch (error) {
                console.error('Error fetching chats:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchChats();
    }, [userId]);

    useEffect(() => {
        if (!socket || !userId) return;

        const handleNewChat = (chat: ChatResponse) => {
            if (chat.userAId === userId || chat.userBId === userId) {
                setChats((prev) => [chat, ...prev]);
            }
        };

        const handleChatUpdate = (updatedChat: ChatResponse) => {
            setChats((prev) =>
                prev.map((chat) => (chat.id === updatedChat.id ? updatedChat : chat))
            );
        };

        const handleChatDelete = (deletedChatId: number) => {
            setChats((prev) => prev.filter((chat) => chat.id !== deletedChatId));
        };

        socket.on('chat_created', handleNewChat);
        socket.on('chat_updated', handleChatUpdate);
        socket.on('chat_deleted', handleChatDelete);

        return () => {
            socket.off('chat_created', handleNewChat);
            socket.off('chat_updated', handleChatUpdate);
            socket.off('chat_deleted', handleChatDelete);
        };
    }, [socket, userId]);

    return { chats, setChats, loading };
};
