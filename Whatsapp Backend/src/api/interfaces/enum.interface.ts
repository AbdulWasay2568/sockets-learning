export enum MessageStatus {
  Sent = 'Sent',
  Delivered = 'Delivered',
  Read = 'Read'
}

export enum CallStatus {
  Ringing = 'Ringing',
  Accepted = 'Accepted',
  Rejected = 'Rejected',
  Missed = 'Missed',
  Ended = 'Ended'
}

export enum MessageType {
  Text = 'Text',
  Image = 'Image',
  Video = 'Video',
  Audio = 'Audio',
  Document = 'Document'
}

export type MessageTypeType = keyof typeof MessageType;
export type MessageStatusType = keyof typeof MessageStatus;
