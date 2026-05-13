// src/components/Header.jsx
import React from "react";

export function Header() {
  return (
    <div className="container">
      <header className="d-flex flex-wrap justify-content-center py-3 mb-4 border-bottom">
        <a
          href="/tasks"
          className="d-flex align-items-center mb-3 mb-md-0 me-md-auto link-body-emphasis text-decoration-none"
        >
        </a>
        <ul className="nav nav-pills">
          <li className="nav-item">
            <a href="/tasks" className="nav-link" aria-current="page">
              Поручения
            </a>
          </li>
          <li className="nav-item">
            <a href="/documents" className="nav-link">
              Документы
            </a>
          </li>
          <li className="nav-item">
            <a href="/dashboard" className="nav-link">
              Отчеты
            </a>
          </li>
          <li className="nav-item">
            <a href="/structure" className="nav-link">
              Структура компаннии
            </a>
          </li>
          <li className="nav-item">
            <a href="/profile" className="nav-link active">
              Аккаунт
            </a>
          </li>
        </ul>
      </header>
    </div>
  );
}
