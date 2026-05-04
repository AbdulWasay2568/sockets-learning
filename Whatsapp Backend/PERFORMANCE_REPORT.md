# Performance Baseline Report

## 📊 Results Summary
- **Test Duration**: 1m 50s
- **Max Concurrent Users (VUs)**: 20
- **Total Requests**: 1,716
- **Requests Per Second (RPS)**: ~15.45 req/s
- **Success Rate**: 100% (No failed requests)

## ⏱️ Latency Metrics
- **Average Response Time**: 6.91ms
- **95th Percentile (p95)**: 14.57ms
- **Median (med)**: 4.79ms
- **Max Latency**: 192.44ms

## ✅ Thresholds
- [x] **p(95) < 500ms**: Passed (Actual: 14.57ms)
- [x] **Failure rate < 1%**: Passed (Actual: 0.00%)

## 💡 Insights
The application performs extremely well under a light load of 20 concurrent users. The overhead of Prisma and the Singular routing is negligible at this scale, with most requests completing in under 10ms.

### To push higher limits:
1. Increase `target` in [load-test.js](load-test.js) to 100 or 500.
2. Monitor CPU/RAM of the Node.js process.
3. Check for Database connection pooling limits if RPS exceeds 500+.
