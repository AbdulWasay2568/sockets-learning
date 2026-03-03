import { useCallback } from "react";
import { useSocket } from "../context/socket.context";
import { CreateMessageDto, UpdateMessageDto, MessageType } from "../interfaces/message.interface";
import { useAuth } from "../context/Auth";

export const useMessageActions = (chatId: number | null) => {
    const { userId } = useAuth();
    const { socket } = useSocket();

    const handleMessageSend = useCallback((data: CreateMessageDto) => {
        if (!chatId || !socket || !userId) return;
        
        const messageData: CreateMessageDto = {
            chatId,
            senderId: userId,
            content: data.content || "",
            messageType: data.messageType || MessageType.Text,
            parentMessageId: data.parentMessageId,
            fileUrl: data.fileUrl || ""
        };
        
        socket.emit('send_message', messageData);
    }, [chatId, socket, userId]);

    const handleMessageDelete = useCallback((messageId: number) => {
        if (!socket || !chatId) return;
        socket.emit('delete_message', { messageId, chatId });
    }, [socket, chatId]);

    const handleMessageUpdate = useCallback((messageId: number, data: UpdateMessageDto) => {
        if (!socket || !chatId || !data) return;
        socket.emit('update_message', { messageId, chatId, ...data });
    }, [socket, chatId]);

    const handleMessageReaction = useCallback((messageId: number, emoji: string) => {
        if (!socket || !userId || !chatId) return;
        socket.emit('add_reaction', { 
            messageId, 
            emoji, 
            userId: userId,
            chatId 
        });
    }, [socket, userId, chatId]);

    return {
        handleMessageSend,
        handleMessageDelete,
        handleMessageUpdate,
        handleMessageReaction
    };
};
