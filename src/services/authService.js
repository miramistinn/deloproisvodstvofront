// src/services/authService.js
// В dev ходим через proxy CRA, поэтому без http://localhost...
const API_BASE_URL = "";

const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";

export const AuthService = {
  async login(email, password) {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const err = await safeJson(response);
      throw new Error(err?.error || "Ошибка авторизации");
    }

    const data = await response.json();

    // Подстройте под ответ вашего бэка: например, { accessToken, refreshToken, role }
    if (data.accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
    }
    if (data.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    }
    

    return data;
  },

  async register(email, password, repeatPassword, fullName) {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        repeatPassword,
        fullName,
      }),
    });

    if (!response.ok) {
      const err = await safeJson(response);
      throw new Error(err?.error || "Ошибка регистрации");
    }

    return response.json();
  },

  async refreshToken() {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      throw new Error("Refresh токен отсутствует");
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      this.logout();
      const err = await safeJson(response);
      throw new Error(err?.error || "Не удалось обновить токен");
    }

    const data = await response.json();

    if (data.accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
    }
    if (data.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    }

    return data;
  },

  logout() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },

  getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },

  getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },
};

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
