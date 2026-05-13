import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { apiFetch } from "../services/apiClient";
import '../styles/CompanyStructure.css';

const USERS_API_PATH = "/api/users/getAll";
const DEPARTMENTS_API_PATH = "/api/departments/getAll"; // Путь к справочнику отделов

function groupEmployeesByDepartment(flatList) {
    const grouped = {};
    if (!Array.isArray(flatList)) return {};

    flatList.forEach(employee => {
        const departmentName = employee.departmentName || "Без отдела";
        if (!grouped[departmentName]) {
            grouped[departmentName] = [];
        }
        grouped[departmentName].push(employee);
    });
    return grouped;
}

function normalizeDepartment(department) {
    if (!department) return { id: null, name: "Без отдела" };
    if (typeof department === "string") return { id: null, name: department };
    return {
        id: department.id ?? null,
        name: department.name || "Без отдела",
    };
}

function normalizeRoles(roles) {
    if (!Array.isArray(roles)) return [];
    return roles
        .map((role) => role?.role || role?.name || role?.title || role?.code || "")
        .filter(Boolean);
}

function mapCurrentUserToEmployee(user) {
    const department = normalizeDepartment(user?.department);
    const roles = normalizeRoles(user?.roles);
    return {
        id: user?.id ?? null,
        fio: user?.name || user?.email || `ID ${user?.id ?? ""}`,
        email: user?.email || "",
        phone: user?.phone || "",
        birthDate: user?.birthDate || "",
        isBlocked: Boolean(user?.isBlocked),
        isNew: Boolean(user?.isNew),
        departmentId: department.id,
        departmentName: department.name,
        roles,
        rolesDisplay: roles.length > 0 ? roles.join(", ") : "—",
    };
}

export function CompanyStructurePage() {
    const navigate = useNavigate();
    const [rawEmployees, setRawEmployees] = useState([]);
    const [allDeptsFromApi, setAllDeptsFromApi] = useState([]); // Справочник всех отделов
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [departmentFilter, setDepartmentFilter] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");

    // Формируем список для выпадающего списка (Select)
    const filterOptions = useMemo(() => {
        // Базовые опции
        const options = [
            { id: "ALL", name: "Все отделы" },
            { id: "NONE", name: "Без отдела" }
        ];

        // Добавляем отделы, полученные из API
        allDeptsFromApi.forEach(dept => {
            options.push({ id: String(dept.name), name: dept.name });
        });

        return options;
    }, [allDeptsFromApi]);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        setError(null);

        try {
            // Параллельная загрузка сотрудников и отделов
            const [usersRes, deptsRes] = await Promise.all([
                apiFetch(USERS_API_PATH, { method: "GET" }),
                apiFetch(DEPARTMENTS_API_PATH, { method: "GET" })
            ]);

            if (!usersRes.ok) throw new Error("Ошибка загрузки сотрудников");
            
            const usersData = await usersRes.json();
            const normalizedUsers = Array.isArray(usersData)
                ? usersData.map(mapCurrentUserToEmployee).filter((u) => u.id !== null)
                : [];
            setRawEmployees(normalizedUsers);

            if (deptsRes.ok) {
                const deptsData = await deptsRes.json();
                setAllDeptsFromApi(Array.isArray(deptsData) ? deptsData : []);
            }
        } catch (e) {
            console.error(e);
            setError(e.message || "Не удалось загрузить данные.");
        } finally {
            setLoading(false);
        }
    }

    const handleEdit = (employeeId) => navigate(`/users/${employeeId}`);
    const handleNew = () => navigate("/users/new");

    const filteredAndGroupedEmployees = useMemo(() => {
        let filtered = rawEmployees;

        // 1. Фильтрация по отделу
        if (departmentFilter === "NONE") {
            filtered = filtered.filter(e => e.departmentName === "Без отдела");
        } else if (departmentFilter !== "ALL") {
            filtered = filtered.filter(e => e.departmentName === departmentFilter);
        }

        // 2. Поиск
        if (searchQuery) {
            const query = searchQuery.toLowerCase();    
            filtered = filtered.filter(e => 
                (e.fio && e.fio.toLowerCase().includes(query)) ||
                (e.email && e.email.toLowerCase().includes(query))
            );
        }

        return groupEmployeesByDepartment(filtered);
    }, [rawEmployees, departmentFilter, searchQuery]);

    const departmentsToRender = Object.keys(filteredAndGroupedEmployees);

    return (
        <>
            <Header />
            <div className="container">
                <h1>Структура компании</h1>
                
                {error && <div className="alert alert-danger">{error}</div>}

                <div className="control-panel" style={{ marginBottom: 20, display: 'flex', gap: '15px', alignItems: 'center' }}>
                    <button className="btn btn-primary" style={{ padding: '15px 20px', fontSize: '18px', flexShrink: 0 }} onClick={handleNew}>
                        + Новый
                    </button>

                    <input
                        type="text"
                        className="form-control"
                        placeholder="Поиск по ФИО..."
                        style={{ flexGrow: 1, height: '50px' }}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />

                    <select
                        className="form-select"
                        style={{ width: 250, height: '50px', flexShrink: 0 }}
                        value={departmentFilter}
                        onChange={(e) => setDepartmentFilter(e.target.value)}
                    >
                        {filterOptions.map(opt => (
                            <option key={opt.id} value={opt.id}>
                                {opt.name}
                            </option>
                        ))}
                    </select>
                </div>

                {loading ? (
                    <p style={{ color: 'black' }}>Загрузка структуры...</p>
                ) : (
                    <table className="table" style={{ color: 'black' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #333' }}>
                                <th>ФИО</th><th>Email</th><th>Отдел</th>
                                <th>Роли</th><th>Заблокирован</th><th>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departmentsToRender.length > 0 ? (
                                departmentsToRender.map((deptName) => (
                                    <React.Fragment key={deptName}>
                                        <tr>
                                            <td colSpan="6" style={{ fontWeight: 'bold', backgroundColor: '#f0f0f0', padding: '10px 15px', color: '#333' }}>
                                                {deptName}
                                            </td>
                                        </tr>
                                        {filteredAndGroupedEmployees[deptName].map((employee) => (
                                            <tr key={employee.id} style={{ borderBottom: '1px solid #ddd' }}>
                                                <td>{employee.fio}</td>
                                                <td>{employee.email}</td>
                                                <td>{employee.departmentName}</td>
                                                <td>{employee.rolesDisplay}</td>
                                                <td>{employee.isBlocked ? "Да" : "Нет"}</td>
                                                <td>
                                                    <button className="edit-icon-btn" title="Редактировать" onClick={() => handleEdit(employee.id)} />
                                                </td>
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="text-center">Сотрудники не найдены.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );
}