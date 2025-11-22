import { useEffect, useState, useRef } from "react";
import "./WebSocketChat.css";

interface Message {
  type: string;
  message: string;
  timestamp?: number;
}

function WebSocketChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [connectionTime, setConnectionTime] = useState<Date | null>(null);
  const [isTestSectionOpen, setIsTestSectionOpen] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const shouldReconnectRef = useRef(true);
  const isMountedRef = useRef(false);
  const messageListRef = useRef<HTMLDivElement | null>(null);

  const connect = () => {
    // 이미 연결되어 있거나 연결 중이면 새로 연결하지 않음
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket("ws://localhost:4000");

    ws.onopen = () => {
      console.log("WebSocket 연결됨");
      setIsConnected(true);
      setConnectionTime(new Date());
      reconnectAttemptsRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data: Message = JSON.parse(event.data);
        setMessages((prev) => [...prev, data]);
        setMessageCount((prev) => prev + 1);
      } catch (error) {
        console.error("메시지 파싱 에러:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket 에러:", error);
      setIsConnected(false);
    };

    ws.onclose = () => {
      console.log("WebSocket 연결 종료");
      setIsConnected(false);
      setConnectionTime(null);
      // 자동 재연결 시도 (최대 5회, shouldReconnectRef가 true일 때만)
      if (shouldReconnectRef.current && reconnectAttemptsRef.current < 5) {
        reconnectAttemptsRef.current++;
        setTimeout(connect, 3000);
      }
    };

    wsRef.current = ws;
  };

  useEffect(() => {
    // 이미 마운트되어 있으면 연결하지 않음 (StrictMode 대응)
    if (isMountedRef.current) {
      return;
    }
    isMountedRef.current = true;

    shouldReconnectRef.current = true;
    connect();

    return () => {
      shouldReconnectRef.current = false;
      isMountedRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const sendMessage = () => {
    if (!input.trim()) return;

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(input);
      setInput("");
    } else {
      alert("WebSocket이 연결되지 않았습니다.");
    }
  };

  const handleReconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    reconnectAttemptsRef.current = 0;
    setTimeout(() => {
      connect();
    }, 500);
  };

  const handleTestMessage = async () => {
    try {
      const res = await fetch("/api/websocket/test-message", {
        method: "POST",
      });
      const data = await res.json();
      alert(data.message);
    } catch (error) {
      console.error("테스트 메시지 전송 실패:", error);
      alert("테스트 메시지 전송에 실패했습니다.");
    }
  };

  const clearMessages = () => {
    setMessages([]);
    setMessageCount(0);
  };

  useEffect(() => {
    if (!messageListRef.current) return;
    messageListRef.current.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <div className="websocket-container">
      <div className="websocket-header">
        <h2>WebSocket - 실시간 채팅</h2>
        <p className="websocket-description">
          지속적인 연결을 유지하며 서버 ↔ 클라이언트 양방향 메시지 전송이
          가능합니다.
        </p>
        <div className="connection-status">
          상태:{" "}
          <span className={isConnected ? "connected" : "disconnected"}>
            {isConnected ? "연결됨" : "연결 끊김"}
          </span>
          {connectionTime && (
            <span className="connection-time">
              {" "}
              | 연결 시간: {connectionTime.toLocaleTimeString("ko-KR")}
            </span>
          )}
          <span className="message-count">
            {" "}
            | 수신 메시지: {messageCount}개
          </span>
        </div>
      </div>

      <div className="test-section">
        <div
          className="test-section-header"
          onClick={() => setIsTestSectionOpen(!isTestSectionOpen)}
        >
          <h3>🧪 테스트 도구</h3>
          <span className="test-toggle-icon">
            {isTestSectionOpen ? "▼" : "▶"}
          </span>
        </div>
        {isTestSectionOpen && (
          <>
            <div className="test-buttons">
              <button onClick={handleTestMessage} className="test-button">
                서버에서 테스트 메시지 전송
              </button>
              <button onClick={handleReconnect} className="test-button">
                재연결 테스트
              </button>
              <button onClick={clearMessages} className="test-button">
                메시지 지우기
              </button>
            </div>
            <div className="test-guide">
              <p>
                <strong>테스트 방법:</strong>
              </p>
              <ol>
                <li>
                  <strong>기본 테스트:</strong> 메시지를 입력하고 전송 버튼을
                  클릭하세요. 자신이 보낸 메시지가 채팅창에 표시됩니다.
                </li>
                <li>
                  <strong>서버 테스트 메시지:</strong> "서버에서 테스트 메시지
                  전송" 버튼을 클릭하면 서버가 모든 연결된 클라이언트에게
                  메시지를 보냅니다.
                </li>
                <li>
                  <strong>다중 클라이언트 테스트:</strong> 브라우저에서 이
                  페이지를 새 탭으로 여러 개 열어서 각각 메시지를 보내보세요.
                  모든 탭에서 메시지가 실시간으로 표시됩니다.
                </li>
                <li>
                  <strong>재연결 테스트:</strong> "재연결 테스트" 버튼을
                  클릭하여 연결이 끊어졌다가 다시 연결되는 것을 확인하세요.
                </li>
                <li>
                  <strong>연결 상태 확인:</strong> 상단의 연결 상태와 메시지
                  수를 확인하여 정상 동작을 검증하세요.
                </li>
              </ol>
            </div>
          </>
        )}
      </div>

      <div className="chat-messages" ref={messageListRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">메시지가 없습니다.</div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`chat-message ${
                msg.type === "system" ? "system-message" : ""
              }`}
            >
              {msg.type === "system" && (
                <span className="message-type">[시스템]</span>
              )}
              <div className="message-text">{msg.message}</div>
              {msg.timestamp && (
                <div className="message-time">
                  {new Date(msg.timestamp).toLocaleTimeString("ko-KR")}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="chat-input-section">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && sendMessage()}
          placeholder="메시지를 입력하세요..."
          className="chat-input"
          disabled={!isConnected}
        />
        <button
          onClick={sendMessage}
          className="chat-send-button"
          disabled={!isConnected}
        >
          전송
        </button>
      </div>

      <div className="websocket-info">
        <p>💡 WebSocket은 양방향 실시간 통신을 위한 프로토콜입니다.</p>
        <p>장점: 낮은 지연시간, 양방향 통신, 효율적인 리소스 사용</p>
        <p>단점: 서버 구현이 복잡하고 연결 관리 필요</p>
      </div>
    </div>
  );
}

export default WebSocketChat;
