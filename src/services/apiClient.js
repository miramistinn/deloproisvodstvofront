// src/services/apiClient.js
import { AuthService } from "./authService";

// В dev через proxy CRA, поэтому BASE_URL пустой, а path должен начинаться с /api
const API_BASE_URL = "";

export async function apiFetch(path, options = {}, retry = true) {
  const token = AuthService.getAccessToken();

  const headers = { ...(options.headers || {}) };

  //Если тело запроса - НЕ FormData, добавляем JSON по умолчанию
  
  if (!(options.body instanceof FormData)) {
    if (!headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && retry) {
    try {
      await AuthService.refreshToken();
      const newToken = AuthService.getAccessToken();

      const retryHeaders = {
        ...(options.headers || {}),
        "Content-Type": options.headers?.["Content-Type"] || "application/json",
      };
      if (newToken) {
        retryHeaders["Authorization"] = `Bearer ${newToken}`;
      }

      return fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: retryHeaders,
      });
    } catch (e) {
      AuthService.logout();
      throw e;
    }
  }

  return response;
}
