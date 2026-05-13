// src/pages/RegisterPage.jsx
import React, { useState } from "react";
import { AuthService } from "../services/authService";
import { Header } from "../components/Header";

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (password !== repeatPassword) {
      setErrorMessage("Пароли не совпадают");
      return;
    }

    setLoading(true);

    try {
      await AuthService.register(email, password, repeatPassword, fullName);
      setSuccessMessage("ждите одобрения");
    } catch (err) {
      setErrorMessage(err.message || "Ошибка регистрации");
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
      {successMessage && (
        <div className="alert alert-success" style={{ margin: "0 500px" }}>
          {successMessage}
        </div>
      )}

      <div className="reg">
        <h2 className="text-center">Регистрация</h2>
        <div style={{ marginBottom: 30 }} />
        <form id="registrationForm" onSubmit={handleSubmit}>
          <div className="mb-3">
            <input
              type="text"
              className="form-control"
              id="fullName"
              placeholder="Введите ФИО"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
            />
          </div>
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
          <div className="mb-3">
            <input
              type="password"
              className="form-control"
              id="repeatPassword"
              placeholder="Повторите пароль"
              required
              value={repeatPassword}
              onChange={e => setRepeatPassword(e.target.value)}
            />
          </div>

          <div className="center">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Регистрируем..." : "Зарегистрироваться"}
            </button>
          </div>
        </form>
      </div>

      <div className="center">
        <div className="mt-3">
          <a href="/login" className="link-secondary mt-3">
            Уже есть аккаунт? Войти
          </a>
        </div>
      </div>
    </>
  );
}
