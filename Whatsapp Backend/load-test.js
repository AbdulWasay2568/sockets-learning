import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 1000 }, // Ramp up to 500 users
    { duration: '1m', target: 1000 },  // Stay at 500 users
    { duration: '20s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    'http_req_duration{name:GET /user/users/:userId/chats}': ['p(95)<300'],
    'http_req_duration{name:GET /chat/chats/:chatId/messages}': ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = 'http://localhost:3000'; // Adjust port if necessary

export default function () {
  // 1. Get User Chats (Common Action)
  const chatsRes = http.get(`${BASE_URL}/chat/users/1/chats`, {
    tags: { name: 'GET /user/users/:userId/chats' },
  });
  check(chatsRes, {
    'get chats status is 200': (r) => r.status === 200,
  });

  sleep(1);

  // 2. Get Messages for a specific chat
  const messagesRes = http.get(`${BASE_URL}/chat/chats/1/messages`, {
    tags: { name: 'GET /chat/chats/:chatId/messages' },
  });
  check(messagesRes, {
    'get messages status is 200': (r) => r.status === 200,
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'summary.json': JSON.stringify(data),
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
  };
}

import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
