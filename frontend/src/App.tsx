import { useState } from "react";
import TodoList from "./features/http/TodoList";
import DashboardStats from "./features/polling/DashboardStats";
import LongPollingChat from "./features/longPolling/LongPollingChat";
import WebSocketChat from "./features/websocket/WebSocketChat";
import NotificationStream from "./features/sse/NotificationStream";
import "./App.css";

type TabType = "http" | "polling" | "longPolling" | "websocket" | "sse";

function App() {
  const [tab, setTab] = useState<TabType>("http");

  const tabs: { id: TabType; label: string }[] = [
    { id: "http", label: "HTTP (REST)" },
    { id: "polling", label: "Polling" },
    { id: "longPolling", label: "Long Polling" },
    { id: "websocket", label: "WebSocket" },
    { id: "sse", label: "SSE" },
  ];

  return (
    <div className="app">
      <header className="app-header">
        <h1>서버 통신 방식 실습</h1>
        <p>프론트엔드에서 서버와 통신하는 다양한 방식을 체험해보세요</p>
      </header>
      <nav className="app-nav">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            className={`nav-button ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <main className="app-main">
        {tab === "http" && <TodoList />}
        {tab === "polling" && <DashboardStats />}
        {tab === "longPolling" && <LongPollingChat />}
        {tab === "websocket" && <WebSocketChat />}
        {tab === "sse" && <NotificationStream />}
      </main>
    </div>
  );
}

export default App;
