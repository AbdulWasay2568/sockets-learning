export interface CreateReactionDto {
    messageId: number;
    userId: number;
    emoji: string;
}

export interface ReactionResponse {
    id: number;
    emoji: string;
    messageId: number;
    userId: number;
    createdAt: string;
}

export interface ReactionsGroupedResponse {
    [emoji: string]: {
        count: number;
        userIds: number[];
    };
}
