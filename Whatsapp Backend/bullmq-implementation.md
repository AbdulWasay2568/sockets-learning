# BullMQ Integration Plan for Real-time Messaging

To achieve high-performance messaging by offloading database writes, we need to transition from synchronous database inserts to asynchronous queue-based inserts.

Here is the step-by-step guide with code on what you need to modify.

## 1. Install Required Packages
First, install `bullmq` and `ioredis` (BullMQ requires standard Redis, and `ioredis` is the recommended client).

```bash
npm install bullmq ioredis
npm install -D @types/ioredis
```

## 2. Setup Redis and Queue Configuration
Create a new file `src/config/queue.config.ts` to instantiate your Redis connection and the Message Queue.

```typescript
// src/config/queue.config.ts
import { Queue } from 'bullmq';
import Redis from 'ioredis';

// Connect to your Redis instance
export const redisConnection = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

// Create the Queue
export const messageQueue = new Queue('messageQueue', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: true, // Don't keep successful jobs in memory
    attempts: 3,            // Retry 3 times if DB fails
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
});
```

## 3. Modify the Socket Handler (`src/socket/handlers/message.handler.ts`)
Currently, your handler awaits `messageService.createMessage` which blocks on a Prisma/DB call. We need to modify this to only write to the Redis cache (for instant retrieval) and push to BullMQ.

```typescript
// src/socket/handlers/message.handler.ts
import { Socket, Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid'; // Use UUIDs for temporary message IDs
import { messageQueue, redisConnection } from '../../config/queue.config';
import { CreateMessageDto } from '../../api/interfaces/message.interface';

export const handleMessageEvents = (socket: Socket, io: Server) => {
  // ... other events ...

  socket.on('send_message', async (data: Omit<CreateMessageDto, 'senderId'>) => {
    try {
      // 1. Generate a temporary ID instantly
      const tempId = uuidv4();
      const timestamp = new Date().toISOString();

      // 2. Construct the message object to broadcast instantly
      const pendingMessage = {
        id: tempId, // Temporary ID until DB assigns one (if using auto-increment)
        chatId: data.chatId,
        senderId: socket.data.userId,
        content: data.content,
        fileUrl: data.fileUrl,
        messageType: data.messageType,
        parentMessageId: data.parentMessageId,
        status: 'Sent', 
        createdAt: timestamp,
        isPending: true // Optional flag for frontend UI to show a clock/tick
      };

      // 3. Cache the message in Redis (e.g., adding to a list for this chat)
      // This allows GET /messages to fetch recent ones without waiting for the DB
      await redisConnection.lpush(`chat:${data.chatId}:messages`, JSON.stringify(pendingMessage));
      // Optional: keep only the last 100 messages in cache
      await redisConnection.ltrim(`chat:${data.chatId}:messages`, 0, 99); 

      // 4. Add the job to BullMQ for the background worker to process
      await messageQueue.add('save_message', pendingMessage);

      // 5. Broadcast immediately to all participants
      io.to(`chat_${data.chatId}`).emit('new_message', pendingMessage);

    } catch (error: any) {
      console.error(`Message error for user ${socket.data.userId}:`, error.message);
      socket.emit('message_error', { error: error.message || 'Failed to send message' });
    }
  });
};
```

## 4. Create the BullMQ Worker to process DB Writes
Create a new file `src/workers/message.worker.ts`. This worker listens to the queue and writes to the DB. You can customize this to process messages one-by-one, or use BullMQ's batching features to do `prisma.message.createMany`.

```typescript
// src/workers/message.worker.ts
import { Worker, Job } from 'bullmq';
import { redisConnection } from '../config/queue.config';
import { prisma } from '../prisma/prisma.client';
import { MessageStatus } from '../api/interfaces/enum.interface';

export const messageWorker = new Worker(
  'messageQueue',
  async (job: Job) => {
    const data = job.data;

    console.log(`Processing message ${data.id} for chat ${data.chatId}`);

    // NOTE: Depending on your exact Prisma schema, mapping the temp ID might be needed
    // If Prisma uses Int auto-increment, Prisma will generate a NEW id here.
    const savedMessage = await prisma.message.create({
      data: {
        chatId: data.chatId,
        senderId: data.senderId,
        content: data.content,
        fileUrl: data.fileUrl,
        messageType: data.messageType,
        status: MessageStatus.Sent,
        parentMessageId: data.parentMessageId,
        // Assuming your schema allows setting createdAt manually, or let DB handle it
      },
    });

    // Update chat's lastMessage
    await prisma.chat.update({
      where: { id: data.chatId },
      data: { lastMessageId: savedMessage.id },
    });

    // Optional: After successful save, socket.io could emit a 'message_saved' event 
    // to map the `tempId` to the real `savedMessage.id` on the client side.

    return savedMessage;
  },
  { connection: redisConnection }
);

messageWorker.on('completed', (job) => {
  console.log(`Job with id ${job.id} has been completed`);
});

messageWorker.on('failed', (job, err) => {
  console.log(`Job with id ${job?.id} has failed with ${err.message}`);
});
```

*Don't forget to import and initialize this worker somewhere in your main `server.ts` or `index.ts` so it runs alongside your app.*

## 5. (Refactor) Update `message.service.ts` Read Logic
Since new messages are now sitting in Redis before hitting the DB, your `getChatMessages` service needs to check Redis first, then fallback/append from PostgreSQL.

```typescript
// In src/api/services/message.service.ts

export const getChatMessages = async (chatId: number, cursor?: number, take: number = 50) => {
  // ... check chat exists ...

  // 1. GET FROM CACHE FIRST
  const cachedMessagesRaw = await redisConnection.lrange(`chat:${chatId}:messages`, 0, take - 1);
  const cachedMessages = cachedMessagesRaw.map(msg => JSON.parse(msg));

  // 2. GET FROM DB (ignoring messages we just pulled from cache if needed)
  const dbMessages = await prisma.message.findMany({
    where: { chatId, isDeleted: false },
    orderBy: { createdAt: 'desc' },
    // ... pagination logic ...
  });

  // 3. Merge and return (taking care to deduplicate if the worker just saved them!)
  // ...
};
```

### Summary of Changes Sequence:
1. `src/config/queue.config.ts` (New file)
2. `src/workers/message.worker.ts` (New file)
3. `src/socket/handlers/message.handler.ts` (Modify `send_message` event)
4. `src/api/services/message.service.ts` (Modify `getChatMessages` to read from cache)
5. Main entrypoint (`server.ts` or similar) to initialize the Worker.
