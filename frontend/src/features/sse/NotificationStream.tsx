import { useEffect, useRef, useState } from "react";
import "./NotificationStream.css";

interface Notification {
  type: string;
  message: string;
  timestamp?: number;
}

function NotificationStream() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const notificationListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const eventSource = new EventSource("/api/notifications/stream");

    eventSource.onopen = () => {
      console.log("SSE 연결됨");
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data: Notification = JSON.parse(event.data);
        setNotifications((prev) => [...prev, data]);
      } catch (error) {
        // JSON 파싱 실패 시 텍스트로 처리
        setNotifications((prev) => [
          ...prev,
          { type: "message", message: event.data },
        ]);
      }
    };

    eventSource.onerror = (error) => {
      console.error("SSE 에러:", error);
      setIsConnected(false);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, []);

  useEffect(() => {
    if (!notificationListRef.current) return;
    notificationListRef.current.scrollTo({
      top: notificationListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [notifications]);

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <div className="sse-container">
      <div className="sse-header">
        <h2>SSE (Server-Sent Events) - 알림 스트림</h2>
        <p className="sse-description">
          서버 → 클라이언트 단방향 스트림으로, 브라우저의 EventSource 객체로
          사용합니다.
        </p>
        <div className="connection-status">
          상태:{" "}
          <span className={isConnected ? "connected" : "disconnected"}>
            {isConnected ? "연결됨" : "연결 끊김"}
          </span>
        </div>
      </div>

      <div className="notification-controls">
        <button onClick={clearNotifications} className="clear-button">
          알림 지우기
        </button>
        <span className="notification-count">
          알림 수: {notifications.length}
        </span>
      </div>

      <div className="notification-list" ref={notificationListRef}>
        {notifications.length === 0 ? (
          <div className="notification-empty">
            알림이 없습니다. 서버에서 5초마다 알림을 전송합니다.
          </div>
        ) : (
          notifications.map((notif, idx) => (
            <div
              key={idx}
              className={`notification-item ${
                notif.type === "connected" ? "connected-notification" : ""
              }`}
            >
              <div className="notification-icon">
                {notif.type === "connected" ? "🔗" : "🔔"}
              </div>
              <div className="notification-content">
                <div className="notification-message">{notif.message}</div>
                {notif.timestamp && (
                  <div className="notification-time">
                    {new Date(notif.timestamp).toLocaleTimeString("ko-KR")}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="sse-info">
        <p>💡 SSE는 서버에서 클라이언트로만 데이터를 보내는 단방향 통신입니다.</p>
        <p>장점: HTTP 기반이라 설정이 간단하고 자동 재연결 지원</p>
        <p>단점: 단방향 통신만 가능하고 텍스트 데이터만 전송 가능</p>
      </div>
    </div>
  );
}

export default NotificationStream;

