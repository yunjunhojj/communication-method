import { useCallback, useEffect, useRef, useState } from "react";
import "./LongPollingChat.css";

interface Message {
  id: string;
  text: string;
  timestamp: number;
}

type ConnectionState = "idle" | "connecting" | "connected" | "error";

function LongPollingChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("idle");
  const [pollCount, setPollCount] = useState(0);
  const [autoRetry, setAutoRetry] = useState(true);
  const [isTestSectionOpen, setIsTestSectionOpen] = useState(false);

  const lastIdRef = useRef<string>("0");
  const pollingActiveRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messageListRef = useRef<HTMLDivElement | null>(null);

  const appendMessages = useCallback((incoming: Message[]) => {
    setMessages((prev) => {
      const merged = [...prev];
      incoming.forEach((message) => {
        const exists = merged.some((item) => item.id === message.id);
        if (!exists) {
          merged.push(message);
        }
      });
      return merged;
    });

    const lastMessage = incoming[incoming.length - 1];
    if (lastMessage) {
      lastIdRef.current = lastMessage.id;
    }
  }, []);

  const stopPolling = useCallback(() => {
    pollingActiveRef.current = false;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setConnectionState("idle");
  }, []);

  const poll = useCallback(async () => {
    if (!pollingActiveRef.current) {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setConnectionState((prev) =>
        prev === "connected" ? prev : "connecting"
      );
      setPollCount((prev) => prev + 1);

      const response = await fetch(
        `/api/chat/long-poll?lastId=${lastIdRef.current}`,
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      if (controller.signal.aborted) {
        return;
      }

      const data = await response.json();
      const newMessages: Message[] = data.messages ?? [];

      if (data.reset) {
        clearMessages();
      } else if (newMessages.length > 0) {
        appendMessages(newMessages);
      }

      setConnectionState("connected");
    } catch (error: any) {
      if (controller.signal.aborted) {
        return;
      }
      console.error("Long polling 오류:", error);
      setConnectionState("error");

      if (pollingActiveRef.current && autoRetry) {
        setTimeout(() => {
          poll();
        }, 1500);
      }
      return;
    } finally {
      abortControllerRef.current = null;
    }

    if (pollingActiveRef.current) {
      poll();
    }
  }, [appendMessages, autoRetry]);

  const startPolling = useCallback(() => {
    if (pollingActiveRef.current) {
      return;
    }
    pollingActiveRef.current = true;
    setConnectionState("connecting");
    setPollCount(0);
    poll();
  }, [poll]);

  useEffect(() => {
    startPolling();
    return () => {
      stopPolling();
    };
  }, [startPolling, stopPolling]);

  const handleSendMessage = async () => {
    const text = input.trim();
    if (!text) return;

    try {
      const res = await fetch("/api/chat/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (!res.ok) {
        throw new Error("메시지 전송 실패");
      }

      setInput("");
    } catch (error) {
      console.error("메시지 전송 실패:", error);
    }
  };

  const handleTestMessage = async () => {
    try {
      const res = await fetch("/api/chat/test-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        throw new Error("테스트 메시지 전송 실패");
      }

      // 테스트 메시지를 즉시 받기 위해 현재 요청을 취소하고 새 요청 시작
      if (pollingActiveRef.current) {
        poll();
      }
    } catch (error) {
      console.error("테스트 메시지 전송 실패:", error);
    }
  };

  const clearMessages = () => {
    setMessages([]);
    lastIdRef.current = "0";
  };

  const resetServerMessages = async () => {
    try {
      const response = await fetch("/api/chat/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("서버 메시지 초기화 실패");
      }

      clearMessages();
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (!messageListRef.current) return;
    messageListRef.current.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const statusLabel: Record<ConnectionState, string> = {
    idle: "대기 중",
    connecting: "연결 중…",
    connected: "연결됨",
    error: "에러",
  };

  return (
    <div className="long-polling-container">
      <div className="long-polling-header">
        <h2>Long Polling - 채팅</h2>
        <p className="long-polling-description">
          서버가 새 데이터가 생길 때까지 HTTP 요청을 유지했다가 응답을 반환하는
          방식입니다.
        </p>
        <div className="connection-status">
          <span className={`status-indicator status-${connectionState}`}>
            {statusLabel[connectionState]}
          </span>
          <span className="polling-stats">
            Polling 요청: {pollCount.toLocaleString()}회 | 수신 메시지:{" "}
            {messages.length.toLocaleString()}개
          </span>
        </div>
      </div>

      <div className="control-panel">
        <div className="control-buttons">
          <button onClick={startPolling} disabled={pollingActiveRef.current}>
            Polling 시작
          </button>
          <button onClick={stopPolling} disabled={!pollingActiveRef.current}>
            Polling 중지
          </button>
          <button onClick={handleTestMessage}>테스트 메시지 전송</button>
          <button onClick={resetServerMessages}>서버 메시지 초기화</button>
        </div>
        <label className="auto-retry-toggle">
          <input
            type="checkbox"
            checked={autoRetry}
            onChange={(e) => setAutoRetry(e.target.checked)}
          />
          에러 발생 시 자동 재시도
        </label>
      </div>

      <div className="test-section">
        <div
          className="test-section-header"
          onClick={() => setIsTestSectionOpen((prev) => !prev)}
        >
          <h3>🧪 테스트 가이드</h3>
          <span className="test-toggle-icon">
            {isTestSectionOpen ? "▼" : "▶"}
          </span>
        </div>
        {isTestSectionOpen && (
          <div className="test-guide">
            <ol>
              <li>
                브라우저를 여러 개 열어 동시에 메시지를 전송하면 모든 탭에서
                거의 동시에 메시지가 표시됩니다.
              </li>
              <li>
                개발자 도구 Network 탭에서 요청이 최대 30초까지 유지되는 것을
                확인할 수 있습니다.
              </li>
              <li>
                “테스트 메시지 전송” 버튼으로 서버 push 시나리오를 확인하세요.
              </li>
              <li>
                “Polling 중지”를 누르면 요청이 즉시 취소되고, “시작”을 누르면
                다시 연결됩니다.
              </li>
            </ol>
          </div>
        )}
      </div>

      <div className="chat-messages" ref={messageListRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">아직 메시지가 없습니다.</div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="chat-message">
              <div className="message-text">{msg.text}</div>
              <div className="message-time">
                {new Date(msg.timestamp).toLocaleTimeString("ko-KR")}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="chat-input-section">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
          placeholder="메시지를 입력하세요..."
          className="chat-input"
        />
        <button onClick={handleSendMessage} className="chat-send-button">
          전송
        </button>
      </div>

      <div className="long-polling-info">
        <p>💡 Long Polling은 WebSocket을 사용할 수 없는 환경에서 유용합니다.</p>
        <p>
          서버는 새 데이터가 없으면 요청을 계속 유지하고, 데이터가 생기면 즉시
          응답합니다.
        </p>
      </div>
    </div>
  );
}

export default LongPollingChat;
