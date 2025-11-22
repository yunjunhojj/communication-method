# 프론트엔드 서버 통신 방식 실습 프로젝트

React + Node.js 기반으로 HTTP부터 실시간 스트림까지 **프론트엔드에서 사용할 수 있는 모든 서버 통신 방식을 한 번에 학습**할 수 있는 프로젝트입니다. 각 탭을 이동하며 실제 코드를 실행해보고 차이를 체감할 수 있도록 구성했습니다.

---

## 제공 기능

| 통신 방식    | 주요 데모                 | 핵심 포인트                                  |
| ------------ | ------------------------- | -------------------------------------------- |
| HTTP (REST)  | Todo CRUD                 | Fetch / Axios 패턴 비교, 상태 업데이트       |
| Polling      | 5초 간격 대시보드         | 단순 주기 요청의 장단점                      |
| Long Polling | 채팅 + 서버 메시지 초기화 | 요청 유지, 다중 탭 동기화, 에러/재시도 제어  |
| WebSocket    | 양방향 채팅               | 자동 재연결, 시스템 메시지, 테스트 툴        |
| SSE          | 알림 스트림               | EventSource, 단방향 스트림 처리, 자동 스크롤 |

---

## 실행 방법

### 1) 서버 (Express + ws + SSE)

```bash
cd server
yarn install
yarn start
```

서버는 `http://localhost:4000`에서 실행됩니다.

### 2) 프론트엔드 (Vite + React 18 + TypeScript)

```bash
cd frontend
yarn install
yarn dev
```

브라우저에서 `http://localhost:5173` 접속 후 각 탭을 살펴보세요.

---

## 서버 엔드포인트 요약

| HTTP Method           | Path                        | 설명                                |
| --------------------- | --------------------------- | ----------------------------------- |
| GET                   | `/api/todos`                | Todo 목록 조회                      |
| POST / PATCH / DELETE | `/api/todos/:id`            | Todo 추가/수정/삭제                 |
| GET                   | `/api/stats`                | Polling용 간단 통계                 |
| GET                   | `/api/chat/long-poll`       | Long Polling 구독                   |
| POST                  | `/api/chat/message`         | 채팅 메시지 전송                    |
| POST                  | `/api/chat/test-message`    | 서버에서 메시지 push                |
| POST                  | `/api/chat/reset`           | 서버 메시지 초기화 (모든 탭 동기화) |
| GET                   | `/api/notifications/stream` | SSE 스트림                          |
| WebSocket             | `ws://localhost:4000`       | 양방향 채팅                         |

Long Polling은 `Map` 기반으로 클라이언트 별 타임아웃을 관리하며, 서버 메시지를 초기화하면 `reset: true` 응답을 전송해 모든 탭이 동시에 비워집니다.

---

## 프론트엔드 구성

```
frontend/src
├── App.tsx                    # 탭 전환 네비게이션
├── features
│   ├── http/TodoList.tsx      # fetch/axios CRUD
│   ├── polling/DashboardStats.tsx
│   ├── longPolling/LongPollingChat.tsx
│   ├── websocket/WebSocketChat.tsx
│   └── sse/NotificationStream.tsx
└── index.css / App.css / ...
```

### Long Polling UI 핵심

- Polling 시작/중지 버튼, 자동 재시도 토글, 서버 메시지 초기화 버튼 제공
- 새 메시지 도착 시 자동 스크롤
- 서버 리셋 이벤트(`reset: true`)를 감지해 모든 탭에서 채팅창을 동시에 비움

### WebSocket / SSE UI

- 새 메시지 도착 시 리스트 자동 스크롤
- WebSocket 탭에는 재연결 테스트, 서버 테스트 메시지 전송, 메시지 리셋 등이 포함
- SSE 탭은 5초마다 서버 시간이 push되며 리스트를 자동으로 내립니다.

---

## 추천 테스트 시나리오

1. **두 개의 브라우저 탭**을 열고 Long Polling 탭에서 채팅 → 서버 메시지 초기화 → 두 탭이 동시에 비워지는지 확인.
2. WebSocket 탭에서 여러 브라우저로 입장해 메시지를 주고받고, “서버 테스트 메시지 전송” 버튼으로 브로드캐스트 확인.
3. SSE 탭에서 개발자 도구 Network 패널을 열어 `notifications/stream`이 지속적으로 열린 상태인지, 서버가 종료되면 자동 재연결되는지 확인.
4. Todo (HTTP) 탭에서 CRUD 작업 후 devtools network 패널에서 요청/응답 payload를 살펴보기.

---

## 기술 스택

- **서버**: Node.js, Express, ws, EventSource, CORS
- **프론트**: React 18, TypeScript, Vite, CSS Modules
- **개발 편의**: 자동 스크롤, 테스트 버튼, 상태 배지, 재연결 로직 등 실무에서 자주 필요한 UX 요소 포함

---

## 기타

- 모든 명령은 `yarn` 기반입니다.
- `.env` 없이 바로 실행 가능하며, 포트 충돌 시 `server/index.js` 혹은 `frontend/vite.config.ts`에서 포트를 수정하면 됩니다.
- 학습 목적으로 만들어진 예제이므로, 프로덕션에서는 인증/에러 핸들링/성능 최적화를 추가해야 합니다.

즐거운 실습 되세요! 🙌
