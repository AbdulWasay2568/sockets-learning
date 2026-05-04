# Local Performance Tuning: Transports, Logging & Serialization

Since you are running on a local machine, you face unique resource contention. These optimizations focus on reducing the CPU overhead of your Node.js process so it can handle 1000+ users more efficiently.

## 1. High-Performance Logging (Pino)
`console.log` and `morgan` are **synchronous** and **blocking**. When you have 500 requests per second, the time spent writing strings to your terminal (stdout) actually slows down your API.

### How to implement:
- Install: `npm install pino pino-pretty`
- Create a logger utility and replace `morgan` in `src/index.ts`.
- **Local Tip**: Set your log level to `warn` during stress tests. Printing "GET /index 200" 40,000 times will significantly slow down your local machine.

## 2. Fast JSON Serialization
Express uses `JSON.stringify()` by default, which is slow because it has to traverse the entire object tree every time. `fast-json-stringify` uses a pre-compiled schema to "predict" the output, making it 2-3x faster.

### How to implement:
- Install: `npm install fast-json-stringify`
- Define a schema for your Message and Chat objects.
- Use it to stringify your response body manually before sending:
  ```typescript
  const stringify = fastJson({ type: 'object', properties: { ... } });
  res.send(stringify(data));
  ```

## 3. Transport Layer: HTTP/2 (Local Limitations)
HTTP/2 is designed for **Multiplexing** (sending multiple requests over one connection). On a local machine, you won't see a huge improvement because "Network Latency" is zero, but it reduces the **CPU cost** of opening thousands of TCP sockets.

### Local implementation hurdle:
HTTP/2 requires **HTTPS (TLS/SSL)** to work in browsers and k6.
- **Option A (The Reverse Proxy)**: Use **NGINX** locally. NGINX handles the HTTP/2 and SSL, then passes the traffic to your Node app over a fast local socket. This is how 99% of production apps work.
- **Option B (Native Node)**: Use the `http2` module in Node.js, but you will need to generate a self-signed certificate using OpenSSL and tell k6 to skip certificate verification:
  ```bash
  k6 run --insecure-skip-tls-verify load-test.js
  ```

## 4. The "Local Machine" Killers (Specific to you)
Since you are testing on your own PC, do these three things before your next test:

1. **Terminal Bottleneck**: Don't run the test in the VS Code terminal. Open a **standalone PowerShell/CMD** window. Rendering text in VS Code consumes a lot of GPU/CPU.
2. **Minimize Logs**: Change your `NODE_ENV` to `production` in `.env`. This stops the "dev" verbose logging.
3. **Audit Helmet/CORS**: While essential for security, `helmet()` adds about 10-12 headers to every single response. During a **pure performance test**, you can temporarily comment out `app.use(helmet())` to see the "raw" speed of your logic.

---

### Suggested Action Order:
1. **Production Mode**: `.env` -> `NODE_ENV=production` & Stop logging.
2. **JSON**: Implement `fast-json-stringify` for the `getMessages` route.
3. **Split**: Run the server in one CMD and k6 in another CMD (not inside VS Code).
