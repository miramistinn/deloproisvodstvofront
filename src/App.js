import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { TasksListPage } from "./pages/TasksListPage";
import { TaskFormPage } from "./pages/TaskFormPage";
import { CompanyStructurePage } from './pages/CompanyStructurePage';
import { DashboardPage } from './pages/DashboardPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { DocumentListPage } from './pages/DocumentListPage';
import { DocumentFormPage } from './pages/DocumentFormPage';

import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/auth.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/tasks" element={<TasksListPage />} />
        <Route path="/structure" element={<CompanyStructurePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/tasks/:id" element={<TaskFormPage />} />
        <Route path="/profile" element={<UserProfilePage />} />
        <Route path="/users/new" element={<UserProfilePage />} />
        <Route path="/users/:id" element={<UserProfilePage />} />
        <Route path="/documents" element={<DocumentListPage />} />
        <Route path="/documents/new" element={<DocumentFormPage />} />
        <Route path="/documents/:id" element={<DocumentFormPage />} />
        <Route path="/" element={<LoginPage />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;