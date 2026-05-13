import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Header } from "../components/Header";
import { apiFetch } from "../services/apiClient";
import "../styles/TaskForm.css";
import "../styles/UserProfile.css";

const USERS_API_PATH = "/api/users";
const AUTH_API_PATH = "/api/auth";
const DEPARTMENTS_API_PATH = "/api/departments";

const initialUserState = {
    id: null,
    email: "",
    password: "",
    confirmPassword: "",
    isBlocked: false,
    phone: "",
    name: "",
    department: null,
    birthDate: "",
    post: "",
    roles: ["USER"]
};

const formatDateToInput = (dateString) => {
    if (!dateString) return "";
    return String(dateString).split("T")[0];
};

const toUserState = (apiUser) => {

    console.log("USER FROM API:", apiUser);
    console.log("ROLES FROM API:", apiUser?.roles);

    let rolesArray = ["USER"];

    if (Array.isArray(apiUser?.roles) && apiUser.roles.length > 0) {

        rolesArray = apiUser.roles
            .map((role) => {

                console.log("ROLE:", role);

                // Если роль строка
                if (typeof role === "string") {
                    return role
                        .replace("ROLE_", "")
                        .trim();
                }

                // Если роль объект
                const roleValue =
                    role?.authority ||
                    role?.name ||
                    role?.role ||
                    role?.roleName ||
                    role?.title ||
                    role?.code ||
                    role?.value ||
                    "";

                return String(roleValue)
                    .replace("ROLE_", "")
                    .trim();
            })
            .filter(Boolean);
    }

    return {
        id: apiUser?.id ?? null,

        email: apiUser?.email ?? "",

        password: "",

        confirmPassword: "",

        isBlocked: Boolean(apiUser?.isBlocked),

        phone: apiUser?.phone ?? "",

        name: apiUser?.name ?? "",

        department: apiUser?.department || null,

        birthDate: formatDateToInput(apiUser?.birthDate),

        post: apiUser?.post ?? "",

        roles:
            rolesArray.length > 0
                ? rolesArray
                : ["USER"]
    };
};

async function getErrorMessage(response, fallback) {
    try {
        const errorData = await response.json();

        return (
            errorData?.message ||
            errorData?.error ||
            fallback
        );
    } catch {
        return fallback;
    }
}

export function UserProfilePage() {

    const { id } = useParams();

    const location = useLocation();

    const navigate = useNavigate();

    const [user, setUser] = useState(initialUserState);

    const [loading, setLoading] = useState(true);

    const [deptsLoading, setDeptsLoading] =
        useState(true);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] = useState(null);

    const [successMsg, setSuccessMsg] =
        useState(null);

    const [allDepartments, setAllDepartments] =
        useState([]);

    const currentUserId =
        Number(localStorage.getItem("currentUserId")) ||
        null;

    const userRole = localStorage
        .getItem("role")
        ?.replace("ROLE_", "");

    const isAdmin = userRole === "ADMIN";

    const isCreateMode =
        location.pathname === "/users/new";

    const isOwnProfileRoute =
        location.pathname === "/profile";

    const isOwnProfile = useMemo(() => {

        if (isCreateMode) {
            return false;
        }

        if (isOwnProfileRoute) {
            return true;
        }

        return (
            user.id &&
            currentUserId &&
            Number(user.id) === currentUserId
        );

    }, [
        currentUserId,
        isOwnProfileRoute,
        user.id,
        isCreateMode
    ]);

    const canEditPersonal = useMemo(() => {
        return (
            isCreateMode ||
            isAdmin ||
            isOwnProfile
        );
    }, [
        isCreateMode,
        isAdmin,
        isOwnProfile
    ]);

    const canEditService = useMemo(() => {
        return (
            isCreateMode ||
            isAdmin
        );
    }, [
        isCreateMode,
        isAdmin
    ]);

    useEffect(() => {

        async function fetchDepts() {

            try {

                const res = await apiFetch(
                    `${DEPARTMENTS_API_PATH}/getAll`
                );

                if (res.ok) {
                    setAllDepartments(
                        await res.json()
                    );
                }

            } catch (err) {

                console.error(
                    "Ошибка загрузки отделов:",
                    err
                );

            } finally {

                setDeptsLoading(false);
            }
        }

        fetchDepts();

    }, []);

    useEffect(() => {

        async function loadUserData() {

            if (isCreateMode) {

                setUser(initialUserState);

                setLoading(false);

                return;
            }

            setLoading(true);

            try {

                const currentUserId = localStorage.getItem("currentUserId");

const endpoint = isOwnProfileRoute
    ? `${USERS_API_PATH}/${currentUserId}` 
    : `${USERS_API_PATH}/${id}`;

                const response =
                    await apiFetch(endpoint);

                if (!response.ok) {

                    throw new Error(
                        await getErrorMessage(
                            response,
                            "Ошибка загрузки пользователя."
                        )
                    );
                }

                const data =
                    await response.json();

                setUser(
                    toUserState(data)
                );

            } catch (e) {

                setError(e.message);

            } finally {

                setLoading(false);
            }
        }

        loadUserData();

    }, [
        id,
        isCreateMode,
        isOwnProfileRoute
    ]);

    const handleChange = (e) => {

        const {
            name,
            value,
            type,
            checked
        } = e.target;

        setUser(prev => ({
            ...prev,
            [name]:
                type === "checkbox"
                    ? checked
                    : value
        }));
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError(null);

        setSuccessMsg(null);

        const pwd =
            user.password.trim();

        const rpt =
            user.confirmPassword.trim();

        if (
            isCreateMode &&
            (!pwd || !rpt)
        ) {

            setError(
                "Пароль обязателен при регистрации."
            );

            return;
        }

        if (
            (pwd || rpt) &&
            pwd !== rpt
        ) {

            setError(
                "Пароли не совпадают."
            );

            return;
        }

        setSubmitting(true);

        const finalRoles =
            user.roles.filter(
                r => r && r.trim() !== ""
            );

        const userDto = {

            email:
                user.email.trim(),

            name:
                user.name.trim(),

            post:
                user.post?.trim() || null,

            phone:
                user.phone?.trim() || null,

            department:
                user.department?.id
                    ? Number(
                        user.department.id
                    )
                    : null,

            isBlocked:
                Boolean(user.isBlocked),

            birthDate:
                user.birthDate || null,

            roles:
                finalRoles.length > 0
                    ? finalRoles
                    : ["USER"]
        };

        let url = "";

        if (isCreateMode) {

            url =
                `${AUTH_API_PATH}/register`;

            userDto.password = pwd;

            userDto.repeatPassword = rpt;

        } else {

            if (pwd) {

                url =
                    `${USERS_API_PATH}/update/${user.id}`;

                userDto.password = pwd;

                userDto.repeatPassword = rpt;

            } else {

                url =
                    `${USERS_API_PATH}/updatewithoutpass/${user.id}`;
            }
        }

        console.log(
            `ОТПРАВКА НА ${url}:`,
            JSON.stringify(userDto, null, 2)
        );

        try {

            const response =
                await apiFetch(url, {
                    method:
                        isCreateMode
                            ? "POST"
                            : "PUT",

                    body: JSON.stringify(userDto)
                });

            if (!response.ok) {

                throw new Error(
                    await getErrorMessage(
                        response,
                        "Ошибка сохранения."
                    )
                );
            }

            setSuccessMsg(
                "Изменения успешно сохранены!"
            );

            if (isCreateMode) {

                setTimeout(() => {
                    navigate("/users");
                }, 1500);
            }

        } catch (e) {

            setError(e.message);

        } finally {

            setSubmitting(false);
        }
    };

    if (loading) {

        return (
            <>
                <Header />
                <div className="user-profile-container">
                    Загрузка...
                </div>
            </>
        );
    }

    return (
        <>
            <Header />

            <div className="user-profile-container">

                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}

                {successMsg && (
                    <div className="alert alert-success">
                        {successMsg}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="user-form"
                >

                    <h1>
                        {isCreateMode
                            ? "Новый пользователь"
                            : "Профиль пользователя"}
                    </h1>

                    <div className="form-section">

                        <h2>
                            Личные данные
                        </h2>

                        <div className="form-group-custom">

                            <label>
                                Email *
                            </label>

                            <input
                                type="email"
                                name="email"
                                className="form-control-custom"
                                value={user.email}
                                onChange={handleChange}
                                readOnly={
                                    !isCreateMode &&
                                    !isAdmin
                                }
                                required
                            />
                        </div>

                        <div className="form-row">

                            <div className="form-group-custom">

                                <label>
                                    {isCreateMode
                                        ? "Пароль *"
                                        : "Новый пароль"}
                                </label>

                                <input
                                    type="password"
                                    name="password"
                                    className="form-control-custom"
                                    value={user.password}
                                    onChange={handleChange}
                                    required={isCreateMode}
                                />
                            </div>

                            <div className="form-group-custom">

                                <label>
                                    Повтор пароля *
                                </label>

                                <input
                                    type="password"
                                    name="confirmPassword"
                                    className="form-control-custom"
                                    value={user.confirmPassword}
                                    onChange={handleChange}
                                    required={
                                        isCreateMode ||
                                        user.password.length > 0
                                    }
                                />
                            </div>
                        </div>

                        <div className="form-group-custom">

                            <label>
                                ФИО *
                            </label>

                            <input
                                type="text"
                                name="name"
                                className="form-control-custom"
                                value={user.name}
                                onChange={handleChange}
                                readOnly={!canEditPersonal}
                                required
                            />
                        </div>

                        <div className="form-row">

                            <div className="form-group-custom">

                                <label>
                                    Телефон
                                </label>

                                <input
                                    type="text"
                                    name="phone"
                                    className="form-control-custom"
                                    value={user.phone}
                                    onChange={handleChange}
                                    readOnly={!canEditPersonal}
                                />
                            </div>

                            <div className="form-group-custom">

                                <label>
                                    Дата рождения
                                </label>

                                <input
                                    type="date"
                                    name="birthDate"
                                    className="form-control-custom"
                                    value={user.birthDate}
                                    onChange={handleChange}
                                    readOnly={!canEditPersonal}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="form-section">

                        <h2>
                            Служебная информация
                        </h2>

                        <div className="form-group-custom">

                            <label>
                                Роль *
                            </label>

                            <select
                                className="form-control-custom"
                                value={
                                    Array.isArray(user.roles) &&
                                    user.roles.length > 0
                                        ? user.roles[0]
                                        : "USER"
                                }
                                onChange={(e) =>
                                    setUser(prev => ({
                                        ...prev,
                                        roles: [e.target.value]
                                    }))
                                }
                                disabled={!isAdmin}
                            >
                                <option value="USER">
                                    USER
                                </option>

                                <option value="ADMIN">
                                    ADMIN
                                </option>
                            </select>
                        </div>

                        <div className="form-row">

                            <div className="form-group-custom">

                                <label>
                                    Отдел
                                </label>

                                <select
                                    className="form-control-custom"
                                    value={
                                        user.department?.id || ""
                                    }
                                    onChange={(e) => {

                                        const id =
                                            e.target.value
                                                ? Number(
                                                    e.target.value
                                                )
                                                : null;

                                        const dept =
                                            allDepartments.find(
                                                d => d.id === id
                                            ) || null;

                                        setUser(prev => ({
                                            ...prev,
                                            department: dept
                                        }));
                                    }}
                                    disabled={!canEditService}
                                >

                                    <option value="">
                                        {deptsLoading
                                            ? "Загрузка..."
                                            : "Не выбран"}
                                    </option>

                                    {allDepartments.map(d => (
                                        <option
                                            key={d.id}
                                            value={d.id}
                                        >
                                            {d.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group-custom">

                                <label>
                                    Должность
                                </label>

                                <input
                                    type="text"
                                    name="post"
                                    className="form-control-custom"
                                    value={user.post}
                                    onChange={handleChange}
                                    readOnly={!canEditPersonal}
                                />
                            </div>
                        </div>

                        {!isCreateMode && isAdmin && (
                            <div className="form-group-custom checkbox-group">

                                <label>

                                    <input
                                        type="checkbox"
                                        name="isBlocked"
                                        checked={user.isBlocked}
                                        onChange={handleChange}
                                    />

                                    Заблокировать пользователя
                                </label>
                            </div>
                        )}
                    </div>

                    <div className="submit-area">

                        <button
                            type="submit"
                            className="btn-primary-custom"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Сохранение..."
                                : "Сохранить"}
                        </button>

                        <button
                            type="button"
                            className="btn-secondary-custom"
                            onClick={() => navigate(-1)}
                        >
                            Отмена
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}