import { MessageType, MessageStatus } from '../../shared/interfaces/enum.interface';

export interface CreateMessageDto {
  chatId: number;
  senderId: number;
  content?: string;
  fileUrl?: string;
  messageType: MessageType;
  parentMessageId?: number;
}

export interface UpdateMessageDto {
  content?: string;
  status?: MessageStatus;
}

export interface MessageResponse {
  id: number;
  chatId: number;
  senderId: number;
  parentMessageId?: number | null;
  messageType: MessageType;
  content?: string | null;
  status: MessageStatus;
  fileUrl?: string | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageWithRepliesResponse extends MessageResponse {
  replies?: MessageResponse[];
  reactions?: ReactionResponse[];
}

export interface ReactionResponse {
  id: number;
  emoji: string;
  messageId: number;
  userId: number;
  createdAt: Date;
}

export interface PaginatedMessageResponse {
  messages: MessageResponse[];
  nextCursor?: number | null;
}
