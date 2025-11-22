import express from "express";
import cors from "cors";
import http from "http";
import { WebSocketServer } from "ws";

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = 4000;

/** 1. HTTP (REST) */
const todos = [
  { id: 1, title: "첫 번째 할일", completed: false },
  { id: 2, title: "두 번째 할일", completed: true },
];

app.get("/api/todos", (_, res) => res.json(todos));

app.post("/api/todos", (req, res) => {
  const newTodo = {
    id: todos.length + 1,
    title: req.body.title,
    completed: false,
  };
  todos.push(newTodo);
  res.json(newTodo);
});

app.patch("/api/todos/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    Object.assign(todo, req.body);
    res.json(todo);
  } else {
    res.status(404).json({ error: "Todo not found" });
  }
});

app.delete("/api/todos/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const index = todos.findIndex((t) => t.id === id);
  if (index !== -1) {
    todos.splice(index, 1);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Todo not found" });
  }
});

/** 2. Polling Stats */
let userCount = 10;
let orderCount = 3;

setInterval(() => {
  userCount += Math.floor(Math.random() * 12);
  orderCount += Math.floor(Math.random() * 15);
}, 5000);

app.get("/api/stats", (_, res) => res.json({ userCount, orderCount }));

/** 3. Long Polling */
let messages = [{ id: "1", text: "안녕하세요!", timestamp: Date.now() }];
const LONG_POLL_TIMEOUT_MS = 30000;
const longPollingClients = new Map();

const respondToClient = (clientId, payload) => {
  const client = longPollingClients.get(clientId);
  if (!client) {
    return;
  }

  const { res, timeoutId } = client;

  try {
    clearTimeout(timeoutId);
    res.json(payload);
  } catch (error) {
    // 클라이언트 연결이 이미 끊어진 경우 무시
    console.error("Long polling 응답 실패:", error);
  } finally {
    longPollingClients.delete(clientId);
  }
};

const enqueueClient = (res, lastId) => {
  const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const timeoutId = setTimeout(() => {
    respondToClient(clientId, { messages: [] });
  }, LONG_POLL_TIMEOUT_MS);

  longPollingClients.set(clientId, { res, lastId, timeoutId });

  return clientId;
};

const flushLongPollingClients = () => {
  longPollingClients.forEach((client, clientId) => {
    const pendingMessages = messages.filter(
      (message) => Number(message.id) > Number(client.lastId)
    );

    if (pendingMessages.length === 0) {
      return;
    }

    respondToClient(clientId, { messages: pendingMessages });
  });
};

const broadcastResetToClients = () => {
  const clientIds = Array.from(longPollingClients.keys());
  clientIds.forEach((clientId) => {
    respondToClient(clientId, { messages: [], reset: true });
  });
};

app.get("/api/chat/long-poll", (req, res) => {
  const lastId = req.query.lastId || "0";
  const newMessages = messages.filter((m) => Number(m.id) > Number(lastId));

  if (newMessages.length > 0) {
    return res.json({ messages: newMessages });
  }

  const clientId = enqueueClient(res, lastId);

  req.on("close", () => {
    const client = longPollingClients.get(clientId);
    if (!client) {
      return;
    }

    clearTimeout(client.timeoutId);
    longPollingClients.delete(clientId);
  });
});

app.post("/api/chat/message", (req, res) => {
  const id = String(messages.length + 1);
  const message = {
    id,
    text: req.body.text,
    timestamp: Date.now(),
  };
  messages.push(message);

  flushLongPollingClients();

  res.json(message);
});

// Long Polling 테스트용: 서버에서 자동으로 메시지 전송
app.post("/api/chat/test-message", (req, res) => {
  const id = String(messages.length + 1);
  const message = {
    id,
    text: `[테스트 메시지] ${new Date().toLocaleTimeString(
      "ko-KR"
    )}에 서버에서 자동 전송된 메시지입니다.`,
    timestamp: Date.now(),
  };
  messages.push(message);

  flushLongPollingClients();

  res.json({ success: true, message });
});

app.post("/api/chat/reset", (_req, res) => {
  messages = [];
  broadcastResetToClients();
  res.json({ success: true });
});

/** 4. SSE */
let sseClients = [];

app.get("/api/notifications/stream", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": "*",
  });

  const clientId = Date.now();
  sseClients.push({ id: clientId, res });

  res.write(
    `data: ${JSON.stringify({ type: "connected", message: "연결됨" })}\n\n`
  );

  req.on("close", () => {
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// 5초마다 SSE 클라이언트들에게 알림 전송
setInterval(() => {
  const msg = {
    type: "notification",
    message: `서버 시각: ${new Date().toLocaleTimeString("ko-KR")}`,
    timestamp: Date.now(),
  };
  sseClients.forEach((client) => {
    client.res.write(`data: ${JSON.stringify(msg)}\n\n`);
  });
}, 5000);

/** 5. WebSocket */
wss.on("connection", (ws) => {
  ws.send(
    JSON.stringify({
      type: "system",
      message: "WebSocket 연결이 성공했습니다!",
      timestamp: Date.now(),
    })
  );

  ws.on("message", (data) => {
    try {
      const message = data.toString();
      const broadcastMessage = {
        type: "chat",
        message,
        timestamp: Date.now(),
      };

      // 모든 연결된 클라이언트에게 브로드캐스트
      wss.clients.forEach((client) => {
        if (client.readyState === 1) {
          client.send(JSON.stringify(broadcastMessage));
        }
      });
    } catch (error) {
      console.error("WebSocket 메시지 처리 오류:", error);
    }
  });

  ws.on("error", (error) => {
    console.error("WebSocket 에러:", error);
  });

  ws.on("close", () => {
    console.log("WebSocket 연결 종료");
  });
});

// WebSocket 테스트용: 서버에서 모든 클라이언트에게 테스트 메시지 전송
app.post("/api/websocket/test-message", (req, res) => {
  const testMessage = {
    type: "test",
    message: `[테스트 메시지] ${new Date().toLocaleTimeString(
      "ko-KR"
    )}에 서버에서 자동 전송된 WebSocket 메시지입니다.`,
    timestamp: Date.now(),
  };

  let sentCount = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(testMessage));
      sentCount++;
    }
  });

  res.json({
    success: true,
    message: `테스트 메시지를 ${sentCount}명의 클라이언트에게 전송했습니다.`,
    sentCount,
  });
});

server.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT}에서 실행 중입니다.`);
});
