import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { apiFetch } from "../services/apiClient";

const DOCUMENTS_API_PATH = "/api/documents"; 
const DOCUMENTS_ALL_API_PATH = "/api/documents/getAll";  

export function DocumentListPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  const navigate = useNavigate();

  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch(DOCUMENTS_ALL_API_PATH, { method: "GET" });
      if (!response.ok) {
        throw new Error("Ошибка загрузки документов");
      }
      const data = await response.json();
      setDocuments(data || []);
    } catch (e) {
      console.error(e);
      setError(e.message || "Ошибка загрузки документов");
    } finally {
      setLoading(false);
    }
  }

  function handleSortChange(e) {
    setSortOrder(e.target.value);
  }

  const handleNewDocument = () => navigate("/documents/new");
  const handleEdit = (id) => navigate(`/documents/${id}`);

  function getSortedDocuments() {
    const sorted = [...documents];
    sorted.sort((a, b) => {
      const dateA = new Date(a.uploadDate);
      const dateB = new Date(b.uploadDate);
      if (sortOrder === "oldest") return dateA - dateB;
      return dateB - dateA;
    });
    return sorted;
  }

  const sortedDocuments = getSortedDocuments();

  return (
    <>
      <Header />

      <div className="container">
        <h1>Реестр документов</h1>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* Панель управления аналогично списку поручений */}
        <div className="control-panel" style={{ marginBottom: 20, display: 'flex', gap: '15px', alignItems: 'center' }}>
          <button 
            className="btn btn-primary" 
            style={{ padding: '10px 20px', fontSize: '18px', flexShrink: 0 }} 
            onClick={handleNewDocument}
          >
            + Добавить документ
          </button>

          <select
            id="sortSelect"
            className="form-select"
            style={{ width: 250, height: '50px' }}
            value={sortOrder}
            onChange={handleSortChange}
          >
            <option value="newest">Сначала новые</option>
            <option value="oldest">Сначала старые</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'white' }}>Загрузка документов...</p>
        ) : (
          <table className="table" id="documentsTable" style={{ color: "white" }}>
            <thead>
              <tr>
                <th>Контроль</th>
                <th>№ Документа</th>
                <th>Дата рег.</th>
                <th>Наименование</th>
                <th>Тип документа</th>
                <th>Автор</th>
                
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sortedDocuments.map((doc) => (
                <tr key={doc.id}>
                  <td style={{ textAlign: 'center', fontSize: '1.2rem' }}>
                    {doc.isControlled ? "✔" : "—"}
                    </td>
                  <td>
  {doc.documentType?.prefix 
    ? `${doc.documentType.prefix}-${doc.id}` 
    : doc.id}
</td>
                  <td>
                    {doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : "—"}
                  </td>
                  <td>
                    <div style={{ fontWeight: 'bold' }}>{doc.documentName}</div>
                    <div style={{ fontSize: '0.85rem', color: '#ccc' }}>
                      {doc.description && doc.description.length > 60 
                        ? doc.description.substring(0, 60) + "..." 
                        : doc.description || "Нет описания"}
                    </div>
                  </td>
                  
                  <td>
                    
                      {doc.documentType?.typeName || "Общий"}
                    
                  </td>

                  <td>{doc.creator?.name || "Система"}</td>

                  <td>
                    <div className="table-actions">
                      <button 
                        className="edit-icon-btn" 
                        title="Редактировать" 
                        onClick={() => handleEdit(doc.id)} 
                      />
                      {/* Можно добавить иконку скачивания, если нужно */}
                      <span style={{ cursor: 'pointer', marginLeft: '10px' }} title="Скачать файл">
                        💾
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
              {sortedDocuments.length === 0 && !loading && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>
                    Документы не найдены
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}