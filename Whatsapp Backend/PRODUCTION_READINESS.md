# 🏭 Production Readiness Assessment — WhatsApp Clone Backend

> **Overall Rating: 3.5 / 10**
> The codebase has a solid foundational structure (layered architecture, Prisma ORM, Zod validations, custom error classes), but is missing critical production infrastructure: authentication on sockets, rate limiting, caching, structured logging, input sanitization, and proper CORS. It would not survive a production deployment under real traffic.

---

## Priority Legend

| Priority | Meaning | Impact |
|----------|---------|--------|
| 🔴 P0 | **Critical** — Deploy blocker, security vulnerability | App will be exploited or crash |
| 🟠 P1 | **High** — Must fix before any real users | Performance collapse, data leaks |
| 🟡 P2 | **Medium** — Important for scale | Degrades UX under load |
| 🟢 P3 | **Nice to have** — Polish & best practices | Code quality, DX improvements |

---

## 🔴 P0 — Critical Security & Stability (Fix Before Deploying)

### 1. Socket.io Has ZERO Authentication

**Current:** Anyone can connect and send messages as any `senderId`. There is no JWT verification on socket connections.

**File:** `src/socket/index.ts`

```typescript
// ❌ CURRENT — No auth, anyone can connect
io.on('connection', async (socket) => {
  console.log(`✅ User connected: ${socket.id}`);
  handleMessageEvents(socket, io);
});
```

**Fix:** Add JWT middleware to Socket.io connections:

```typescript
// ✅ FIXED — src/socket/index.ts
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { handleMessageEvents } from './handlers/message.handler';

let ioInstance: Server;

export const initSocket = (httpServer: any): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3001',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // 🔐 Socket Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token 
      || socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: number; email: string };
      socket.data.userId = decoded.id;
      socket.data.email = decoded.email;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ User ${socket.data.userId} connected: ${socket.id}`);

    // Auto-join personal room for direct messaging
    socket.join(`user_${socket.data.userId}`);

    handleMessageEvents(socket, io);

    socket.on('disconnect', () => {
      console.log(`❌ User ${socket.data.userId} disconnected: ${socket.id}`);
    });
  });

  ioInstance = io;
  return io;
};

export const getIOInstance = (): Server => {
  if (!ioInstance) {
    throw new Error('Socket.io not initialized');
  }
  return ioInstance;
};
```

---

### 2. Message Handler Uses Client-Supplied `senderId` (Spoofable)

**Current:** `socket.data.senderId` is never set — it's `undefined`. And the client can send any `senderId` they want.

**File:** `src/socket/handlers/message.handler.ts`

```typescript
// ❌ CURRENT — senderId comes from nowhere / client can spoof it
senderId: socket.data.senderId, // always undefined!
```

**Fix:** Use the authenticated user ID from socket middleware:

```typescript
// ✅ FIXED — src/socket/handlers/message.handler.ts
import { Socket, Server } from 'socket.io';
import * as messageService from '../../api/services/message.service';
import { CreateMessageDto } from '../../api/interfaces/message.interface';

export const handleMessageEvents = (socket: Socket, io: Server) => {
  // Join chat rooms
  socket.on('join_chat', (chatId: number) => {
    socket.join(`chat_${chatId}`);
    console.log(`User ${socket.data.userId} joined chat_${chatId}`);
  });

  socket.on('leave_chat', (chatId: number) => {
    socket.leave(`chat_${chatId}`);
  });

  socket.on('send_message', async (data: Omit<CreateMessageDto, 'senderId'>) => {
    try {
      // 🔐 Use authenticated userId, NOT client-supplied senderId
      const message = await messageService.createMessage({
        chatId: data.chatId,
        senderId: socket.data.userId,
        content: data.content,
        fileUrl: data.fileUrl,
        messageType: data.messageType,
        parentMessageId: data.parentMessageId,
      });

      // Confirm to sender
      socket.emit('message_sent', message);

      // Broadcast to other participants in the chat room
      socket.to(`chat_${data.chatId}`).emit('message_received', message);

    } catch (error: any) {
      console.error(`Message error for user ${socket.data.userId}:`, error.message);
      socket.emit('message_error', { error: error.message || 'Failed to send message' });
    }
  });

  // Typing indicators
  socket.on('typing_start', (chatId: number) => {
    socket.to(`chat_${chatId}`).emit('user_typing', { userId: socket.data.userId, chatId });
  });

  socket.on('typing_stop', (chatId: number) => {
    socket.to(`chat_${chatId}`).emit('user_stopped_typing', { userId: socket.data.userId, chatId });
  });

  // Read receipts via socket
  socket.on('mark_read', async (messageId: number) => {
    try {
      const updated = await messageService.markAsRead(messageId);
      socket.to(`chat_${updated.chatId}`).emit('message_read', updated);
    } catch (error: any) {
      socket.emit('message_error', { error: error.message });
    }
  });
};
```

---

### 3. CORS Is Wide Open (`origin: "*"`)

**Current:** Any website can make API requests to your backend.

```typescript
// ❌ CURRENT — src/index.ts
app.use(cors({ origin: "*", credentials: true }));
// Note: origin:"*" + credentials:true is also INVALID per CORS spec
```

**Fix:**

```typescript
// ✅ FIXED
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3001')
  .split(',')
  .map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
}));
```

Add to `.env`:
```
ALLOWED_ORIGINS=http://localhost:3001,https://yourdomain.com
```

---

### 4. Debug Logs Leak Sensitive Data in Auth Middleware

**Current:** Headers and decoded tokens are logged in production.

**File:** `src/api/middleware/auth.ts`

```typescript
// ❌ CURRENT — Logs tokens in production!
console.log('Headers:', req.headers);
console.log('Auth header:', authHeader);
console.log('✅ Token verified successfully:', decoded);
```

**Fix:** Remove all debug logs or guard them behind `NODE_ENV`:

```typescript
// ✅ FIXED — src/api/middleware/auth.ts
import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../types/auth';

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Unauthorized: No token provided' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: number; email?: string };
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};
```

---

### 5. JWT Secret Falls Back to Hardcoded `'secret'`

**Current:** If `JWT_SECRET` env var is missing, the app silently uses `'secret'` — trivially crackable.

```typescript
// ❌ CURRENT
process.env.JWT_SECRET || 'secret'
```

**Fix:** Fail loudly at startup:

```typescript
// ✅ Add to src/index.ts, right after dotenv.config()
const requiredEnvVars = ['JWT_SECRET', 'DATABASE_URL'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ FATAL: Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}
```

Then in `auth.service.ts`, remove the fallback:
```typescript
process.env.JWT_SECRET! // no fallback — guaranteed to exist
```

---

### 6. No `helmet` Middleware (Installed but Not Used)

**Current:** `helmet` is in `package.json` but never imported or used.

```typescript
// ✅ Add to src/index.ts
import helmet from 'helmet';

app.use(helmet()); // Security headers (XSS, clickjacking, MIME sniffing)
```

---

## 🟠 P1 — Rate Limiting & API Protection

### 7. Rate Limiting (Installed but Not Applied)

**Current:** `express-rate-limit` is in dependencies but never used. Any client can hammer your endpoints.

**Fix:** Create `src/api/middleware/rateLimiter.ts`:

```typescript
import rateLimit from 'express-rate-limit';

// General API rate limit: 100 requests per 15 minutes per IP
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

// Auth endpoints: 10 attempts per 15 minutes (brute-force protection)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

// Message sending: 60 messages per minute
export const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: 'Message rate limit exceeded.' },
});

// Check-email: 20 per minute (prevent email enumeration)
export const emailCheckLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Rate limit exceeded.' },
});
```

**Apply in routes:**

```typescript
// src/index.ts
import { generalLimiter } from './api/middleware/rateLimiter';
app.use(generalLimiter); // Apply globally

// src/api/routes/auth.routes.ts
import { authLimiter, emailCheckLimiter } from '../middleware/rateLimiter';

authRouter.post('/register', authLimiter, registerUserController);
authRouter.post('/login', authLimiter, loginUserController);
authRouter.get('/check-email', emailCheckLimiter, checkEmailController);
```

---

### 8. Body Size Limit Is 50MB (Way Too High)

```typescript
// ❌ CURRENT
app.use(express.json({ limit: '50mb' }));
```

**Fix:**
```typescript
// ✅ FIXED — 1MB for JSON, 10MB for file uploads via multer
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));
```

---

## 🟡 P2 — Caching Strategy

### 9. Redis Caching Layer

Your app makes repeated DB queries for the same data (user profiles, chat lists, online status). Add Redis caching.

**Install:**
```bash
npm install ioredis
npm install -D @types/ioredis
```

**Create `src/cache/redis.ts`:**

```typescript
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

redis.on('error', (err) => console.error('Redis error:', err));
redis.on('connect', () => console.log('✅ Redis connected'));

export default redis;

// ============ Cache Helpers ============

/**
 * Get from cache or fetch from source
 */
export async function cacheGet<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number = 300
): Promise<T> {
  const cached = await redis.get(key);
  if (cached) {
    return JSON.parse(cached) as T;
  }

  const fresh = await fetcher();
  await redis.setex(key, ttlSeconds, JSON.stringify(fresh));
  return fresh;
}

/**
 * Invalidate cache keys by pattern
 */
export async function cacheInvalidate(pattern: string): Promise<void> {
  const keys = await redis.keys(pattern);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
}
```

### Caching Strategy Table

| Data Type | Cache Key Pattern | TTL | Invalidation Trigger |
|-----------|------------------|-----|---------------------|
| User profile | `user:{id}` | 5 min | User update |
| Chat list | `chats:user:{id}` | 2 min | New message, chat create/delete |
| Chat messages | `messages:chat:{id}:page:{n}` | 1 min | New message in chat |
| Online status | `online:{id}` | 30 sec | Socket connect/disconnect |
| Email exists check | `email_exists:{email}` | 10 min | New registration |

**Example — Cached user profile:**
```typescript
// src/api/services/user.service.ts
import { cacheGet, cacheInvalidate } from '../../cache/redis';

export const readUser = async (id: number): Promise<any | null> => {
  return cacheGet(`user:${id}`, async () => {
    return await prisma.user.findUnique({ where: { id } });
  }, 300); // 5 min TTL
};

export const updateUser = async (id: number, userData: UpdateUserDto): Promise<any> => {
  const user = await prisma.user.update({ where: { id }, data: userData });
  await cacheInvalidate(`user:${id}`); // bust cache
  return user;
};
```

**Example — Cached chat list:**
```typescript
// src/api/services/chat.service.ts
import { cacheGet, cacheInvalidate } from '../../cache/redis';

export const getUserChats = async (userId: number): Promise<ChatResponse[]> => {
  return cacheGet(`chats:user:${userId}`, async () => {
    const chats = await prisma.chat.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      include: {
        messages: { where: { isDeleted: false }, orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return chats.map((chat: any) => formatChatResponse(chat));
  }, 120); // 2 min TTL
};
```

---

## 🟡 P2 — Message Queue (BullMQ)

### 10. Offload Heavy Work From the Request Cycle

Currently, message creation does everything synchronously: DB insert → update lastMessage → emit socket events. Under load, this will bottleneck.

**Install:**
```bash
npm install bullmq
```

**Create `src/queue/message.queue.ts`:**

```typescript
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

// ============ Queue Definition ============
export const messageQueue = new Queue('messages', { connection });

// ============ Job Types ============
interface MessageJob {
  type: 'update_last_message' | 'send_push_notification' | 'update_unread_count';
  payload: Record<string, any>;
}

// ============ Worker ============
const worker = new Worker('messages', async (job) => {
  const { type, payload } = job.data as MessageJob;

  switch (type) {
    case 'update_last_message':
      // Update chat's lastMessageId (non-blocking)
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      await prisma.chat.update({
        where: { id: payload.chatId },
        data: { lastMessageId: payload.messageId },
      });
      await prisma.$disconnect();
      break;

    case 'send_push_notification':
      // Future: integrate FCM/APNs push notifications
      console.log(`📱 Push notification for user ${payload.recipientId}`);
      break;

    case 'update_unread_count':
      // Future: update unread message count
      break;
  }
}, { connection });

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});
```

**Usage in message service:**
```typescript
import { messageQueue } from '../../queue/message.queue';

export const createMessage = async (data: CreateMessageDto): Promise<MessageResponse> => {
  // ... validation & message creation ...

  // 🚀 Offload non-critical work to queue
  await messageQueue.add('update-last-message', {
    type: 'update_last_message',
    payload: { chatId: data.chatId, messageId: message.id },
  });

  return formatMessageResponse(message);
};
```

---

## 🟡 P2 — Structured Logging

### 11. Replace `console.log` With a Real Logger

**Install:**
```bash
npm install winston
```

**Create `src/utils/logger.ts`:**

```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    process.env.NODE_ENV === 'production'
      ? winston.format.json()
      : winston.format.combine(winston.format.colorize(), winston.format.simple())
  ),
  defaultMeta: { service: 'whatsapp-backend' },
  transports: [
    new winston.transports.Console(),
    // In production, add file transport or ship to CloudWatch/Datadog
  ],
});

export default logger;
```

**Usage:**
```typescript
import logger from '../utils/logger';

// Instead of: console.log('✅ User connected:', socket.id);
logger.info('User connected', { socketId: socket.id, userId: socket.data.userId });

// Instead of: console.error(error);
logger.error('Message send failed', { error: error.message, userId, chatId });
```

---

## 🟡 P2 — Schema & Database Improvements

### 12. Missing Database Indexes

Your schema has no indexes beyond the `@@unique` constraints. Queries like "get all chats for user" do full table scans.

```prisma
// ✅ Add to schema.prisma

model User {
  // ... existing fields ...
  @@index([email])
  @@index([phone])
}

model Chat {
  // ... existing fields ...
  @@index([userAId])
  @@index([userBId])
  @@index([updatedAt])
}

model Message {
  // ... existing fields ...
  @@index([chatId, createdAt])
  @@index([senderId])
  @@index([chatId, isDeleted])
}

model Call {
  // ... existing fields ...
  @@index([chatId])
  @@index([callerId])
  @@index([calleeId])
  createdAt DateTime @default(now())  // ← This field is also missing!
}
```

> [!IMPORTANT]
> The `Call` model is missing a `createdAt` field entirely. Add it.

---

### 13. Missing Fields for Production Features

```prisma
model User {
  // Add these fields:
  avatar      String?
  bio         String?
  isOnline    Boolean  @default(false)
  lastSeenAt  DateTime?
  updatedAt   DateTime @updatedAt
}
```

---

## 🟢 P3 — Code Quality & Refactoring

### 14. Stale Validation Schemas

**File:** `src/api/validations/schemas.ts`

The `registerSchema` still expects `name` and `role` instead of `username` and `phone`:

```typescript
// ❌ CURRENT — out of date
export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(2),           // should be "username"
    role: z.enum(['USER', 'ADMIN']),   // roles don't exist anymore
  }),
});
```

**Fix:**
```typescript
// ✅ FIXED
export const registerSchema = z.object({
  body: z.object({
    username: z.string().min(2, 'Username must be at least 2 characters').max(30).trim(),
    phone: z.string().regex(/^\+?[\d\s-]{7,15}$/, 'Invalid phone number format'),
    email: z.string().email('Invalid email format').trim().toLowerCase(),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
  }),
});
```

---

### 15. Validation Middleware Not Used on Auth Routes

The `validate()` middleware exists and is used in `chat.routes.ts`, but auth routes do manual `if (!email || !password)` checks instead.

**Fix — Apply Zod validation to auth routes:**

```typescript
// src/api/routes/auth.routes.ts
import { validate } from '../middleware/validation.middleware';
import { registerSchema, loginSchema } from '../validations/schemas';

authRouter.post('/register', authLimiter, validate(registerSchema), registerUserController);
authRouter.post('/login', authLimiter, validate(loginSchema), loginUserController);
```

---

### 16. Remove Unused Dependencies

These packages are in `package.json` but no longer used after the refactor:

```json
// Remove these from package.json:
"cloudinary": "^2.8.0",         // cloudinary.ts is empty
"firebase-admin": "^13.6.0",    // FCM service was removed
"nodemailer": "^7.0.10",        // Email service was removed
"slugify": "^1.6.6",            // Not used anywhere
"stripe": "^20.0.0",            // Stripe handler was removed
"swagger-jsdoc": "^6.2.8",      // OpenAPI doc was removed
"swagger-ui-express": "^5.0.1", // Swagger UI was removed
"express-rate-limiter": "^1.3.1", // Duplicate of express-rate-limit
"compression": "^1.7.4",        // Installed but never used
"morgan": "^1.10.0",            // Installed but never used
```

```bash
npm uninstall cloudinary firebase-admin nodemailer slugify stripe swagger-jsdoc swagger-ui-express express-rate-limiter
```

> [!TIP]
> Keep `compression` and `morgan` — you should actually start using them (see items below).

---

### 17. Add `compression` and `morgan` Middleware

Both are installed but unused:

```typescript
// src/index.ts
import compression from 'compression';
import morgan from 'morgan';

app.use(compression());  // Gzip responses
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
```

---

### 18. Prisma Connection Pool Configuration

```typescript
// ✅ src/prisma/prisma.client.ts — Add connection pool limits
prismaClient = new PrismaClient({
  log: process.env.NODE_ENV !== 'production' ? ['error', 'warn'] : ['error'],
  errorFormat: 'pretty',
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// Add graceful shutdown
process.on('beforeExit', async () => {
  await prismaClient?.$disconnect();
});
```

And in your `DATABASE_URL`, add pool parameters:
```
postgresql://user:pass@host:5432/db?connection_limit=10&pool_timeout=10
```

---

## 🟢 P3 — Missing Production Features

### 19. Graceful Shutdown

```typescript
// ✅ Add to src/index.ts
const gracefulShutdown = async (signal: string) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  // Stop accepting new connections
  httpServer.close(() => {
    console.log('HTTP server closed');
  });

  // Close Socket.io
  io.close(() => {
    console.log('Socket.io closed');
  });

  // Disconnect Prisma
  const { prisma } = await import('./prisma/prisma.client');
  await prisma.$disconnect();
  console.log('Database disconnected');

  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
```

### 20. Health Check Endpoint (Production-Grade)

```typescript
// ✅ Replace the basic health check
app.get('/health', async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'healthy',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: 'connected',
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
    });
  }
});
```

---

## 📊 Summary Scorecard

| Category | Current | Target | Status |
|----------|---------|--------|--------|
| **Authentication** | JWT on HTTP only | JWT on HTTP + Socket.io | 🔴 Broken |
| **Authorization** | No ownership checks | Per-resource ownership | 🔴 Missing |
| **Rate Limiting** | Installed, not applied | Per-route limits | 🟠 Not Applied |
| **Input Validation** | Partial (auth routes skip it) | Zod on all routes | 🟡 Inconsistent |
| **Caching** | None | Redis with TTL strategy | 🟡 Missing |
| **Message Queue** | None | BullMQ for async work | 🟡 Missing |
| **Logging** | `console.log` everywhere | Winston structured logs | 🟡 Absent |
| **Error Handling** | Good base (custom errors) | Consistent across all layers | 🟢 Decent |
| **Database Indexes** | Only unique constraints | Composite indexes for queries | 🟡 Missing |
| **Security Headers** | `helmet` installed, unused | Applied globally | 🔴 Not Applied |
| **CORS** | `origin: "*"` | Whitelist-based | 🔴 Wide Open |
| **Graceful Shutdown** | None | Signal handlers | 🟢 Missing |
| **Testing** | 0 tests | Unit + integration | 🟠 None |

---

## 🟠 P1 — Pagination (Currently Broken for Scale)

### 21. Cursor-Based Pagination for Messages

**Current problem:** Your `getChatMessages` uses offset-based pagination (`skip/take`). This is **catastrophically slow** on large datasets — fetching page 1000 means the database must scan and skip 50,000 rows first.

```typescript
// ❌ CURRENT — src/api/services/message.service.ts
export const getChatMessages = async (chatId: number, skip: number = 0, take: number = 50) => {
  const messages = await prisma.message.findMany({
    where: { chatId, isDeleted: false },
    skip,   // Scans ALL rows up to this point
    take,
    orderBy: { createdAt: 'desc' },
  });
};
```

**Fix — Cursor-based pagination (O(1) seek time):**

```typescript
// ✅ FIXED — src/api/services/message.service.ts

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    hasMore: boolean;
    nextCursor: number | null;
    prevCursor: number | null;
    total?: number;
  };
}

export const getChatMessages = async (
  chatId: number,
  limit: number = 50,
  cursor?: number,          // message ID to paginate from
  direction: 'older' | 'newer' = 'older'
): Promise<PaginatedResult<MessageResponse>> => {
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat) {
    throw new NotFoundError(`Chat with id ${chatId} not found`);
  }

  // Clamp limit to prevent abuse
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const messages = await prisma.message.findMany({
    where: {
      chatId,
      isDeleted: false,
      ...(cursor && {
        id: direction === 'older' ? { lt: cursor } : { gt: cursor },
      }),
    },
    include: { reactions: true },
    orderBy: { id: direction === 'older' ? 'desc' : 'asc' },
    take: safeLimit + 1,  // Fetch one extra to determine hasMore
  });

  const hasMore = messages.length > safeLimit;
  const results = hasMore ? messages.slice(0, safeLimit) : messages;

  // If fetching "newer", reverse to maintain chronological order
  if (direction === 'newer') {
    results.reverse();
  }

  return {
    data: results.map((msg: any) => formatMessageResponse(msg)),
    pagination: {
      hasMore,
      nextCursor: results.length > 0 ? results[results.length - 1].id : null,
      prevCursor: results.length > 0 ? results[0].id : null,
    },
  };
};
```

**Controller update:**

```typescript
// ✅ src/api/controllers/message.controller.ts
export const getChatMessages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const chatId = parseInt(req.params.chatId);
    const limit = parseInt(req.query.limit as string) || 50;
    const cursor = req.query.cursor ? parseInt(req.query.cursor as string) : undefined;
    const direction = (req.query.direction as 'older' | 'newer') || 'older';

    const result = await messageService.getChatMessages(chatId, limit, cursor, direction);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
```

**Frontend usage:**
```
GET /chat/chats/5/messages?limit=50                      → first page
GET /chat/chats/5/messages?limit=50&cursor=142&direction=older  → older messages
GET /chat/chats/5/messages?limit=50&cursor=99&direction=newer   → newer messages
```

---

### 22. Paginated Chat List

```typescript
// ✅ src/api/services/chat.service.ts
export const getUserChats = async (
  userId: number,
  limit: number = 20,
  cursor?: number
): Promise<PaginatedResult<ChatResponse>> => {
  const safeLimit = Math.min(Math.max(limit, 1), 50);

  const chats = await prisma.chat.findMany({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
      ...(cursor && { id: { lt: cursor } }),
    },
    include: {
      userA: { select: { id: true, username: true, email: true } },
      userB: { select: { id: true, username: true, email: true } },
      lastMessage: { select: { id: true, content: true, createdAt: true, senderId: true } },
    },
    orderBy: { updatedAt: 'desc' },
    take: safeLimit + 1,
  });

  const hasMore = chats.length > safeLimit;
  const results = hasMore ? chats.slice(0, safeLimit) : chats;

  return {
    data: results.map((chat: any) => formatChatResponse(chat)),
    pagination: {
      hasMore,
      nextCursor: results.length > 0 ? results[results.length - 1].id : null,
      prevCursor: results.length > 0 ? results[0].id : null,
    },
  };
};
```

---

### 23. Paginated Call History

```typescript
// ✅ src/api/services/call.service.ts
export const getUserCalls = async (
  userId: number,
  limit: number = 20,
  cursor?: number
): Promise<PaginatedResult<CallResponse>> => {
  const safeLimit = Math.min(Math.max(limit, 1), 50);

  const calls = await prisma.call.findMany({
    where: {
      OR: [{ callerId: userId }, { calleeId: userId }],
      ...(cursor && { id: { lt: cursor } }),
    },
    include: {
      caller: { select: { id: true, username: true } },
      callee: { select: { id: true, username: true } },
    },
    orderBy: { id: 'desc' },
    take: safeLimit + 1,
  });

  const hasMore = calls.length > safeLimit;
  const results = hasMore ? calls.slice(0, safeLimit) : calls;

  return {
    data: results.map((call: any) => formatCallResponse(call)),
    pagination: {
      hasMore,
      nextCursor: results.length > 0 ? results[results.length - 1].id : null,
      prevCursor: null,
    },
  };
};
```

---

## 🟠 P1 — Refresh Token Rotation

### 24. JWT Access + Refresh Token System

**Current:** Only a single token with 24h expiry. If stolen, the attacker has full access for a day. No way to revoke access.

**Schema addition:**

```prisma
model RefreshToken {
  id        Int      @id @default(autoincrement())
  token     String   @unique
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())
  revokedAt DateTime?

  @@index([userId])
  @@index([token])
}
```

**Create `src/api/services/token.service.ts`:**

```typescript
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../../prisma/prisma.client';

const ACCESS_TOKEN_EXPIRY = '15m';    // Short-lived
const REFRESH_TOKEN_EXPIRY_DAYS = 30;

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Generate access + refresh token pair
 */
export const generateTokenPair = async (userId: number, email: string): Promise<TokenPair> => {
  // Short-lived access token (15 min)
  const accessToken = jwt.sign(
    { id: userId, email },
    process.env.JWT_SECRET!,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );

  // Long-lived refresh token (opaque, stored in DB)
  const refreshToken = crypto.randomBytes(64).toString('hex');

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
};

/**
 * Rotate refresh token (old one is revoked, new one is issued)
 */
export const rotateRefreshToken = async (oldToken: string): Promise<TokenPair> => {
  const stored = await prisma.refreshToken.findUnique({
    where: { token: oldToken },
    include: { user: true },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    // If token was already revoked, this could be a replay attack
    // Revoke ALL tokens for this user as a safety measure
    if (stored?.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: { userId: stored.userId },
        data: { revokedAt: new Date() },
      });
    }
    throw new Error('Invalid or expired refresh token');
  }

  // Revoke old token
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  // Issue new pair
  return generateTokenPair(stored.userId, stored.user.email);
};

/**
 * Revoke all refresh tokens for a user (logout everywhere)
 */
export const revokeAllTokens = async (userId: number): Promise<void> => {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};
```

**New auth endpoints:**

```typescript
// ✅ src/api/routes/auth.routes.ts — add these routes

// POST /auth/refresh — Get new access token using refresh token
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }
    const tokens = await rotateRefreshToken(refreshToken);
    res.json(tokens);
  } catch (error) {
    next(error);
  }
});

// POST /auth/logout — Revoke all tokens
router.post('/logout', authenticateToken, async (req: AuthRequest, res: Response) => {
  await revokeAllTokens(req.user!.id);
  res.json({ message: 'Logged out from all devices' });
});
```

---

## 🟡 P2 — Online Presence System

### 25. Real-Time Online/Offline Tracking

**Current:** No presence system at all. Users can't see if someone is online.

**Create `src/socket/handlers/presence.handler.ts`:**

```typescript
import { Socket, Server } from 'socket.io';
import redis from '../../cache/redis';
import { prisma } from '../../prisma/prisma.client';

const ONLINE_TTL = 120; // 2 minutes — requires heartbeat to stay alive

export const handlePresenceEvents = (socket: Socket, io: Server) => {
  const userId = socket.data.userId;

  // Mark user as online on connect
  setOnline(userId);
  broadcastPresence(socket, userId, true);

  // Heartbeat to keep online status alive
  socket.on('heartbeat', () => {
    setOnline(userId);
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    // Wait briefly in case of reconnection
    setTimeout(async () => {
      const sockets = await io.in(`user_${userId}`).fetchSockets();
      if (sockets.length === 0) {
        // No more connections — mark offline
        await setOffline(userId);
        broadcastPresence(socket, userId, false);
      }
    }, 5000);
  });

  // Request another user's presence
  socket.on('get_presence', async (targetUserId: number) => {
    const isOnline = await checkOnline(targetUserId);
    const lastSeen = await getLastSeen(targetUserId);
    socket.emit('presence_update', {
      userId: targetUserId,
      isOnline,
      lastSeenAt: lastSeen,
    });
  });
};

// ============ Redis Presence Store ============

async function setOnline(userId: number): Promise<void> {
  await redis.setex(`presence:${userId}`, ONLINE_TTL, 'online');
}

async function setOffline(userId: number): Promise<void> {
  await redis.del(`presence:${userId}`);
  const now = new Date().toISOString();
  await redis.set(`lastseen:${userId}`, now);
  // Optional: persist to DB
  await prisma.user.update({
    where: { id: userId },
    data: { lastSeenAt: new Date() },
  }).catch(() => {}); // Non-critical
}

async function checkOnline(userId: number): Promise<boolean> {
  const result = await redis.get(`presence:${userId}`);
  return result === 'online';
}

async function getLastSeen(userId: number): Promise<string | null> {
  return await redis.get(`lastseen:${userId}`);
}

function broadcastPresence(socket: Socket, userId: number, isOnline: boolean): void {
  socket.broadcast.emit('presence_update', {
    userId,
    isOnline,
    lastSeenAt: isOnline ? null : new Date().toISOString(),
  });
}
```

**Register in socket index:**
```typescript
import { handlePresenceEvents } from './handlers/presence.handler';

io.on('connection', (socket) => {
  handleMessageEvents(socket, io);
  handlePresenceEvents(socket, io);  // ← Add
});
```

---

## 🟡 P2 — Standardized API Response Envelope

### 26. Consistent Response Format Across All Endpoints

**Current:** Some endpoints return `{ message, token, user }`, others return raw arrays, others return `{ success, error }`. This is inconsistent.

**Create `src/api/utils/response.ts`:**

```typescript
import { Response } from 'express';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: {
    hasMore: boolean;
    nextCursor: number | null;
    prevCursor: number | null;
    total?: number;
  };
  error?: string;
  errors?: string[];
}

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200,
  pagination?: ApiResponse<T>['pagination']
): void => {
  res.status(statusCode).json({
    success: true,
    data,
    message,
    ...(pagination && { pagination }),
  });
};

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: string[]
): void => {
  res.status(statusCode).json({
    success: false,
    error: message,
    ...(errors && { errors }),
  });
};
```

**Usage example:**
```typescript
// ❌ BEFORE
res.status(201).json(result);

// ✅ AFTER
import { sendSuccess } from '../utils/response';
sendSuccess(res, result, 'Registration successful', 201);

// Response shape: { success: true, data: { id, username, ... }, message: "Registration successful" }
```

---

## 🟡 P2 — Database Transactions

### 27. Wrap Multi-Step Operations in Transactions

**Current:** `createMessage` does 2 separate DB calls (insert message + update chat's lastMessageId). If the second fails, you have an inconsistent state.

```typescript
// ❌ CURRENT — Two independent DB calls, no atomicity
const message = await prisma.message.create({ ... });
await prisma.chat.update({ where: { id: data.chatId }, data: { lastMessageId: message.id } });
```

**Fix — Use Prisma interactive transactions:**

```typescript
// ✅ FIXED — Atomic operation
export const createMessage = async (data: CreateMessageDto): Promise<MessageResponse> => {
  // Validate chat & user exist...

  const message = await prisma.$transaction(async (tx) => {
    // Create message
    const msg = await tx.message.create({
      data: {
        chatId: data.chatId,
        senderId: data.senderId,
        content: data.content,
        fileUrl: data.fileUrl,
        messageType: data.messageType as MessageType,
        status: MessageStatus.Sent,
        parentMessageId: data.parentMessageId,
      },
      include: { reactions: true },
    });

    // Update lastMessage atomically
    await tx.chat.update({
      where: { id: data.chatId },
      data: { lastMessageId: msg.id },
    });

    return msg;
  });

  return formatMessageResponse(message);
};
```

**Other places that need transactions:**
- `deleteChat` — should archive messages first, then delete
- `registerUser` — if you later add profile tables
- `createCall` — update chat + create call record

---

## 🟡 P2 — Request ID Tracking

### 28. Correlation IDs for Debugging

Every request should have a unique ID that flows through logs, errors, and responses — essential for debugging production issues.

**Create `src/api/middleware/requestId.ts`:**

```typescript
import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const requestId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
};
```

**Apply early in middleware chain:**
```typescript
// src/index.ts
import { requestIdMiddleware } from './api/middleware/requestId';

app.use(requestIdMiddleware);  // Must be first
app.use(helmet());
app.use(compression());
// ...
```

**Include in error handler:**
```typescript
app.use((error: any, req: Request, res: Response, next: NextFunction) => {
  logger.error('Request failed', {
    requestId: req.requestId,
    method: req.method,
    url: req.url,
    statusCode: error.statusCode || 500,
    error: error.message,
  });

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Internal server error',
    requestId: req.requestId,  // Client can reference this for support
  });
});
```

---

## 🟡 P2 — Input Sanitization (XSS Prevention)

### 29. Sanitize User Input Before Storage

**Current:** Message `content` and `username` are stored as-is. A malicious user could inject `<script>alert('hacked')</script>` as a message.

**Install:**
```bash
npm install xss
npm install -D @types/xss
```

**Create `src/api/utils/sanitize.ts`:**

```typescript
import xss from 'xss';

/**
 * Sanitize a string to prevent XSS attacks
 */
export const sanitize = (input: string): string => {
  return xss(input, {
    whiteList: {},          // No HTML tags allowed
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  });
};

/**
 * Sanitize an object's string values (shallow)
 */
export const sanitizeObject = <T extends Record<string, any>>(obj: T): T => {
  const sanitized = { ...obj };
  for (const key of Object.keys(sanitized)) {
    if (typeof sanitized[key] === 'string') {
      sanitized[key] = sanitize(sanitized[key]);
    }
  }
  return sanitized;
};
```

**Apply in message service:**
```typescript
import { sanitize } from '../utils/sanitize';

export const createMessage = async (data: CreateMessageDto) => {
  const message = await prisma.message.create({
    data: {
      ...data,
      content: data.content ? sanitize(data.content) : null,  // ← sanitize
    },
  });
};
```

---

## 🟡 P2 — API Versioning

### 30. Version Your API Routes

**Current:** Routes are mounted at `/auth`, `/user`, `/chat`. When you make breaking changes, all clients break instantly.

```typescript
// ✅ src/index.ts
import { Router } from 'express';

const v1Router = Router();
v1Router.use('/auth', authRouter);
v1Router.use('/users', userRouter);
v1Router.use('/chats', chatRouter);

app.use('/api/v1', v1Router);

// When v2 is ready:
// app.use('/api/v2', v2Router);
```

**All endpoints now prefixed:**
```
POST /api/v1/auth/register
GET  /api/v1/chats/5/messages?cursor=142&limit=50
```

---

## 🟡 P2 — File Upload Hardening

### 31. Secure File Upload Handling

**Current:** The `multer` package is installed but there's no file type validation, size limits per type, or virus scanning.

```typescript
// ✅ Create src/api/middleware/upload.ts
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_MIMES: Record<string, string[]> = {
  image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  video: ['video/mp4', 'video/webm'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
  document: ['application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

const ALL_ALLOWED = Object.values(ALLOWED_MIMES).flat();

const MAX_SIZES: Record<string, number> = {
  image: 5 * 1024 * 1024,     // 5MB
  video: 50 * 1024 * 1024,    // 50MB
  audio: 10 * 1024 * 1024,    // 10MB
  document: 10 * 1024 * 1024, // 10MB
};

const storage = multer.diskStorage({
  destination: '/tmp/uploads',
  filename: (req, file, cb) => {
    const uniqueName = `${crypto.randomUUID()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // Global max
  fileFilter: (req, file, cb) => {
    if (!ALL_ALLOWED.includes(file.mimetype)) {
      cb(new Error(`File type ${file.mimetype} not allowed`));
      return;
    }
    cb(null, true);
  },
});
```

---

## 🟢 P3 — Unread Message Counts

### 32. Track Unread Messages Per Chat

WhatsApp shows unread badge counts. You need to track this.

**Schema addition:**
```prisma
model ChatMember {
  id           Int      @id @default(autoincrement())
  chatId       Int
  userId       Int
  unreadCount  Int      @default(0)
  lastReadAt   DateTime?
  chat         Chat     @relation(fields: [chatId], references: [id], onDelete: Cascade)
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([chatId, userId])
  @@index([userId])
}
```

```typescript
// ✅ src/api/services/unread.service.ts

export const incrementUnread = async (chatId: number, userId: number): Promise<void> => {
  await prisma.chatMember.upsert({
    where: { chatId_userId: { chatId, userId } },
    update: { unreadCount: { increment: 1 } },
    create: { chatId, userId, unreadCount: 1 },
  });
};

export const resetUnread = async (chatId: number, userId: number): Promise<void> => {
  await prisma.chatMember.upsert({
    where: { chatId_userId: { chatId, userId } },
    update: { unreadCount: 0, lastReadAt: new Date() },
    create: { chatId, userId, unreadCount: 0, lastReadAt: new Date() },
  });
};

export const getUnreadCounts = async (userId: number): Promise<Record<number, number>> => {
  const members = await prisma.chatMember.findMany({
    where: { userId, unreadCount: { gt: 0 } },
    select: { chatId: true, unreadCount: true },
  });

  return members.reduce((acc: Record<number, number>, m) => {
    acc[m.chatId] = m.unreadCount;
    return acc;
  }, {});
};
```

**Wire into message handler:**
```typescript
// When a message is received, increment for the OTHER user
socket.on('send_message', async (data) => {
  // ... create message ...

  // Get the other user in the chat
  const chat = await prisma.chat.findUnique({ where: { id: data.chatId } });
  if (chat) {
    const otherUserId = chat.userAId === socket.data.userId ? chat.userBId : chat.userAId;
    await incrementUnread(data.chatId, otherUserId);
    io.to(`user_${otherUserId}`).emit('unread_update', {
      chatId: data.chatId,
      unreadCount: await getUnreadCount(data.chatId, otherUserId),
    });
  }
});
```

---

## 🟢 P3 — User Search

### 33. Search Users by Username, Phone, or Email

```typescript
// ✅ src/api/services/user.service.ts

export const searchUsers = async (
  query: string,
  currentUserId: number,
  limit: number = 20
): Promise<any[]> => {
  const safeLimit = Math.min(Math.max(limit, 1), 50);

  return await prisma.user.findMany({
    where: {
      id: { not: currentUserId },  // Exclude self
      OR: [
        { username: { contains: query, mode: 'insensitive' } },
        { phone: { contains: query } },
        { email: { startsWith: query, mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      username: true,
      phone: true,
      email: true,
      // avatar: true,  // When added
    },
    take: safeLimit,
  });
};
```

**Route:**
```typescript
// GET /api/v1/users/search?q=john&limit=20
router.get('/search', authenticateToken, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const query = req.query.q as string;
    if (!query || query.length < 2) {
      return sendSuccess(res, []);
    }
    const users = await searchUsers(query, req.user!.id);
    sendSuccess(res, users);
  } catch (error) {
    next(error);
  }
});
```

---

## 🟢 P3 — Block & Mute System

### 34. Block Users and Mute Chats

**Schema:**
```prisma
model BlockedUser {
  id          Int      @id @default(autoincrement())
  blockerId   Int
  blockedId   Int
  blocker     User     @relation("Blocker", fields: [blockerId], references: [id], onDelete: Cascade)
  blocked     User     @relation("Blocked", fields: [blockedId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())

  @@unique([blockerId, blockedId])
  @@index([blockerId])
  @@index([blockedId])
}

model MutedChat {
  id       Int       @id @default(autoincrement())
  userId   Int
  chatId   Int
  mutedAt  DateTime  @default(now())
  expiresAt DateTime? // null = permanent

  user     User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  chat     Chat      @relation(fields: [chatId], references: [id], onDelete: Cascade)

  @@unique([userId, chatId])
}
```

```typescript
// ✅ src/api/services/block.service.ts

export const blockUser = async (blockerId: number, blockedId: number): Promise<void> => {
  if (blockerId === blockedId) throw new Error('Cannot block yourself');

  await prisma.blockedUser.upsert({
    where: { blockerId_blockedId: { blockerId, blockedId } },
    update: {},
    create: { blockerId, blockedId },
  });
};

export const unblockUser = async (blockerId: number, blockedId: number): Promise<void> => {
  await prisma.blockedUser.deleteMany({
    where: { blockerId, blockedId },
  });
};

export const isBlocked = async (userA: number, userB: number): Promise<boolean> => {
  const block = await prisma.blockedUser.findFirst({
    where: {
      OR: [
        { blockerId: userA, blockedId: userB },
        { blockerId: userB, blockedId: userA },
      ],
    },
  });
  return !!block;
};
```

**Guard in message service:**
```typescript
export const createMessage = async (data: CreateMessageDto) => {
  // Check block status before allowing message
  const blocked = await isBlocked(data.senderId, otherUserId);
  if (blocked) {
    throw new ForbiddenError('Cannot send messages to this user');
  }
  // ... rest of create message logic
};
```

---

## 🟢 P3 — Batch Read Receipts

### 35. Mark All Messages in Chat as Read

**Current:** You can only mark one message at a time as read. WhatsApp marks everything up to a point.

```typescript
// ✅ src/api/services/message.service.ts

/**
 * Mark all messages in a chat as read up to a certain message ID
 */
export const markChatAsRead = async (
  chatId: number,
  userId: number,
  upToMessageId?: number
): Promise<number> => {
  const result = await prisma.message.updateMany({
    where: {
      chatId,
      senderId: { not: userId },  // Don't mark own messages
      status: { not: 'Read' },
      isDeleted: false,
      ...(upToMessageId && { id: { lte: upToMessageId } }),
    },
    data: { status: 'Read' },
  });

  return result.count;  // Number of messages marked as read
};
```

---

## 🟢 P3 — Testing Strategy

### 36. Test Infrastructure

**Install:**
```bash
npm install -D jest ts-jest @types/jest supertest @types/supertest
```

**Create `jest.config.ts`:**
```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  coverageDirectory: 'coverage',
  coveragePathIgnorePatterns: ['/node_modules/', '/dist/'],
  setupFilesAfterSetup: ['<rootDir>/src/__tests__/setup.ts'],
};

export default config;
```

**Example integration test:**
```typescript
// src/__tests__/auth.test.ts
import request from 'supertest';
import app from '../index';

describe('Auth Endpoints', () => {
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          phone: '+1234567890',
          email: 'test@example.com',
          password: 'SecurePass123',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('should reject duplicate email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser2',
          phone: '+1234567891',
          email: 'test@example.com',  // duplicate
          password: 'SecurePass123',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('should reject weak password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'weakuser',
          phone: '+1234567892',
          email: 'weak@example.com',
          password: '123',  // too short
        });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'test@example.com', password: 'SecurePass123' });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
    });

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'test@example.com', password: 'wrong' });

      expect(res.status).toBe(401);
    });
  });
});
```

**Add to `package.json`:**
```json
"scripts": {
  "test": "jest --runInBand",
  "test:watch": "jest --watch",
  "test:coverage": "jest --coverage"
}
```

---

## 🟢 P3 — Environment Configuration

### 37. Complete `.env.example`

**File:** `.env.example`

```env
# ============ Server ============
PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# ============ Database ============
DATABASE_URL=postgresql://user:password@localhost:5432/whatsapp_clone?connection_limit=10&pool_timeout=10

# ============ Auth ============
JWT_SECRET=your-256-bit-secret-change-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY_DAYS=30

# ============ Redis ============
REDIS_URL=redis://localhost:6379

# ============ CORS ============
ALLOWED_ORIGINS=http://localhost:3001,http://localhost:3000
FRONTEND_URL=http://localhost:3001

# ============ File Uploads ============
MAX_FILE_SIZE_MB=50
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# ============ Rate Limiting ============
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 📊 Updated Summary Scorecard

| Category | Current | Target | Status |
|----------|---------|--------|--------|
| **Authentication** | JWT on HTTP only | JWT on HTTP + Socket.io | 🔴 Broken |
| **Token Management** | Single 24h token | Access + Refresh rotation | 🟠 Weak |
| **Authorization** | No ownership checks | Per-resource ownership | 🔴 Missing |
| **Rate Limiting** | Installed, not applied | Per-route limits | 🟠 Not Applied |
| **Pagination** | Offset-based (slow) | Cursor-based | 🟠 Broken at Scale |
| **Input Validation** | Partial (auth routes skip it) | Zod on all routes + sanitization | 🟡 Inconsistent |
| **Caching** | None | Redis with TTL strategy | 🟡 Missing |
| **Message Queue** | None | BullMQ for async work | 🟡 Missing |
| **Logging** | `console.log` everywhere | Winston structured logs | 🟡 Absent |
| **Error Handling** | Good base (custom errors) | Consistent + request IDs | 🟢 Decent |
| **Database Indexes** | Only unique constraints | Composite indexes for queries | 🟡 Missing |
| **Transactions** | None | Prisma `$transaction` for atomicity | 🟡 Missing |
| **Security Headers** | `helmet` installed, unused | Applied globally | 🔴 Not Applied |
| **CORS** | `origin: "*"` | Whitelist-based | 🔴 Wide Open |
| **Presence** | None | Redis-backed online status | 🟡 Missing |
| **Unread Counts** | None | Per-chat badge counts | 🟢 Missing |
| **User Search** | None | Username/phone/email search | 🟢 Missing |
| **Block/Mute** | None | Block users, mute chats | 🟢 Missing |
| **File Uploads** | multer installed, unconfigured | Type validation + size limits | 🟡 Unconfigured |
| **API Versioning** | No prefix | `/api/v1/*` | 🟢 Missing |
| **Response Format** | Inconsistent | Standardized JSON envelope | 🟡 Inconsistent |
| **Graceful Shutdown** | None | Signal handlers | 🟢 Missing |
| **Testing** | 0 tests | Jest + Supertest | 🟠 None |

---

## 🎯 Recommended Implementation Order

```
Week 1 (P0 — Security):
  ├── Socket.io JWT authentication
  ├── Fix senderId spoofing in message handler
  ├── Apply helmet middleware
  ├── Lock down CORS
  ├── Remove debug console.logs from middleware
  └── Fail on missing JWT_SECRET

Week 2 (P1 — Core Functionality):
  ├── Cursor-based pagination for messages, chats, calls
  ├── Refresh token rotation (access + refresh)
  ├── Apply rate limiters to all routes
  ├── Reduce body size limit to 1MB
  ├── Fix stale Zod validation schemas
  └── API versioning (/api/v1/)

Week 3 (P2 — Data Integrity):
  ├── Database transactions ($transaction)
  ├── Input sanitization (XSS)
  ├── Standardized API response envelope
  ├── Request ID middleware
  ├── Add database indexes
  └── File upload hardening

Week 4 (P2 — Performance):
  ├── Set up Redis + caching layer
  ├── Online presence system
  ├── Add compression + morgan
  └── Structured logging with Winston

Week 5 (P2 — Infrastructure):
  ├── BullMQ message queue
  ├── Graceful shutdown
  ├── Production health check
  └── Missing schema fields (avatar, isOnline, lastSeenAt)

Week 6 (P3 — Features & Quality):
  ├── Unread message counts
  ├── User search
  ├── Block/mute system
  ├── Batch read receipts
  ├── Testing infrastructure (Jest + Supertest)
  ├── Remove unused npm packages
  └── Complete .env.example
```
