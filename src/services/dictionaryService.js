import { apiFetch } from "./apiClient";

// для 'organizations', 'departments' или 'document-types'
export const dictionaryService = {
    getAll: (entity) => apiFetch(`/api/${entity}/getAll`).then(r => r.json()),
    
    getById: (entity, id) => apiFetch(`/api/${entity}/${id}`).then(r => r.json()),
    
    create: (entity, dto) => apiFetch(`/api/${entity}/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto)
    }),
    
    update: (entity, id, dto) => apiFetch(`/api/${entity}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto)
    }),
    
    delete: (entity, id) => apiFetch(`/api/${entity}/${id}`, {
        method: 'DELETE'
    })
};