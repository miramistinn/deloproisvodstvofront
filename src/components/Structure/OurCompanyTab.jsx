import React, { useState, useEffect } from "react";
import { apiFetch } from "../../services/apiClient";

export function OurCompanyTab() {
    const [companyInfo, setCompanyInfo] = useState({ name: "", address: "", tin: "" });
    const [departments, setDepartments] = useState([]);

    // Логика загрузки данных (GET /api/my-organization)
    // Логика сохранения (POST /api/departments)

    return (
        <div className="our-company-section">
            <h3>Реквизиты организации</h3>
            <div className="row mb-4">
                <div className="col-md-6">
                    <label className="form-label">Название</label>
                    <input type="text" className="form-control" value={companyInfo.name} />
                </div>
                <div className="col-md-6">
                    <label className="form-label">Юридический адрес</label>
                    <input type="text" className="form-control" value={companyInfo.address} />
                </div>
            </div>

            <hr />

            <h3>Отделы и иерархия</h3>
            <button className="btn btn-success btn-sm mb-3">+ Добавить корневой отдел</button>
            
            <ul className="list-group">
                {/* Пример отрисовки отдела */}
                <li className="list-group-item d-flex justify-content-between align-items-center">
                    <div>
                        <strong>Бухгалтерия</strong> 
                        <span className="badge bg-secondary ms-2">Нач: Иванов И.И.</span>
                        <div className="ms-4 text-muted small">— Сектор зарплаты (подчиненный)</div>
                    </div>
                    <div>
                        <button className="btn btn-sm btn-link text-primary">Редактировать</button>
                        <button className="btn btn-sm btn-link text-success">+ Подчиненный отдел</button>
                    </div>
                </li>
            </ul>
        </div>
    );
}