import { CallStatus } from '../../shared/interfaces/enum.interface';

export interface CreateCallDto {
  chatId: number;
  callerId: number;
  calleeId: number;
  status: CallStatus;
}

export interface UpdateCallDto {
  status?: CallStatus;
  startedAt?: Date;
  endedAt?: Date;
  duration?: string;
}

export interface CallResponse {
  id: number;
  chatId: number;
  callerId: number;
  calleeId: number;
  status: CallStatus;
  startedAt?: Date | null;
  endedAt?: Date | null;
  duration?: string | null;
}
