// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { AuthService } from "../services/authService";
import { Header } from "../components/Header";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const data = await AuthService.login(email, password);
      console.log("Ответ от сервера:", data);
      const role = data.role || data.roles?.[0];
      const userId = data.userId ?? data.id ?? data.user?.id ?? null;
      if (role) {
        localStorage.setItem("role", role);
      }
      if (userId) {
        localStorage.setItem("currentUserId", String(userId));
      }

      if (role === "USER") {
        window.location.href = "/home";
      } else if (role === "ROLE_MANAGER") {
        window.location.href = "/users";
      } else if (role === "ROLE_ADMIN") {
        window.location.href = "/structure";
      } else if (role === "ADMIN") {
        window.location.href = "/structure";
      } else {
        console.log("Неизвестная роль:", role);
        window.location.href = "/home";
      }
    } catch (err) {
      setErrorMessage(err.message || "Неверно введен логин или пароль");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      {errorMessage && (
        <div id="errorMessage" className="alert alert-danger">
          {errorMessage}
        </div>
      )}

      <div className="reg" id="authForm">
        <h2 className="text-center">Авторизация</h2>
        <div style={{ marginBottom: 30 }} />
        <form id="loginForm" onSubmit={handleSubmit}>
          <div className="mb-3">
            <input
              type="email"
              className="form-control"
              id="email"
              placeholder="Введите email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="mb-3">
            <input
              type="password"
              className="form-control"
              id="password"
              placeholder="Введите пароль"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <div className="center">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Входим..." : "Войти"}
            </button>
          </div>
        </form>
      </div>

      <div className="center">
        <div className="mt-3">
          <a href="/register" className="link-secondary mt-3">
            Регистрация
          </a>
        </div>
      </div>
    </>
  );
}
