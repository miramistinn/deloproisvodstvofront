// src/pages/DashboardPage.jsx
import React, { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { apiFetch } from "../services/apiClient";
import '../styles/TaskForm.css'; 
import '../styles/Dashboard.css'; 

// Константы для API
const TASKS_API_PATH = "/api/tasks"; // Основной путь
const USERS_API_PATH = "/api/users";
const STATUSES_API_PATH = "/api/task-statuses";

// Начальные параметры фильтрации
const initialFilters = {
    dateFrom: '',
    dateTo: '',
    statusId: '', // ID статуса
    executorId: '', // ID исполнителя
};

export function DashboardPage() {
    // Вместо "stats" будем хранить список задач
    const [tasks, setTasks] = useState([]); 
    const [filters, setFilters] = useState(initialFilters);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    
    // Справочники
    const [allUsers, setAllUsers] = useState([]);
    const [allStatuses, setAllStatuses] = useState([]);

    // 1. Загрузка справочников (Users, Statuses)
    useEffect(() => {
        async function loadReferences() {
            try {
                const [usersResponse, statusesResponse] = await Promise.all([
                    apiFetch(USERS_API_PATH),
                    apiFetch(STATUSES_API_PATH)
                ]);

                const users = await usersResponse.json();
                const statuses = await statusesResponse.json();
                
                setAllUsers(users);
                setAllStatuses(statuses);
            } catch (e) {
                console.error("Reference Data Load Error:", e);
                setError("Не удалось загрузить справочные данные (пользователи/статусы).");
            }
        }
        loadReferences();
    }, []);

    // 2. Функция загрузки задач с учетом фильтров
    const loadTasks = async (currentFilters) => {
        setLoading(true);
        setError(null);
        
        // Получаем имена статусов/ID исполнителей для формирования пути
        const selectedStatus = currentFilters.statusId 
            ? allStatuses.find(s => s.status_id === Number(currentFilters.statusId))?.name
            : '';
        const selectedExecutorId = currentFilters.executorId;
        
        const queryParams = new URLSearchParams();
        let apiUrl = TASKS_API_PATH; // Базовый путь

        // --- Логика формирования URL на основе контроллеров ---
        
        if (selectedStatus && selectedExecutorId) {
            // Используем /by-status-and-executor
            apiUrl = `${TASKS_API_PATH}/by-status-and-executor`;
            queryParams.append('status', selectedStatus);
            queryParams.append('executorId', selectedExecutorId);
        } else if (selectedStatus) {
            // Используем /by-status
            apiUrl = `${TASKS_API_PATH}/by-status`;
            queryParams.append('status', selectedStatus);
        } else if (selectedExecutorId) {
            // Используем /by-executor
            apiUrl = `${TASKS_API_PATH}/by-executor/${selectedExecutorId}`;
            // ID уже в пути, только добавляем период, если нужно
        } else {
            // Если фильтров нет, предполагаем, что нужен общий список или другой API
            // Тут можно использовать /api/tasks (если он возвращает список) или оставить пустым
            // Для целей фильтрации оставим как есть, но это может быть неэффективно
            apiUrl = `${TASKS_API_PATH}`; 
        }

        // Добавляем фильтры по дате (если ваш бэкенд поддерживает их в этих путях)
        // ВАЖНО: Ваши контроллеры не имеют параметров dateFrom/dateTo. 
        // Если период нужен, бэкенд должен быть дополнен, или используем его на фронтенде
        // Сейчас просто передаем их как query params, если API будет дополнен
        if (currentFilters.dateFrom) queryParams.append('dateFrom', currentFilters.dateFrom);
        if (currentFilters.dateTo) queryParams.append('dateTo', currentFilters.dateTo);
        
        // Формируем финальный URL
        const fullUrl = `${apiUrl}?${queryParams.toString()}`;

        try {
            const response = await apiFetch(fullUrl);
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Ошибка загрузки данных: ${response.status}`);
            }
            const data = await response.json();
            
            // Если API возвращает List<Task>, то data это и есть список задач
            setTasks(data);
        } catch (e) {
            console.error("Task Load Error:", e);
            setError(`Не удалось загрузить задачи: ${e.message}`);
            setTasks([]);
        } finally {
            setLoading(false);
        }
    };
    
    // 3. Эффект для первоначальной загрузки данных (после загрузки справочников)
    useEffect(() => {
        // Загружаем задачи, как только справочники готовы
        if (allUsers.length > 0 && allStatuses.length > 0) {
            loadTasks(initialFilters);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allUsers, allStatuses]); 

    // 4. Обработчик изменения фильтров
    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        // Преобразуем ID в строку для состояния, но в число для логики, если нужно
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    // 5. Обработчик применения фильтров
    const handleApplyFilters = (e) => {
        e.preventDefault();
        loadTasks(filters);
    };

    // 6. Обработчик сброса фильтров
    const handleResetFilters = () => {
        setFilters(initialFilters);
        loadTasks(initialFilters);
    };

    // --- RENDER ---
    return (
        <>
            <Header />

            <div className="dashboard-container">
                <h1>Панель управления задачами</h1>

                {/* БЛОК ФИЛЬТРАЦИИ */}
                <form className="filters-form" onSubmit={handleApplyFilters}>
                    <h3>Фильтрация</h3>
                    
                    <div className="filters-row">
                        {/* 1. Фильтр по Периоду */}
                        <div className="filter-group">
                            <label htmlFor="dateFrom">Начало периода:</label>
                            <input
                                type="date"
                                id="dateFrom"
                                name="dateFrom"
                                className="form-control-custom"
                                value={filters.dateFrom}
                                onChange={handleFilterChange}
                            />
                        </div>
                        <div className="filter-group">
                            <label htmlFor="dateTo">Конец периода:</label>
                            <input
                                type="date"
                                id="dateTo"
                                name="dateTo"
                                className="form-control-custom"
                                value={filters.dateTo}
                                onChange={handleFilterChange}
                            />
                        </div>

                        {/* 2. Фильтр по Статусу */}
                        <div className="filter-group">
                            <label htmlFor="statusId">Статус:</label>
                            <select
                                id="statusId"
                                name="statusId"
                                className="form-control-custom"
                                value={filters.statusId}
                                onChange={handleFilterChange}
                            >
                                <option value="">Все статусы</option>
                                {allStatuses.map(s => (
                                    // Используем status_id в качестве значения
                                    <option key={s.status_id} value={s.status_id}>{s.title}</option>
                                ))}
                            </select>
                        </div>

                        {/* 3. Фильтр по Исполнителю */}
                        <div className="filter-group">
                            <label htmlFor="executorId">Исполнитель:</label>
                            <select
                                id="executorId"
                                name="executorId"
                                className="form-control-custom"
                                value={filters.executorId}
                                onChange={handleFilterChange}
                            >
                                <option value="">Все исполнители</option>
                                {allUsers.map(u => (
                                    // Используем id в качестве значения
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    
                    <div className="filter-actions">
                        <button type="submit" className="btn-primary-custom" disabled={loading}>
                            {loading ? "Загрузка..." : "Применить фильтры"}
                        </button>
                        <button type="button" className="btn-secondary-custom" onClick={handleResetFilters} disabled={loading}>
                            Сбросить
                        </button>
                    </div>
                </form>

                {/* БЛОК РЕЗУЛЬТАТОВ (ОТОБРАЖЕНИЕ КАРТОЧЕК СТАТИСТИКИ) */}
                <div className="stats-content">
                    {error && <div className="alert alert-danger">{error}</div>}
                    
                    {/* ВАЖНО: Теперь tasks - это список задач. 
                       Мы должны агрегировать данные из этого списка для отображения статистики. */}
                    
                    {tasks.length > 0 && !loading ? (
                        <div className="stats-cards-grid">
                            <StatCard title="Найдено задач" value={tasks.length} type="total" />
                            {/* Здесь должна быть логика расчета статистики из списка `tasks` */}
                            <StatCard title="В статусе 'Новый'" value={tasks.filter(t => t.status?.name === 'NEW').length} type="new" />
                            <StatCard title="В процессе" value={tasks.filter(t => t.status?.name === 'IN_PROCESS').length} type="process" />
                            <StatCard title="Завершено" value={tasks.filter(t => t.status?.name === 'COMPLETED').length} type="completed" />
                            <StatCard title="Ожидается обработка" value={tasks.filter(t => t.deadline && new Date(t.deadline) < new Date()).length} type="time" />
                        </div>
                    ) : (
                        !loading && <p>Задачи не найдены или не выбраны параметры фильтрации.</p>
                    )}
                </div>
                
                <p style={{marginTop: '30px'}}>
                    * Данные загружаются с использованием API-путей: **`{TASKS_API_PATH}/...`** (например, `/by-status`, `/by-executor`, `/by-status-and-executor`).
                </p>

            </div>
        </>
    );
}

// --- Вспомогательный компонент для карточки (остается прежним) ---
const StatCard = ({ title, value, type }) => (
    <div className={`stat-card stat-card-${type}`}>
        <div className="stat-value">{value}</div>
        <div className="stat-title">{title}</div>
    </div>
);