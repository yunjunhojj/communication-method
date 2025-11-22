import { useEffect, useState } from "react";
import "./TodoList.css";

interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTodoTitle, setNewTodoTitle] = useState("");

  const fetchTodos = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/todos");
      const data = await res.json();
      setTodos(data);
    } catch (error) {
      console.error("할일 목록 조회 실패:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim()) return;

    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTodoTitle }),
      });
      const newTodo = await res.json();
      setTodos((prev) => [...prev, newTodo]);
      setNewTodoTitle("");
    } catch (error) {
      console.error("할일 추가 실패:", error);
    }
  };

  const handleToggleTodo = async (id: number, completed: boolean) => {
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !completed }),
      });
      const updatedTodo = await res.json();
      setTodos((prev) =>
        prev.map((todo) => (todo.id === id ? updatedTodo : todo))
      );
    } catch (error) {
      console.error("할일 수정 실패:", error);
    }
  };

  const handleDeleteTodo = async (id: number) => {
    try {
      await fetch(`/api/todos/${id}`, {
        method: "DELETE",
      });
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
    } catch (error) {
      console.error("할일 삭제 실패:", error);
    }
  };

  if (loading) {
    return <div className="todo-container">로딩 중...</div>;
  }

  return (
    <div className="todo-container">
      <div className="todo-header">
        <h2>HTTP (REST) - 할일 목록</h2>
        <p className="todo-description">
          기본적인 HTTP 요청을 사용한 CRUD 작업입니다.
        </p>
      </div>

      <div className="todo-input-section">
        <input
          type="text"
          value={newTodoTitle}
          onChange={(e) => setNewTodoTitle(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleAddTodo()}
          placeholder="새 할일을 입력하세요..."
          className="todo-input"
        />
        <button onClick={handleAddTodo} className="todo-add-button">
          추가
        </button>
      </div>

      <div className="todo-list">
        {todos.length === 0 ? (
          <div className="todo-empty">할일이 없습니다.</div>
        ) : (
          todos.map((todo) => (
            <div key={todo.id} className="todo-item">
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => handleToggleTodo(todo.id, todo.completed)}
                className="todo-checkbox"
              />
              <span
                className={`todo-title ${todo.completed ? "completed" : ""}`}
              >
                {todo.title}
              </span>
              <button
                onClick={() => handleDeleteTodo(todo.id)}
                className="todo-delete-button"
              >
                삭제
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default TodoList;

