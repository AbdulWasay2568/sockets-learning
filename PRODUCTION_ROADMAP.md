# 🚀 WhatsApp Clone – Production Roadmap

> Priority-wise breakdown of everything needed to make this a **full production-level** WhatsApp Web clone.
> Each section lists **what to build**, **which files/folders to create**, and **code snippets** to get started.

---

## Current State Summary

| Layer | Status |
|-------|--------|
| **Backend** | ✅ Solid — controllers, services, routes, Prisma, Socket.io, Zod validation, JWT auth |
| **Frontend Services** | ✅ Done — chat, message, reaction, call, user, auth services |
| **Frontend UI** | ⚠️ Incomplete — UI shell exists but most logic is missing or broken |
| **Contexts** | ❌ `socketContext.tsx` and `callContext.tsx` are imported in `main.tsx` but don't exist |
| **State Management** | ❌ No persistence, no proper data flow |
| **Route Protection** | ❌ Anyone can access `/chat` without login |

---

## 🚀 Senior-Level Refinements (Antigravity's Picks)

To make this a true enterprise-grade product, we must look beyond just "making it work." Here are the architectural refinements to implement throughout this roadmap:

1.  **Data Persistence (Offline First)**: Use **TanStack Query (React Query)** + **IndexedDB**. WhatsApp shouldn't flicker on every refresh; it should feel instant.
2.  **Message Resilience**: Implement client-side `nonce/tempId` for every message. This prevents duplicates if the socket disconnects and re-sends.
3.  **Security (XSS)**: Always sanitize message content with `dompurify` before rendering. Never trust user-generated HTML.
4.  **Infinite Scroll & Virtualization**: Use `react-window` or `virtuoso` to handle chats with thousands of messages without lag.
5.  **Environment Stability**: No hardcoded URLs in components/contexts. Use a central `src/config/env.ts` for all backend/socket endpoints.

## Priority 1: 🔴 Fix Critical Broken Code

> Without these, the app won't even compile or run.

### 1.1 Create `socketContext.tsx`

**File:** `src/context/socketContext.tsx`

```tsx
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './Auth';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: number[];
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketContextProvider = ({ children }: { children: ReactNode }) => {
  const { token, userId } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<number[]>([]);

  useEffect(() => {
    if (!token) {
      socket?.disconnect();
      setSocket(null);
      setIsConnected(false);
      return;
    }

    const newSocket = io('http://localhost:3000', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('✅ Socket connected:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('online_users', (users: number[]) => {
      setOnlineUsers(users);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketContextProvider');
  return context;
};
```

---

### 1.2 Create `callContext.tsx`

**File:** `src/context/callContext.tsx`

```tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSocket } from './socketContext';

type CallStatus = 'idle' | 'calling' | 'incoming' | 'connected' | 'rejected';
type CallType = 'audio' | 'video';

interface IncomingCall {
  from: number;
  type: CallType;
}

interface RemoteUser {
  id: number;
  name: string;
}

interface CallContextType {
  status: CallStatus;
  callType: CallType | null;
  remoteUser: RemoteUser | null;
  incomingCall: IncomingCall | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  startCall: (userId: number, type: CallType) => void;
  acceptCall: () => void;
  rejectCall: () => void;
  endCall: () => void;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export const CallProvider = ({ children }: { children: ReactNode }) => {
  const { socket } = useSocket();
  const [status, setStatus] = useState<CallStatus>('idle');
  const [callType, setCallType] = useState<CallType | null>(null);
  const [remoteUser, setRemoteUser] = useState<RemoteUser | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('incoming_call', (data: { from: number; type: CallType; fromName: string }) => {
      setIncomingCall({ from: data.from, type: data.type });
      setRemoteUser({ id: data.from, name: data.fromName });
      setCallType(data.type);
      setStatus('incoming');
    });

    socket.on('call_accepted', () => setStatus('connected'));
    socket.on('call_rejected', () => {
      setStatus('rejected');
      setTimeout(() => resetCall(), 2000);
    });
    socket.on('call_ended', () => resetCall());

    return () => {
      socket.off('incoming_call');
      socket.off('call_accepted');
      socket.off('call_rejected');
      socket.off('call_ended');
    };
  }, [socket]);

  const startCall = async (userId: number, type: CallType) => {
    setCallType(type);
    setRemoteUser({ id: userId, name: `User ${userId}` });
    setStatus('calling');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === 'video',
      });
      setLocalStream(stream);
      socket?.emit('start_call', { to: userId, type });
    } catch (err) {
      console.error('Failed to get media:', err);
      resetCall();
    }
  };

  const acceptCall = async () => {
    if (!incomingCall) return;
    setStatus('connected');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: incomingCall.type === 'video',
      });
      setLocalStream(stream);
      socket?.emit('accept_call', { to: incomingCall.from });
    } catch (err) {
      console.error('Failed to get media:', err);
    }
  };

  const rejectCall = () => {
    socket?.emit('reject_call', { to: incomingCall?.from });
    resetCall();
  };

  const endCall = () => {
    socket?.emit('end_call', { to: remoteUser?.id });
    resetCall();
  };

  const resetCall = () => {
    localStream?.getTracks().forEach((t) => t.stop());
    setStatus('idle');
    setCallType(null);
    setRemoteUser(null);
    setIncomingCall(null);
    setLocalStream(null);
    setRemoteStream(null);
  };

  return (
    <CallContext.Provider
      value={{
        status, callType, remoteUser, incomingCall,
        localStream, remoteStream,
        startCall, acceptCall, rejectCall, endCall,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};

export const useCall = () => {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used within CallProvider');
  return ctx;
};
```

---

### 1.3 Fix Auth Context — Add `localStorage` Persistence

**File:** `src/context/Auth.tsx` — Replace entirely

```tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AuthContextType {
  userId: string | null;
  token: string | null;
  setUser: (id: string, token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [userId, setUserId] = useState<string | null>(() => localStorage.getItem('userId'));
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));

  const setUser = (id: string, authToken: string) => {
    setUserId(id);
    setToken(authToken);
    localStorage.setItem('userId', id);
    localStorage.setItem('token', authToken);
  };

  const logout = () => {
    setUserId(null);
    setToken(null);
    localStorage.removeItem('userId');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ userId, token, setUser, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
```

---

### 1.4 Add Protected Route Component

**File:** `src/components/ProtectedRoute.tsx` *(NEW)*

```tsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/Auth';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export default ProtectedRoute;
```

**Update `App.tsx`:**
```tsx
import ProtectedRoute from './components/ProtectedRoute';

<Route path="/chat" element={
  <ProtectedRoute><ChatPage /></ProtectedRoute>
} />
<Route path="/" element={<Navigate to="/chat" />} />
```

---

## Priority 2: 🟠 Wire Up Core Chat Functionality

> The ChatScreen and ContactList have UI but no working logic.

### 2.1 Create `useChatMessages` Hook

**File:** `src/hooks/useChatMessages.ts` *(NEW)*

```tsx
import { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../context/socketContext';
import * as messageService from '../services/apis/message.service';
import { MessageResponse } from '../interfaces/message.interface';

export const useChatMessages = (chatId: number | null) => {
  const { socket } = useSocket();
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Fetch messages when chat changes
  useEffect(() => {
    if (!chatId) return;
    setLoading(true);
    messageService.getChatMessages(chatId, 0, 50)
      .then((msgs) => setMessages(msgs.reverse())) // oldest first
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [chatId]);

  // Listen for real-time messages
  useEffect(() => {
    if (!socket || !chatId) return;

    socket.emit('join_chat', chatId);

    socket.on('message_received', (msg: MessageResponse) => {
      if (msg.chatId === chatId) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    socket.on('message_sent', (msg: MessageResponse) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('user_typing', ({ chatId: typingChatId }) => {
      if (typingChatId === chatId) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }
    });

    socket.on('user_stopped_typing', ({ chatId: typingChatId }) => {
      if (typingChatId === chatId) setIsTyping(false);
    });

    return () => {
      socket.emit('leave_chat', chatId);
      socket.off('message_received');
      socket.off('message_sent');
      socket.off('user_typing');
      socket.off('user_stopped_typing');
    };
  }, [socket, chatId]);

  const sendMessage = useCallback(
    (content: string) => {
      if (!socket || !chatId || !content.trim()) return;
      socket.emit('send_message', {
        chatId,
        content: content.trim(),
        messageType: 'Text',
      });
    },
    [socket, chatId]
  );

  const emitTyping = useCallback(() => {
    if (socket && chatId) socket.emit('typing_start', chatId);
  }, [socket, chatId]);

  const emitStopTyping = useCallback(() => {
    if (socket && chatId) socket.emit('typing_stop', chatId);
  }, [socket, chatId]);

  return { messages, loading, isTyping, sendMessage, emitTyping, emitStopTyping };
};
```

---

### 2.2 Create `useChats` Hook

**File:** `src/hooks/useChats.ts` *(NEW)*

```tsx
import { useState, useEffect } from 'react';
import * as chatService from '../services/apis/chat.service';
import { ChatResponse } from '../interfaces/chat.interface';

export const useChats = (userId: number) => {
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    chatService.getUserChats(userId)
      .then(setChats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userId]);

  const createNewChat = async (otherUserId: number) => {
    const chat = await chatService.createChat({ userAId: userId, userBId: otherUserId });
    setChats((prev) => [chat, ...prev]);
    return chat;
  };

  return { chats, loading, createNewChat, setChats };
};
```

---

### 2.3 Complete `ChatScreen.tsx`

The current `ChatScreen.tsx` references `messages`, `isTyping`, `sendMessage`, `handleTyping`, `handleFileChange`, `formatTime`, `getStatusIcon`, `formatFileSize` — all undefined. You need to:

1. Import and use `useChatMessages` hook
2. Track selected `chatId` (need to look it up from `selectedUser`)
3. Wire `sendMessage`, `handleTyping`, `handleFileChange`

**Key additions to `ChatScreen.tsx`:**
```tsx
// Add these imports
import { useChatMessages } from '../hooks/useChatMessages';
import { useChats } from '../hooks/useChats';

// Inside the component, add:
const { chats } = useChats(userId);

// Find chatId from selected user
const chatId = chats.find(
  (c) => (c.userAId === userId && c.userBId === selectedUser) ||
         (c.userBId === userId && c.userAId === selectedUser)
)?.id ?? null;

const { messages, isTyping, sendMessage, emitTyping, emitStopTyping } = useChatMessages(chatId);

// Add helper functions
const formatTime = (timestamp: string) => {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'Sent': return '✓';
    case 'Delivered': return '✓✓';
    case 'Read': return '✓✓';
    default: return '';
  }
};

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

let typingTimeout: ReturnType<typeof setTimeout>;
const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
  setInput(e.target.value);
  emitTyping();
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(emitStopTyping, 2000);
};

const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const selected = e.target.files?.[0];
  if (!selected) return;
  setFile(selected);
  if (selected.type.startsWith('image/')) {
    setPreviewUrl(URL.createObjectURL(selected));
  }
};

const handleSendMessage = () => {
  if (!input.trim() && !file) return;
  sendMessage(input);
  setInput('');
  setFile(null);
  setPreviewUrl(null);
};
```

---

### 2.4 Complete `ContactList.tsx`

Similarly, this has undefined `filteredMessages`, `formatTime`, `getInitials`. Wire it up:

```tsx
// Add imports
import { useChats } from '../hooks/useChats';
import * as userService from '../services/apis/user.service';

// Inside the component:
const { chats, loading } = useChats(userId);
const [usersMap, setUsersMap] = useState<Record<number, string>>({});

// Fetch user names for chat contacts
useEffect(() => {
  const otherUserIds = chats.map((c) => c.userAId === userId ? c.userBId : c.userAId);
  const unique = [...new Set(otherUserIds)];
  Promise.all(unique.map((id) => userService.getUserById(id)))
    .then((users) => {
      const map: Record<number, string> = {};
      users.forEach((u) => { map[u.id] = u.username; });
      setUsersMap(map);
    });
}, [chats, userId]);

const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase();

const formatTime = (time: string) =>
  new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// Transform chats into the Message[] format used by the template
const recentMessages: Message[] = chats.map((chat) => {
  const otherUserId = chat.userAId === userId ? chat.userBId : chat.userAId;
  return {
    id: chat.id,
    userId: otherUserId,
    name: usersMap[otherUserId] || `User ${otherUserId}`,
    lastMessage: '', // TODO: fetch from lastMessageId
    time: chat.updatedAt,
    unreadCount: 0,
  };
});

const filteredMessages = recentMessages.filter((m) =>
  m.name.toLowerCase().includes(searchQuery.toLowerCase())
);
```

---

## Priority 3: 🟡 Essential WhatsApp Features

### 3.1 Emoji Picker Integration

**Install:** Already have `emoji-picker-react` in `package.json`.

**File:** Update `ChatScreen.tsx`

```tsx
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';

const [showEmojiPicker, setShowEmojiPicker] = useState(false);

const onEmojiClick = (emojiData: EmojiClickData) => {
  setInput((prev) => prev + emojiData.emoji);
  setShowEmojiPicker(false);
};

// In JSX, replace the Smile button:
<div className="relative">
  <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} ...>
    <Smile size={24} />
  </button>
  {showEmojiPicker && (
    <div className="absolute bottom-12 right-0 z-10">
      <EmojiPicker onEmojiClick={onEmojiClick} />
    </div>
  )}
</div>
```

---

### 3.2 Message Reactions (Frontend)

**File:** `src/components/MessageBubble.tsx` *(NEW)*

Extract each message into its own component with:
- Long-press / right-click to show emoji reaction picker
- Display reactions under the message bubble
- Call `reactionService.createReaction()` on select

```
src/components/
├── MessageBubble.tsx      # Single message with reactions
├── ReactionPicker.tsx     # Small emoji bar (👍❤️😂😮😢🙏)
```

---

### 3.3 Read Receipts via Socket

**File:** `src/hooks/useChatMessages.ts` — Add to the hook:

```tsx
// When messages appear on screen, mark them as read
useEffect(() => {
  if (!socket || !chatId || messages.length === 0) return;

  const unreadMessages = messages.filter(
    (m) => m.senderId !== userId && m.status !== 'Read'
  );

  unreadMessages.forEach((m) => {
    socket.emit('mark_read', m.id);
  });
}, [messages, socket, chatId]);
```

---

### 3.4 Online/Last Seen Status

**Backend** — Add to socket handler:

**File:** `src/socket/index.ts` — Track connected users:

```ts
const onlineUsers = new Map<number, string>(); // userId -> socketId

io.on('connection', (socket) => {
  onlineUsers.set(socket.data.userId, socket.id);
  io.emit('online_users', Array.from(onlineUsers.keys()));

  socket.on('disconnect', () => {
    onlineUsers.delete(socket.data.userId);
    io.emit('online_users', Array.from(onlineUsers.keys()));
  });
});
```

**Frontend** — Already handled in `socketContext.tsx` above with `online_users` event.

---

## Priority 4: 🔵 Profile & Settings

### 4.1 New Pages & Components

```
src/
├── pages/
│   ├── ProfilePage.tsx         # View/edit profile
│   └── SettingsPage.tsx        # App settings
├── components/
│   ├── ProfileDrawer.tsx       # Slide-out profile panel
│   ├── UserAvatar.tsx          # Reusable avatar component
│   ├── EditProfileForm.tsx     # Username, about, photo
│   └── SettingsMenu.tsx        # Theme, notifications, privacy
```

### 4.2 User Profile (Backend Enhancement)

**Prisma schema** — Add fields to User model:

```prisma
model User {
  // ... existing fields
  avatar    String?
  about     String?    @default("Hey there! I am using WhatsApp.")
  lastSeen  DateTime?
}
```

Run: `npx prisma migrate dev --name add_user_profile_fields`

**Backend route:** `PATCH /user/:id/profile`
**Frontend service:** Add `updateProfile()` to `user.service.ts`

---

### 4.3 Profile Photo Upload

**Frontend:**
```tsx
// In EditProfileForm.tsx
const handleAvatarUpload = async (file: File) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const res = await apiClient.patch(`/user/${userId}/avatar`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};
```

---

## Priority 5: 🟢 Group Chat

### 5.1 Schema Updates

```prisma
model Chat {
  // ... existing fields
  isGroup     Boolean   @default(false)
  groupName   String?
  groupAvatar String?
  groupAdmin  Int?
  members     ChatMember[]
}

model ChatMember {
  id      Int   @id @default(autoincrement())
  chat    Chat  @relation(fields: [chatId], references: [id], onDelete: Cascade)
  chatId  Int
  user    User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId  Int
  role    String @default("member") // "admin" | "member"
  joinedAt DateTime @default(now())

  @@unique([chatId, userId])
}
```

### 5.2 New Files Needed

```
src/
├── components/
│   ├── CreateGroupModal.tsx     # Create group flow
│   ├── GroupInfo.tsx             # Group details sidebar
│   └── AddMembersModal.tsx      # Add/remove members
├── services/apis/
│   └── group.service.ts         # Group-specific API calls
```

**Backend:**
```
src/api/
├── controllers/group.controller.ts
├── services/group.service.ts
├── interfaces/group.interface.ts
└── routes/  (add to chat.routes.ts)
```

---

## Priority 6: 🟣 File/Media Sharing

### 6.1 Connect Cloudinary Upload to Chat

The backend already has `cloudinary.service.ts`. Wire it to message sending:

**Backend** — Add upload route to `chat.routes.ts`:

```ts
router.post('/messages/upload', authenticateToken, uploadImage.single('file'),
  async (req, res) => {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file' });

    const result = await cloudinaryService.uploadToCloudinary(
      file.buffer, 'whatsapp-messages', 'image'
    );

    res.json({ success: true, url: result.secure_url });
  }
);
```

**Frontend** — `src/services/apis/upload.service.ts` *(NEW)*:

```tsx
import { apiClient } from './axios';

export const uploadFile = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post('/chat/messages/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
};
```

---

## Priority 7: 🔶 Status/Stories Feature

### 7.1 New Schema

```prisma
model Status {
  id        Int      @id @default(autoincrement())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId    Int
  content   String?
  mediaUrl  String?
  type      StatusType @default(Text)
  expiresAt DateTime
  createdAt DateTime @default(now())
  views     StatusView[]
}

model StatusView {
  id       Int    @id @default(autoincrement())
  status   Status @relation(fields: [statusId], references: [id], onDelete: Cascade)
  statusId Int
  user     User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId   Int
  viewedAt DateTime @default(now())

  @@unique([statusId, userId])
}

enum StatusType {
  Text
  Image
  Video
}
```

### 7.2 New Files

```
src/
├── pages/
│   └── StatusPage.tsx            # Status list + viewer
├── components/
│   ├── StatusRing.tsx            # Circular status indicator
│   ├── StatusViewer.tsx          # Full-screen story viewer
│   └── CreateStatusModal.tsx     # Create text/image status
├── services/apis/
│   └── status.service.ts
```

---

## Priority 8: ⬜ Production Hardening

### 8.1 Error Boundary

**File:** `src/components/ErrorBoundary.tsx` *(NEW)*

```tsx
import React, { Component, ErrorInfo, ReactNode } from 'react';

interface State { hasError: boolean; error?: Error }

class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <h2 className="text-xl font-bold text-red-600">Something went wrong</h2>
            <button onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-green-600 text-white rounded">
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
```

### 8.2 Toast Notification System

**Install:** `npm install react-hot-toast`

**File:** `src/main.tsx` — Add `<Toaster />` at the top level.

Replace all `alert()` calls with `toast.success()` / `toast.error()`.

### 8.3 Loading States & Skeletons

**File:** `src/components/ChatSkeleton.tsx` *(NEW)*

Show skeleton loaders while chats/messages are loading.

### 8.4 Environment Config

**File:** `src/config/env.ts` *(NEW)*

```tsx
export const config = {
  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  SOCKET_URL: import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000',
};
```

Update `.env`:
```
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

Update `axios.tsx` to use `config.API_URL` instead of hardcoded URL.

---

## Priority 9: ⬜ WebRTC Calls (Full Implementation)

The current call system uses socket events but is missing **WebRTC peer connection** for actual audio/video.

### 9.1 Files Needed

```
src/
├── hooks/
│   └── useWebRTC.ts             # WebRTC peer connection logic
├── utils/
│   └── peerConnection.ts        # ICE/STUN/TURN config
```

**Backend** — Add signaling events to socket:
```
socket/handlers/
├── call.handler.ts              # WebRTC signaling (offer/answer/ICE)
```

### 9.2 STUN/TURN Config

```tsx
// src/utils/peerConnection.ts
export const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    // Add TURN server for production:
    // { urls: 'turn:your-turn-server.com', username: '', credential: '' },
  ],
};
```

---

## Priority 10: ⬜ Deployment & Polish

### 10.1 Deployment Files

```
root/
├── Dockerfile                  # Backend Docker image
├── docker-compose.yml          # Backend + PostgreSQL + Redis
├── .github/workflows/ci.yml   # CI/CD pipeline
├── nginx.conf                  # Reverse proxy for frontend
```

### 10.2 Performance

- Add `React.lazy()` + `Suspense` for code splitting
- Image compression before upload
- Message pagination with infinite scroll
- Service worker for offline support

### 10.3 Security

- Rate limiting on backend (`express-rate-limit`)
- CSRF protection
- Input sanitization (`DOMPurify` for displayed messages)
- HTTPS enforcement

---

## Complete Folder Structure (Target)

```
WhatsApp Web Frontend/
├── src/
│   ├── components/
│   │   ├── CallButton.tsx          ✅ exists
│   │   ├── CallScreen.tsx          ✅ exists
│   │   ├── ChatScreen.tsx          ⚠️ needs wiring
│   │   ├── ContactList.tsx         ⚠️ needs wiring
│   │   ├── Header.tsx              ✅ exists
│   │   ├── IncomingCallModal.tsx   ✅ exists
│   │   ├── ProtectedRoute.tsx      🆕 create
│   │   ├── MessageBubble.tsx       🆕 create
│   │   ├── ReactionPicker.tsx      🆕 create
│   │   ├── ErrorBoundary.tsx       🆕 create
│   │   ├── ChatSkeleton.tsx        🆕 create
│   │   ├── UserAvatar.tsx          🆕 create
│   │   ├── ProfileDrawer.tsx       🆕 create
│   │   ├── CreateGroupModal.tsx    🆕 create
│   │   ├── StatusRing.tsx          🆕 create
│   │   └── StatusViewer.tsx        🆕 create
│   ├── context/
│   │   ├── Auth.tsx                ⚠️ needs localStorage
│   │   ├── socketContext.tsx        🆕 create
│   │   └── callContext.tsx          🆕 create
│   ├── hooks/
│   │   ├── useChatMessages.ts      🆕 create
│   │   ├── useChats.ts             🆕 create
│   │   └── useWebRTC.ts            🆕 create (P9)
│   ├── interfaces/
│   │   ├── auth.interface.ts       ✅ exists
│   │   ├── chat.interface.ts       ✅ exists
│   │   ├── message.interface.ts    ✅ exists
│   │   ├── reaction.interface.ts   ✅ exists
│   │   ├── call.interface.ts       ✅ exists
│   │   └── user.interface.ts       ✅ exists
│   ├── pages/
│   │   ├── Login.tsx               ✅ exists
│   │   ├── SignUp.tsx              ✅ exists
│   │   ├── ChatPage.tsx            ⚠️ needs fix
│   │   ├── ProfilePage.tsx         🆕 create (P4)
│   │   └── StatusPage.tsx          🆕 create (P7)
│   ├── services/apis/
│   │   ├── axios.tsx               ✅ exists
│   │   ├── auth.service.ts         ✅ exists
│   │   ├── chat.service.ts         ✅ exists
│   │   ├── message.service.ts      ✅ exists
│   │   ├── reaction.service.ts     ✅ exists
│   │   ├── call.service.ts         ✅ exists
│   │   ├── user.service.ts         ✅ exists
│   │   ├── upload.service.ts       🆕 create (P6)
│   │   ├── group.service.ts        🆕 create (P5)
│   │   └── status.service.ts       🆕 create (P7)
│   ├── config/
│   │   └── env.ts                  🆕 create (P8)
│   └── utils/
│       └── peerConnection.ts       🆕 create (P9)
```
