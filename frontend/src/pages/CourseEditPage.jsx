import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const icons = {
    ArrowLeft: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>,
    Edit: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="M15 5l4 4"/></svg>,
    Trash: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>,
    Plus: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
};

export default function CourseEditPage() {
    const { user } = useContext(AuthContext);
    const { courseId } = useParams();
    const navigate = useNavigate();

    const [course, setCourse] = useState(null);
    const [categories, setCategories] = useState([]);
    const [modules, setModules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [moduleForm, setModuleForm] = useState({
        module_id: null,
        title: "",
        content: "",
        duration_minutes: 30,
        order_number: 0
    });
    const [isModuleEditing, setIsModuleEditing] = useState(false);

    useEffect(() => {
        if (!user || user.role !== "instructor") return;

        const fetchData = async () => {
            try {
                const [categoriesRes, courseRes, modulesRes] = await Promise.all([
                    fetch("http://localhost:8080/categories"),
                    fetch(`http://localhost:8080/courses/${courseId}`),
                    fetch(`http://localhost:8080/modules?course_id=${courseId}`)
                ]);

                const categoriesData = await categoriesRes.json();
                const courseData = await courseRes.json();
                const modulesData = await modulesRes.json();

                if (!courseRes.ok || courseData.instructor_id !== user.user_id)
                    throw new Error("Курс не знайдено або у вас немає прав на його редагування.");

                setCategories(categoriesData || []);
                setCourse(courseData);
                setModules(modulesData || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [courseId, user]);

    const handleCourseChange = (e) => {
        const value = e.target.name === "category_id" ? parseInt(e.target.value) : e.target.value;
        setCourse({ ...course, [e.target.name]: value });
    };

    const handleCourseSubmit = async (e) => {
        e.preventDefault();

        try {
            const res = await fetch(`http://localhost:8080/course/${course.course_id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...course,
                    instructor_id: user.user_id
                }),
            });
            if (!res.ok) throw new Error("Помилка при оновленні курсу");
            alert("Курс успішно оновлено!");
        } catch (err) {
            alert("Помилка: " + err.message);
        }
    };

    const handleModuleChange = (e) => {
        const value =
            e.target.name === "duration_minutes" || e.target.name === "order_number"
                ? parseInt(e.target.value)
                : e.target.value;
        setModuleForm({ ...moduleForm, [e.target.name]: value });
    };

    const handleModuleSubmit = async (e) => {
        e.preventDefault();
        const method = isModuleEditing ? "PUT" : "POST";
        const url = isModuleEditing
            ? `http://localhost:8080/module/${moduleForm.module_id}`
            : "http://localhost:8080/module";

        const moduleData = {
            ...moduleForm,
            course_id: parseInt(courseId),
            order_number: isModuleEditing ? moduleForm.order_number : modules.length + 1
        };
        if (!isModuleEditing) delete moduleData.module_id;

        try {
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(moduleData),
            });
            if (!res.ok) throw new Error(`Помилка ${method} модуля`);

            const result = method === "POST" ? await res.json() : moduleData;

            setModules((prev) =>
                method === "PUT"
                    ? prev.map((m) => (m.module_id === result.module_id ? result : m))
                    : [...prev, result].sort((a, b) => a.order_number - b.order_number)
            );

            setIsModuleEditing(false);
            setModuleForm({ module_id: null, title: "", content: "", duration_minutes: 30, order_number: 0 });
            alert(`Модуль успішно ${method === "PUT" ? "оновлено" : "додано"}!`);
        } catch (err) {
            alert("Помилка: " + err.message);
        }
    };

    const handleModuleEdit = (module) => {
        setModuleForm(module);
        setIsModuleEditing(true);
    };

    const handleModuleDelete = async (id) => {
        if (!window.confirm("Видалити цей модуль?")) return;
        try {
            const res = await fetch(`http://localhost:8080/module/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Помилка видалення модуля");
            setModules(modules.filter((m) => m.module_id !== id));
        } catch (err) {
            alert("Помилка: " + err.message);
        }
    };

    if (!user) return <div className="page-message">Будь ласка, увійдіть.</div>;
    if (user.role !== "instructor") return <div className="page-message error-message">У вас немає прав.</div>;
    if (loading) return <div className="page-container">Завантаження...</div>;
    if (error) return <div className="page-container error-message">{error}</div>;
    if (!course) return <div className="page-container error-message">Курс не знайдено.</div>;

    return (
        <div className="page-container instructor-dashboard">
            <button className="btn btn-secondary" onClick={() => navigate("/my-courses")}>
                <icons.ArrowLeft className="icon-sm-left" /> Назад до курсів
            </button>

            <header className="page-header">
                <h1>
                    Редагування курсу: {course.title}
                </h1>
                <p className="subtitle">Оновіть дані курсу та керуйте його модулями.</p>
            </header>

            {/* --- Основна інформація про курс --- */}
            <div className="add-course-block">
                <h2 className="add-course-title">Основна інформація</h2>
                <form onSubmit={handleCourseSubmit} className="add-course-form">
                    <input
                        type="text"
                        name="title"
                        placeholder="Назва курсу"
                        value={course.title}
                        onChange={handleCourseChange}
                        className="form-input"
                        required
                    />
                    <textarea
                        name="description"
                        placeholder="Опис курсу"
                        value={course.description}
                        onChange={handleCourseChange}
                        className="form-input form-textarea"
                        required
                    />
                    <select
                        name="category_id"
                        value={course.category_id}
                        onChange={handleCourseChange}
                        className="form-input form-select"
                        required
                    >
                        <option value="" disabled>Оберіть категорію</option>
                        {categories.map(cat => (
                            <option key={cat.category_id} value={cat.category_id}>{cat.name}</option>
                        ))}
                    </select>

                    <button type="submit" className="btn btn-primary btn-full">
                        <icons.Edit className="icon-sm-left" /> Зберегти зміни
                    </button>
                </form>
            </div>

            {/* Модулі курсу */}
            <div className="add-course-block">
                <h2 className="add-course-title">{isModuleEditing ? "Редагувати модуль" : "Додати модуль"}</h2>
                <form onSubmit={handleModuleSubmit} className="add-course-form">
                    <input
                        type="text"
                        name="title"
                        placeholder="Назва модуля"
                        value={moduleForm.title}
                        onChange={handleModuleChange}
                        className="form-input"
                        required
                    />
                    <textarea
                        name="content"
                        placeholder="Зміст модуля"
                        value={moduleForm.content}
                        onChange={handleModuleChange}
                        className="form-input form-textarea"
                        required
                    />
                    <input
                        type="number"
                        name="duration_minutes"
                        placeholder="Тривалість (хв)"
                        value={moduleForm.duration_minutes}
                        onChange={handleModuleChange}
                        className="form-input"
                        required
                    />
                    {isModuleEditing && (
                        <input
                            type="number"
                            name="order_number"
                            placeholder="Порядковий номер"
                            value={moduleForm.order_number}
                            onChange={handleModuleChange}
                            className="form-input"
                        />
                    )}
                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                            {isModuleEditing ? <><icons.Edit className="icon-sm-left" /> Зберегти</> : <><icons.Plus className="icon-sm-left" /> Додати</>}
                        </button>
                        {isModuleEditing && (
                            <button
                                type="button"
                                onClick={() => {
                                    setIsModuleEditing(false);
                                    setModuleForm({ module_id: null, title: "", content: "", duration_minutes: 30, order_number: 0 });
                                }}
                                className="btn btn-delete"
                            >
                                Скасувати
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Список модулів */}
            <h2 className="section-title">Модулі курсу ({modules.length})</h2>
            <div className="courses-grid">
                {modules.length === 0 ? (
                    <div className="no-courses-message">
                        <p>Цей курс ще не має модулів.</p>
                    </div>
                ) : (
                    modules.map((m) => (
                        <div key={m.module_id} className="course-card instructor-card">
                            <div>
                                <span className="course-category-tag">
                                    Модуль #{m.order_number}
                                </span>
                                <h3 className="course-card-title">{m.title}</h3>
                                <p className="course-card-description">{m.content}</p>
                                <p className="course-card-meta">⏱ {m.duration_minutes} хв</p>
                            </div>
                            <div className="course-actions">
                                <button onClick={() => handleModuleEdit(m)} className="btn btn-edit">
                                    <icons.Edit className="icon-sm-left" /> Редагувати
                                </button>
                                <button onClick={() => handleModuleDelete(m.module_id)} className="btn btn-delete">
                                    <icons.Trash className="icon-sm-left" /> Видалити
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
