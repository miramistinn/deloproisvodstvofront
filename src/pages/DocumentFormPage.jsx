import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Header } from "../components/Header";
import { apiFetch } from "../services/apiClient";
import { attachmentService } from "../services/attachmentService";
import "../styles/TaskForm.css";

const DOC_API_PATH = "/api/documents";

export function DocumentFormPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const isCreateMode = id === "new" || location.pathname === "/documents/new";
    const currentUserId = Number(localStorage.getItem("currentUserId"));

    // Справочники
    const [types, setTypes] = useState([]);
    const [organizations, setOrganizations] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [doc, setDoc] = useState({
        documentName: "",
        description: "",
        creatorId: currentUserId,
        isControlled: false,
        documentTypeId: "",
        sheets: 0,
        organizationId: "",
        departmentId: "",
        uploadDate: ""
    });

    const [attachments, setAttachments] = useState([]);
    const [fileUploading, setFileUploading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
// В начало компонента к остальным useState
const [tasks, setTasks] = useState([]);

// Функция добавления нового пустого поручения
const addTask = () => {
    const newTask = {
        id: Date.now(), // временный id для key
        description: "",
        priority: tasks.length + 1, // Порядок по умолчанию
        executors: [], // Массив ID выбранных пользователей
        deadline: ""
    };
    setTasks([...tasks, newTask]);
};

// Удаление поручения
const removeTask = (taskId) => {
    setTasks(tasks.filter(t => t.id !== taskId).map((t, idx) => ({
        ...t,
        priority: idx + 1 // Пересчитываем порядок при удалении
    })));
};

// Изменение конкретного поля в поручении
const handleTaskChange = (taskId, field, value) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, [field]: value } : t));
};

// Сдвиг вверх/вниз (изменение порядка)
const moveTask = (index, direction) => {
    const newTasks = [...tasks];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newTasks.length) return;
    
    // Меняем местами элементы
    [newTasks[index], newTasks[targetIndex]] = [newTasks[targetIndex], newTasks[index]];
    
    // Обновляем свойство priority на основе новых индексов
    const updatedTasks = newTasks.map((t, idx) => ({ ...t, priority: idx + 1 }));
    setTasks(updatedTasks);
};
    useEffect(() => {
        loadDictionaries();
        if (!isCreateMode) {
            loadDocument();
            loadAttachments();
        }
    }, [id, isCreateMode]);

    // Унифицированная загрузка справочников через /getAll
    async function loadDictionaries() {
        try {
            const [tRes, oRes, dRes] = await Promise.all([
                apiFetch("/api/document-types/getAll"),
                apiFetch("/api/organizations/getAll"),
                apiFetch("/api/departments/getAll")
            ]);
            
            if (tRes.ok) setTypes(await tRes.json());
            if (oRes.ok) setOrganizations(await oRes.json());
            if (dRes.ok) setDepartments(await dRes.json());
        } catch (e) {
            console.error("Ошибка загрузки справочников:", e);
        }
    }

    async function loadDocument() {
        setLoading(true);
        try {
            const res = await apiFetch(`${DOC_API_PATH}/${id}`);
            if (!res.ok) throw new Error("Документ не найден");
            const data = await res.json();
            
            setDoc({
                ...data,
                documentTypeId: data.documentType?.id || "",
                organizationId: data.organization?.id || "",
                departmentId: data.department?.id || "",
                creatorId: data.creator?.id || currentUserId,
                uploadDate: data.uploadDate ? new Date(data.uploadDate).toLocaleString() : ""
            });
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }

    async function loadAttachments() {
        try {
            const data = await attachmentService.getList(id, "DOCUMENT");
            setAttachments(data);
        } catch (e) {
            console.error(e);
        }
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setDoc(prev => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file || isCreateMode) return;

        setFileUploading(true);
        try {
            await attachmentService.upload(file, id, "DOCUMENT");
            await loadAttachments();
        } catch (e) {
            setError("Ошибка загрузки: " + e.message);
        } finally {
            setFileUploading(false);
            e.target.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);

        // Приведение типов для бэкенда (Long в Java)
        const finalDto = {
            documentName: doc.documentName,
            description: doc.description,
            creatorId: Number(doc.creatorId),
            isControlled: !!doc.isControlled,
            documentTypeId: Number(doc.documentTypeId),
            sheets: Number(doc.sheets) || 0,
            organizationId: doc.organizationId ? Number(doc.organizationId) : null,
            departmentId: doc.departmentId ? Number(doc.departmentId) : null,
            tasks: tasks.map(t => ({
            description: t.description,
            priority: t.priority,
            deadline: t.deadline,
            executorIds: t.executors // Если бэкенд ждет список ID
        }))
        };
            console.log("Sending finalDto to server:", JSON.stringify(finalDto, null, 2));

        try {
            
            const url = isCreateMode ? `${DOC_API_PATH}/create` : `${DOC_API_PATH}/${id}`;
            const method = isCreateMode ? "POST" : "PUT";

            const response = await apiFetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(finalDto)
            });

            if (!response.ok) throw new Error("Ошибка при сохранении документа");
            navigate("/documents");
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
                <h1>{isCreateMode ? "Регистрация документа" : `Документ №${id}`}</h1>

                {error && <div className="alert alert-danger">{error}</div>}

                <div className="form-section">
                    <div className="form-group-custom">
                        <label>Наименование документа</label>
                        <input 
                            type="text" 
                            name="documentName" 
                            className="form-control-custom" 
                            value={doc.documentName} 
                            onChange={handleChange} 
                            required 
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group-custom">
                            <label>Тип документа</label>
                            <select 
                                name="documentTypeId" 
                                className="form-control-custom" 
                                value={doc.documentTypeId} 
                                onChange={handleChange} 
                                required
                            >
                                <option value="">Выберите тип...</option>
                                {types.map(t => <option key={t.id} value={t.id}>{t.typeName}</option>)}
                            </select>
                        </div>
                        <div className="form-group-custom">
                            <label>Количество листов</label>
                            <input 
                                type="number" 
                                name="sheets" 
                                className="form-control-custom" 
                                value={doc.sheets} 
                                onChange={handleChange} 
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group-custom">
                            <label>Организация</label>
                            <select 
                                name="organizationId" 
                                className="form-control-custom" 
                                value={doc.organizationId} 
                                onChange={handleChange}
                            >
                                <option value="">Не указана</option>
                                {organizations.map(o => <option key={o.id} value={o.id}>{o.organizationName}</option>)}
                            </select>
                        </div>
                        <div className="form-group-custom">
                            <label>Подразделение (Отдел)</label>
                            <select 
                                name="departmentId" 
                                className="form-control-custom" 
                                value={doc.departmentId} 
                                onChange={handleChange}
                            >
                                <option value="">Не указано</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        </div>
                    </div>

                    {!isCreateMode && doc.uploadDate && (
                        <div className="form-group-custom">
                            <label>Дата регистрации в системе</label>
                            <input type="text" className="form-control-custom form-control-readonly" value={doc.uploadDate} readOnly />
                        </div>
                    )}

                    <div className="form-group-custom checkbox-group">
                        <label className="checkbox-label">
                            <input 
                                type="checkbox" 
                                name="isControlled" 
                                checked={doc.isControlled} 
                                onChange={handleChange} 
                            />
                            На контроль
                        </label>
                    </div>

                    <div className="form-group-custom">
                        <label>Содержание</label>
                        <textarea 
                            name="description" 
                            className="form-control-custom" 
                            rows="3" 
                            value={doc.description} 
                            onChange={handleChange} 
                        />
                    </div>
                </div>
                
                <div className="form-section">
                    <h3>Электронные образы (сканы)</h3>
                    <div className="attachments-list">
                        {attachments.length > 0 ? (
                            attachments.map(file => (
                                <div key={file.id} className="attachment-item">
                                    <span className="file-info">{file.fileName}</span>
                                    <button type="button" className="btn-link" onClick={() => attachmentService.download(file.id, file.fileName)}>
                                        Скачать
                                    </button>
                                </div>
                            ))
                        ) : <p className="text-muted">Файлы не прикреплены</p>}
                    </div>

                    <div className="file-upload-wrapper">
                        <label className={`btn-secondary-custom ${isCreateMode ? 'disabled' : ''}`}>
                            {fileUploading ? "Загрузка..." : "+ Прикрепить файл"}
                            <input type="file" onChange={handleFileChange} style={{ display: 'none' }} disabled={isCreateMode || fileUploading} />
                        </label>
                        {isCreateMode && <small className="help-text" style={{display: 'block', marginTop: '5px'}}>Загрузка файлов станет доступна после регистрации</small>}
                    </div>
                </div>

                <div className="submit-area">
                    <button type="submit" className="btn-primary-custom" disabled={submitting}>
                        {submitting ? "Обработка..." : (isCreateMode ? "Зарегистрировать" : "Сохранить изменения")}
                    </button>
                    <button type="button" className="btn-secondary-custom" onClick={() => navigate(-1)}>Отмена</button>
                </div>
            </form>
        </div>
    );
}