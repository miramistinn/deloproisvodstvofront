import React, { useState } from "react";

export function OtherCompaniesTab() {
    const [others, setOthers] = useState([]);

    return (
        <div className="others-section">
            <div className="d-flex justify-content-between mb-3">
                <h3>Контрагенты</h3>
                <button className="btn btn-primary">+ Добавить организацию</button>
            </div>
            
            <table className="table table-hover">
                <thead>
                    <tr>
                        <th>Организация</th>
                        <th>Подразделения</th>
                        <th>Действия</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>ООО "Поставка-Плюс"</td>
                        <td>Склад, Отдел логистики</td>
                        <td><button className="btn btn-sm btn-outline-dark">Управление</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}