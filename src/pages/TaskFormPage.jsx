import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Header } from "../components/Header";
import { apiFetch } from "../services/apiClient";
import "../styles/TaskForm.css";
import { attachmentService } from "../services/attachmentService";

const TASK_API_PATH = "/api/tasks";
const USERS_API_PATH = "/api/users/getAllNonBlockedUsers";

export function TaskFormPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const isCreateMode = id === "new" || location.pathname === "/tasks/new";
    const currentUserId = Number(localStorage.getItem("currentUserId"));

    // Состояния данных
    const [users, setUsers] = useState([]);
    const [task, setTask] = useState({
        title: "",
        content: "",
        taskNumber: "",
        creatorId: currentUserId,
        checkerId: null,
        submitDate: new Date().toISOString().split('T')[0],
        deadline: "",
        status: "CREATED",
        executorIds: []
    });

    const [attachments, setAttachments] = useState([]);
    const [fileUploading, setFileUploading] = useState(false);

    // Состояния интерфейса
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Состояния поиска и модалок
    const [isCheckerPickerOpen, setIsCheckerPickerOpen] = useState(false);
    const [isExecutorPickerOpen, setIsExecutorPickerOpen] = useState(false);
    const [checkerSearchQuery, setCheckerSearchQuery] = useState("");
    const [executorSearchQuery, setExecutorSearchQuery] = useState("");

    useEffect(() => {
        loadData();
        if (!isCreateMode) {
            loadAttachments();
        }
    }, [id, isCreateMode]);

    async function loadAttachments() {
        try {
            const data = await attachmentService.getList(id, "TASK");
            setAttachments(data);
        } catch (e) {
            console.error(e.message);
        }
    }

    async function loadData() {
    setLoading(true);
    try {
        const usersRes = await apiFetch(USERS_API_PATH);
        let usersData = [];
        if (usersRes.ok) {
            usersData = await usersRes.json();
            setUsers(usersData);
        }

        if (!isCreateMode) {
            const taskRes = await apiFetch(`${TASK_API_PATH}/${id}`);
            if (!taskRes.ok) throw new Error("Поручение не найдено");
            
            const data = await taskRes.json();
            
            // Важный момент: мапим данные из объектов в ID
            setTask({
                ...data,
                // Если бэкенд прислал объект checker, берем его id
                checkerId: data.checker ? data.checker.id : null,
                
                // Если бэкенд прислал массив объектов executors, превращаем его в массив ID
                executorIds: data.executors ? data.executors.map(e => e.id) : [],
                
                // Если статус это объект, берем его имя для отображения в ReadOnly поле
                status: data.status?.name || "Новое",
                
                submitDate: data.submitDate ? data.submitDate.split('T')[0] : "",
                deadline: data.deadline ? data.deadline.split('T')[0] : ""
            });
        }
    } catch (e) {
        setError(e.message);
    } finally {
        setLoading(false);
    }
}

const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (isCreateMode) {
            alert("Сначала сохраните задачу, чтобы прикрепить к ней файлы");
            return;
        }

        setFileUploading(true);
        try {
            await attachmentService.upload(file, id, "TASK");
            await loadAttachments(); // Обновляем список
        } catch (e) {
            setError("Ошибка загрузки файла: " + e.message);
        } finally {
            setFileUploading(false);
            e.target.value = ""; // Сбрасываем input
        }
    };

    // Универсальная функция фильтрации и группировки пользователей
    const getGroupedUsers = (query) => {
        const lowerQuery = query.toLowerCase();
        const filtered = users.filter(u => 
            u.name?.toLowerCase().includes(lowerQuery) || 
            u.department?.name?.toLowerCase().includes(lowerQuery)
        );

        return filtered.reduce((acc, user) => {
            const deptName = user.department?.name || "Без отдела";
            if (!acc[deptName]) acc[deptName] = [];
            acc[deptName].push(user);
            return acc;
        }, {});
    };

    const groupedCheckers = useMemo(() => getGroupedUsers(checkerSearchQuery), [users, checkerSearchQuery]);
    const groupedExecutors = useMemo(() => getGroupedUsers(executorSearchQuery), [users, executorSearchQuery]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setTask(prev => ({ ...prev, [name]: value }));
    };

    const handleExecutorToggle = (userId) => {
        setTask(prev => {
            const isSelected = prev.executorIds.includes(userId);
            return {
                ...prev,
                executorIds: isSelected 
                    ? prev.executorIds.filter(id => id !== userId)
                    : [...prev.executorIds, userId]
            };
        });
    };

    const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    // Формируем объект, строго соответствующий Java TaskDto
    const finalDto = {
        title: task.title,
        content: task.content,
        taskNumber: task.taskNumber || null, // String
        
        // Преобразуем в числа (Long в Java), если они пришли из формы как строки
        creatorId: task.creatorId ? Number(task.creatorId) : null,
        checkerId: task.checkerId ? Number(task.checkerId) : null,

        // Даты (LocalDate в Java принимает формат YYYY-MM-DD)
        submitDate: task.submitDate, 
        deadline: task.deadline,

        status: "Новое", 

        // Массив Long
        executorIds: task.executorIds.map(id => Number(id))
    };

    // Вывод в консоль перед отправкой
    console.log("Sending finalDto to server:", JSON.stringify(finalDto, null, 2));

    try {
        const url = isCreateMode ? `${TASK_API_PATH}/create` : `${TASK_API_PATH}/${id}`;
        const method = isCreateMode ? "POST" : "PUT";

        const response = await apiFetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(finalDto)
        });

        if (!response.ok) throw new Error("Ошибка при сохранении поручения");
        navigate("/tasks");
    } catch (e) {
        setError(e.message);
    } finally {
        setSubmitting(false);
    }
};

    if (loading) return <><Header /><div className="container">Загрузка...</div></>;

    return (
        <div className="task-form-container">
            <Header />
            <form onSubmit={handleSubmit} className="task-form">
                <h1>{isCreateMode ? "Новое поручение" : `Редактирование №${task.taskNumber}`}</h1>

                {error && <div className="alert alert-danger">{error}</div>}

                <div className="form-section">
                    <div className="form-group-custom">
                        <label>Заголовок</label>
                        <input type="text" name="title" className="form-control-custom" value={task.title} onChange={handleChange} required />
                    </div>

                    <div className="form-row">
                        <div className="form-group-custom">
                            <label>Номер поручения (Только чтение)</label>
                            <input type="text" className="form-control-custom form-control-readonly" value={task.taskNumber || "Авто"} readOnly />
                        </div>
                        <div className="form-group-custom">
                            <label>Статус (Только чтение)</label>
                            <input type="text" className="form-control-custom form-control-readonly" value={task.status} readOnly />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group-custom">
                            <label>Дата постановки</label>
                            <input type="date" name="submitDate" className="form-control-custom" value={task.submitDate} onChange={handleChange} required />
                        </div>
                        <div className="form-group-custom">
                            <label>Дедлайн</label>
                            <input type="date" name="deadline" className="form-control-custom" value={task.deadline} onChange={handleChange} required />
                        </div>
                    </div>

                    {/* КОНТРОЛЛЕР */}
                    <div className="form-group-custom">
                        <label>Контроллер</label>
                        <div className="picker-inline-wrapper">
                            <div className="multi-select-executors flex-grow">
                                {task.checkerId ? (
    <span className="executor-tag">
        {/* Приводим к Number для надежности сравнения */}
        {users.find(u => Number(u.id) === Number(task.checkerId))?.name || "Загрузка..."}
        <button type="button" className="executor-tag-remove" onClick={() => setTask(p => ({...p, checkerId: null}))}>×</button>
    </span>
) : (
    <span className="executor-placeholder">Контроллер не выбран</span>
)}
                            </div>
                            <button type="button" className="executor-add-btn" onClick={() => setIsCheckerPickerOpen(!isCheckerPickerOpen)}>+</button>
                        </div>
                        {isCheckerPickerOpen && (
                            <div className="executor-picker-panel">
                                <input type="text" className="form-control-custom" placeholder="Поиск контроллера..." value={checkerSearchQuery} onChange={e => setCheckerSearchQuery(e.target.value)} />
                                <div className="executor-picker-list">
                                    {Object.entries(groupedCheckers).map(([dept, deptUsers]) => (
                                        <div key={dept} className="executor-department-group">
                                            <div className="executor-department-title">{dept}</div>
                                            {deptUsers.map(u => (
                                                <button key={u.id} type="button" className={`executor-user-option ${task.checkerId === u.id ? "selected" : ""}`} 
                                                    onClick={() => { setTask(p => ({...p, checkerId: u.id})); setIsCheckerPickerOpen(false); }}>
                                                    {u.name}
                                                </button>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ИСПОЛНИТЕЛИ */}
                    <div className="form-group-custom">
                        <label>Исполнители</label>
                        <div className="picker-inline-wrapper">
                            <div className="multi-select-executors flex-grow">
                                {task.executorIds && task.executorIds.length > 0 ? (
    task.executorIds.map(execId => (
        <span key={execId} className="executor-tag">
            {/* Ищем пользователя в списке всех загруженных юзеров */}
            {users.find(u => Number(u.id) === Number(execId))?.name || `ID: ${execId}`}
            <button type="button" className="executor-tag-remove" onClick={() => handleExecutorToggle(execId)}>×</button>
        </span>
    ))
) : (
    <span className="executor-placeholder">Исполнители не выбраны</span>
)}
                            </div>
                            <button type="button" className="executor-add-btn" onClick={() => setIsExecutorPickerOpen(!isExecutorPickerOpen)}>+</button>
                        </div>
                        {isExecutorPickerOpen && (
                            <div className="executor-picker-panel">
                                <input type="text" className="form-control-custom" placeholder="Поиск исполнителей..." value={executorSearchQuery} onChange={e => setExecutorSearchQuery(e.target.value)} />
                                <div className="executor-picker-list">
                                    {Object.entries(groupedExecutors).map(([dept, deptUsers]) => (
                                        <div key={dept} className="executor-department-group">
                                            <div className="executor-department-title">{dept}</div>
                                            {deptUsers.map(u => (
                                                <button key={u.id} type="button" className={`executor-user-option ${task.executorIds.includes(u.id) ? "selected" : ""}`}
                                                    onClick={() => handleExecutorToggle(u.id)}>
                                                    <span>{u.name}</span>
                                                    <span>{task.executorIds.includes(u.id) ? "✓" : ""}</span>
                                                </button>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="form-group-custom">
                        <label>Содержание поручения</label>
                        <textarea name="content" className="form-control-custom" rows="5" value={task.content} onChange={handleChange} required />
                    </div>
                </div>

                {/* СЕКЦИЯ ФАЙЛОВ */}
                <div className="form-section">
                    <h3>Прикрепленные документы</h3>
                    
                    <div className="attachments-list">
                        {attachments.length > 0 ? (
                            attachments.map(file => (
                                <div key={file.id} className="attachment-item">
                                    <span className="file-info">
                                        {file.fileName} ({(file.fileSize / 1024).toFixed(1)} KB)
                                    </span>
                                    <button 
                                        type="button" 
                                        className="btn-link"
                                        onClick={() => attachmentService.download(file.id, file.fileName)}
                                    >
                                        Скачать
                                    </button>
                                </div>
                            ))
                        ) : (
                            <p className="text-muted">Файлов пока нет</p>
                        )}
                    </div>

                    <div className="file-upload-wrapper">
                        <label className={`btn-secondary-custom ${isCreateMode ? 'disabled' : ''}`}>
                            {fileUploading ? "Загрузка..." : "+ Добавить файл"}
                            <input 
                                type="file" 
                                onChange={handleFileChange} 
                                style={{ display: 'none' }} 
                                disabled={isCreateMode || fileUploading}
                            />
                        </label>
                        {isCreateMode && (
                            <small className="help-text">Загрузка файлов доступна после создания задачи</small>
                        )}
                    </div>
                </div>

     

                <div className="submit-area">
                    <button type="submit" className="btn-primary-custom" disabled={submitting}>
                        {submitting ? "Сохранение..." : (isCreateMode ? "Создать задачу" : "Обновить")}
                    </button>
                    <button type="button" className="btn-secondary-custom" onClick={() => navigate(-1)}>Отмена</button>
                </div>
            </form>
        </div>
    );
}