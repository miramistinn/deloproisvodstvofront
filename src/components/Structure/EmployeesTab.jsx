import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/apiClient";

// Константы и вспомогательные функции переезжают сюда
const USERS_API_PATH = "/api/users/getAll";

function groupEmployeesByDepartment(flatList) {
    const grouped = {};
    if (!Array.isArray(flatList)) return {};
    flatList.forEach(employee => {
        const departmentName = employee.departmentName || "Без отдела";
        if (!grouped[departmentName]) grouped[departmentName] = [];
        grouped[departmentName].push(employee);
    });
    return grouped;
}

function normalizeDepartment(department) {
    if (!department) return { id: null, name: "Без отдела" };
    if (typeof department === "string") return { id: null, name: department };
    return { id: department.id ?? null, name: department.name || "Без отдела" };
}

function normalizeRoles(roles) {
    if (!Array.isArray(roles)) return [];
    return roles.map(r => r?.role || r?.name || r?.title || "").filter(Boolean);
}

function mapCurrentUserToEmployee(user) {
    const dept = normalizeDepartment(user?.department);
    const roles = normalizeRoles(user?.roles);
    return {
        id: user?.id ?? null,
        fio: user?.name || user?.email || `ID ${user?.id ?? ""}`,
        email: user?.email || "",
        departmentName: dept.name,
        rolesDisplay: roles.length > 0 ? roles.join(", ") : "—",
        isBlocked: Boolean(user?.isBlocked)
    };
}

export function EmployeesTab({ allDepartments }) {
    const navigate = useNavigate();
    const [rawEmployees, setRawEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("ALL");

    useEffect(() => {
        loadEmployees();
    }, []);

    async function loadEmployees() {
        setLoading(true);
        try {
            const res = await apiFetch(USERS_API_PATH);
            if (res.ok) {
                const data = await res.json();
                setRawEmployees(data.map(mapCurrentUserToEmployee).filter(u => u.id !== null));
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }

    const filteredAndGrouped = useMemo(() => {
        let filtered = rawEmployees;
        if (departmentFilter === "NONE") {
            filtered = filtered.filter(e => e.departmentName === "Без отдела");
        } else if (departmentFilter !== "ALL") {
            filtered = filtered.filter(e => e.departmentName === departmentFilter);
        }
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(e => e.fio.toLowerCase().includes(q) || e.email.toLowerCase().includes(q));
        }
        return groupEmployeesByDepartment(filtered);
    }, [rawEmployees, departmentFilter, searchQuery]);

    const deptsToRender = Object.keys(filteredAndGrouped);

    if (loading) return <p>Загрузка сотрудников...</p>;

    return (
        <div>
            <div className="control-panel d-flex gap-3 mb-4">
                <button className="btn btn-primary" onClick={() => navigate("/users/new")}>+ Новый</button>
                <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Поиск по ФИО..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)} 
                />
                <select 
                    className="form-select" 
                    style={{ width: '250px' }}
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                >
                    <option value="ALL">Все отделы</option>
                    <option value="NONE">Без отдела</option>
                    {allDepartments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
            </div>

            <table className="table">
                <thead>
                    <tr>
                        <th>ФИО</th><th>Email</th><th>Роли</th><th>Заблокирован</th><th>Действия</th>
                    </tr>
                </thead>
                <tbody>
                    {deptsToRender.map(deptName => (
                        <React.Fragment key={deptName}>
                            <tr>
                                <td colSpan="5" className="table-secondary fw-bold">{deptName}</td>
                            </tr>
                            {filteredAndGrouped[deptName].map(emp => (
                                <tr key={emp.id}>
                                    <td>{emp.fio}</td>
                                    <td>{emp.email}</td>
                                    <td>{emp.rolesDisplay}</td>
                                    <td>{emp.isBlocked ? "Да" : "Нет"}</td>
                                    <td>
                                        <button className="btn btn-sm btn-outline-primary" onClick={() => navigate(`/users/${emp.id}`)}>Редактировать</button>
                                    </td>
                                </tr>
                            ))}
                        </React.Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
}