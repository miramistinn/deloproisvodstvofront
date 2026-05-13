// src/pages/TasksListPage.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { apiFetch } from "../services/apiClient";

const TASKS_API_PATH = "/api/tasks/getAll";

export function TasksListPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  const navigate = useNavigate();

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch(TASKS_API_PATH, { method: "GET" });
      if (!response.ok) {
        throw new Error("Ошибка загрузки поручений");
      }
      const data = await response.json();
      setTasks(data || []);
    } catch (e) {
      console.error(e);
      setError(e.message || "Ошибка загрузки поручений");
    } finally {
      setLoading(false);
    }
  }

  function handleSortChange(e) {
    setSortOrder(e.target.value);
  }

  // Кнопка перехода на создание нового поручения
  const handleNewTask = () => navigate("/tasks/new");
const handleEdit = (Id) => navigate(`/tasks/${Id}`);
  function getSortedTasks() {
    const sorted = [...tasks];
    sorted.sort((a, b) => {
      const dateA = new Date(a.registrationDate);
      const dateB = new Date(b.registrationDate);
      if (sortOrder === "oldest") return dateA - dateB;
      return dateB - dateA;
    });
    return sorted;
  }

  function handleRowClick(taskId) {
    navigate(`/tasks/${taskId}`);
  }

  const sortedTasks = getSortedTasks();

  return (
    <>
      <Header />

      <div className="container">
        <h1>Список поручений</h1>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* Панель управления: Кнопка "Новое" + Фильтр сортировки */}
        <div className="control-panel" style={{ marginBottom: 20, display: 'flex', gap: '15px', alignItems: 'center' }}>
          <button 
            className="btn btn-primary" 
            style={{ padding: '10px 20px', fontSize: '18px', flexShrink: 0 }} 
            onClick={handleNewTask}
          >
            + Новое
          </button>

          <select
            id="sortSelect"
            className="form-select"
            style={{ width: 250, height: '50px' }}
            value={sortOrder}
            onChange={handleSortChange}
          >
            <option value="newest">Самые новые</option>
            <option value="oldest">Самые старые</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'white' }}>Загрузка поручений...</p>
        ) : (
          <table className="table" id="tasksTable" style={{ color: "white" }}>
            <thead>
    <tr>
        <th>№ Поручения</th>
        <th>Заголовок</th>
        <th>Контроллер</th>
        <th>Исполнители</th>
        <th>Статус</th>
        <th>Дата регистрации</th>
        <th>Срок выполнения</th>
        
        <th></th>
    </tr>
</thead>
<tbody>
    {tasks.map((task) => (
        <tr key={task.id}>
            {/* Выводим номер из поля taskNumber (String) */}
            <td className="task-number-cell">
                {task.taskNumber}
            </td>
            
            
            <td className="task-title-cell">{task.title 
        ? (task.title.length > 50 
            ? task.title.substring(0, 50) + "..." 
            : task.title)
        : "—"}</td>
            
            {/* checker — это объект CurrentUser, берем его имя */}
            <td>{task.checker?.name || "Не назначен"}</td>

            {/* executors — это List<CurrentUser>, мапим имена через запятую */}
            <td>
                {task.executors && task.executors.length > 0
                    ? task.executors.map(e => e.name).join(", ")
                    : "Не назначены"
                }
            </td>

            {/* status — это объект TaskStatus, берем поле name (на русском) */}
            <td>
                <span className={`status-badge status-${task.status?.statusName}`}>
                    {task.status?.statusName || "Нет статуса"}
                </span>
            </td>
            <td>
                {task.submitDate ? new Date(task.submitDate).toLocaleDateString() : "—"}
            </td>
            <td>
                {task.deadline ? new Date(task.deadline).toLocaleDateString() : "—"}
            </td>
            
            
            
            <td>
                <div className="table-actions">
                    <button className="edit-icon-btn" title="Редактировать" onClick={() => handleEdit(task.id)} />  
                    {/* Если есть путь к документу, можно добавить иконку файла */}
                    {task.documentPath && <span title="Файл прикреплен">📎</span>}
                </div>
            </td>
        </tr>
    ))}
</tbody>
          </table>
        )}
      </div>
    </>
  );
}