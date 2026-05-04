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

export enum Role {
  USER = 'USER',
  SUPERADMIN = 'SUPERADMIN',
  ADMIN = 'ADMIN'
}

export type MessageTypeType = keyof typeof MessageType;
export type MessageStatusType = keyof typeof MessageStatus;
export type RoleType = keyof typeof Role;
