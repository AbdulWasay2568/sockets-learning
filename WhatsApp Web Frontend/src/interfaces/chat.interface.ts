export interface CreateChatDto {
    userAId: number;
    userBId: number;
}

export interface UpdateChatDto {
    lastMessageId?: number | null;
}

export interface ChatResponse {
    id: number;
    userAId: number;
    userBId: number;
    lastMessageId?: number | null;
    createdAt: string;
    updatedAt: string;
}

export interface ChatWithMessagesResponse extends ChatResponse {
    messages?: MessageResponse[];
}

export interface MessageResponse {
    id: number;
    chatId: number;
    senderId: number;
    content?: string | null;
    fileUrl?: string | null;
    messageType: string;
    status: string;
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
}
