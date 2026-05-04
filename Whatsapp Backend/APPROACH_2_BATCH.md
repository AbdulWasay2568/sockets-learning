# High-Concurrency Approach 2: Write-Behind Strategy (Memory Batching)

This document outlines the **Write-Behind Batching** strategy for handling extremely high message flow in the WhatsApp backend. 

## The Concept

Instead of writing every single message to the database as it arrives via WebSockets, messages are buffered in a memory-based structure (a `Map` or `List`) and flushed in bulk when a threshold is met.

### Core Components
1.  **Buffer**: A `Map<chatId, Message[]>` to store incoming messages.
2.  **Threshold (Count)**: 100 messages per batch.
3.  **Threshold (Time)**: 10 seconds idle timer (flush even if count < 100).
4.  **Bulk Insert**: Using Prisma's `createMany` for atomic database persistence.

---

## Implementation Logic

### 1. In-Memory Storage
We use a specialized manager to handle the lifecycle of messages before they hit Postgres.

```typescript
class MessageBatcher {
  private buffer = new Map<number, any[]>();
  private timers = new Map<number, NodeJS.Timeout>();
  private MAX_BATCH_SIZE = 100;
  private FLUSH_INTERVAL = 10000; // 10 seconds

  async addMessage(chatId: number, messageData: any) {
    if (!this.buffer.has(chatId)) {
      this.buffer.set(chatId, []);
    }

    const chatBuffer = this.buffer.get(chatId)!;
    chatBuffer.push(messageData);

    // Reset/Start the idle timer
    this.resetTimer(chatId);

    // Check if threshold reached
    if (chatBuffer.length >= this.MAX_BATCH_SIZE) {
      await this.flush(chatId);
    }
  }

  private resetTimer(chatId: number) {
    if (this.timers.has(chatId)) {
      clearTimeout(this.timers.get(chatId)!);
    }

    const timer = setTimeout(() => this.flush(chatId), this.FLUSH_INTERVAL);
    this.timers.set(chatId, timer);
  }

  private async flush(chatId: number) {
    const messages = this.buffer.get(chatId);
    if (!messages || messages.length === 0) return;

    // Clear buffer and timer immediately to prevent race conditions
    this.buffer.set(chatId, []);
    if (this.timers.has(chatId)) {
      clearTimeout(this.timers.get(chatId)!);
      this.timers.delete(chatId);
    }

    // Single DB hit for N messages
    await prisma.message.createMany({
      data: messages
    });
    
    console.log(`Successfully flushed ${messages.length} messages for chat ${chatId}`);
  }
}
```

## Pros and Cons

### ✅ Benefits (Why choose this?)
-   **Highest Throughput**: Virtually eliminates DB bottlenecks for writes.
-   **Lower Costs**: Reduces IOPS on cloud databases (RDS/DigitalOcean).
-   **Simplicity**: No external dependencies like Redis or BullMQ are strictly required (though Redis is better for distributed setups).

### ❌ Risks (The Trade-offs)
-   **Data Loss Risk**: If the server crashes, messages in the `buffer` that haven't been flushed are **permanently lost**.
-   **Memory Pressure**: In very large systems, the memory usage of the `buffer` can spike if the database slows down.
-   **Inconsistency**: A user might query `GET /messages` and not see their message for up to 10 seconds (unless you also query the memory buffer).

---

## Performance Comparison: Approach 1 vs Approach 2

| Feature | Approach 1 (Redis Queue) | Approach 2 (Batching) |
| :--- | :--- | :--- |
| **Reliability** | High (Persistence via Redis) | Low (Volatile Memory) |
| **Write Speed** | Fast | Fastest |
| **Infrastructure** | Redis + Worker needed | No extra infra needed |
| **Architecture** | Event-Driven | State-Buffered |
| **Best For** | Financial/Mission-critical data | High-velocity "Social" chats |

## Recommendation
Use **Approach 2** for non-critical chat features where speed is the primary user experience metric, and **Approach 1** if you cannot afford to lose even a single message during a server restart.
