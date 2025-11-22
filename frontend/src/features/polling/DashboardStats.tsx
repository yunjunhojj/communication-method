import { useEffect, useState } from "react";
import "./DashboardStats.css";

interface Stats {
  userCount: number;
  orderCount: number;
}

function DashboardStats() {
  const [stats, setStats] = useState<Stats>({ userCount: 0, orderCount: 0 });
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/stats");
        const data = await res.json();
        setStats(data);
        setLastUpdate(new Date());
      } catch (error) {
        console.error("통계 조회 실패:", error);
      }
    };

    // 즉시 실행
    fetchStats();

    // 5초마다 실행
    const intervalId = setInterval(fetchStats, 5000);

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="stats-container">
      <div className="stats-header">
        <h2>Polling - 대시보드 통계</h2>
        <p className="stats-description">
          5초마다 서버에 요청을 보내 통계를 업데이트합니다.
        </p>
        {lastUpdate && (
          <p className="stats-update-time">
            마지막 업데이트: {lastUpdate.toLocaleTimeString("ko-KR")}
          </p>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <div className="stat-label">사용자 수</div>
            <div className="stat-value">{stats.userCount.toLocaleString()}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-content">
            <div className="stat-label">주문 수</div>
            <div className="stat-value">{stats.orderCount.toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div className="stats-info">
        <p>💡 Polling은 정해진 간격마다 서버에 요청을 보내는 방식입니다.</p>
        <p>장점: 구현이 간단하고 HTTP만으로 해결 가능</p>
        <p>단점: 불필요한 요청이 많아 서버 부하 증가</p>
      </div>
    </div>
  );
}

export default DashboardStats;

