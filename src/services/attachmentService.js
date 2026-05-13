import { apiFetch } from "./apiClient";

const ATTACHMENT_API_PATH = "/api/attachments";

export const attachmentService = {
    /**
     * Загрузка файла
     * @param {File} file - Объект файла из input
     * @param {number} ownerId - ID задачи или документа
     * @param {string} ownerType - "TASK" или "DOCUMENT"
     */
    async upload(file, ownerId, ownerType) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("ownerId", ownerId);
        formData.append("ownerType", ownerType);

        const response = await apiFetch(`${ATTACHMENT_API_PATH}/upload`, {
            method: "POST",
            // Заголовок Content-Type НЕ ставим, браузер сам выставит multipart/form-data с boundary
            body: formData,
        });

        if (!response.ok) throw new Error("Ошибка при загрузке файла");
        return await response.json();
    },

    /**
     * Получение списка вложений
     */
    async getList(ownerId, ownerType) {
        const response = await apiFetch(`${ATTACHMENT_API_PATH}/list/${ownerType}/${ownerId}`);
        if (!response.ok) throw new Error("Ошибка при получении списка файлов");
        return await response.json();
    },

    /**
     * Скачивание файла
     */
    async download(attachmentId, fileName) {
        const response = await apiFetch(`${ATTACHMENT_API_PATH}/download/${attachmentId}`);
        if (!response.ok) throw new Error("Ошибка при скачивании файла");

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    }
};