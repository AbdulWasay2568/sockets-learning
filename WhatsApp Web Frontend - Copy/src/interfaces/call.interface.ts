export enum CallStatus {
    Ringing = 'Ringing',
    Accepted = 'Accepted',
    Rejected = 'Rejected',
    Missed = 'Missed',
    Ended = 'Ended',
}

export interface CreateCallDto {
    chatId: number;
    callerId: number;
    calleeId: number;
    status?: CallStatus;
}

export interface UpdateCallDto {
    status?: CallStatus;
    startedAt?: string;
    endedAt?: string;
    duration?: string;
}

export interface CallResponse {
    id: number;
    chatId: number;
    callerId: number;
    calleeId: number;
    status: CallStatus;
    startedAt?: string | null;
    endedAt?: string | null;
    duration?: string | null;
}
