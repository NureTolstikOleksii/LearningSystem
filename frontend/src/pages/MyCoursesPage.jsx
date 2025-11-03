import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const icons = {
    Plus: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
    Edit: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="M15 5l4 4"/></svg>,
    Trash: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>,
    BookOpen: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
};


export default function MyCoursesPage() {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();

    const [myCourses, setMyCourses] = useState(null);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [form, setForm] = useState({ title: "", description: "", category_id: 0 });

    const attachCategoryNames = (courses, categoriesList) => {
        if (!courses || !categoriesList) return courses;

        const categoryMap = categoriesList.reduce((acc, cat) => {
            acc[cat.category_id] = cat.name;
            return acc;
        }, {});

        return courses.map(course => ({
            ...course,
            category_name: categoryMap[course.category_id] || "Невідомо"
        }));
    };

    const fetchCoursesAndCategories = async (userId) => {
        setLoading(true);
        try {
            // Завантаження категорій
            const categoriesRes = await fetch("http://localhost:8080/categories");
            const categoriesData = await categoriesRes.json();
            setCategories(categoriesData || []);

            if (categoriesData && categoriesData.length > 0) {
                setForm(prev => {
                    // Встановлюємо ID, якщо він не встановлений або дорівнює 0
                    if (prev.category_id === 0) {
                        return { ...prev, category_id: categoriesData[0].category_id };
                    }
                    return prev;
                });
            }

            // Завантаження курсів інструктора
            const coursesRes = await fetch(`http://localhost:8080/instructor-courses?instructor_id=${userId}`);
            if (!coursesRes.ok) throw new Error("Помилка завантаження курсів вчителя");
            const rawCoursesData = await coursesRes.json();

            // Додаємо назви категорій до курсів
            const coursesWithNames = attachCategoryNames(rawCoursesData, categoriesData);
            setMyCourses(coursesWithNames || []);

        } catch (err) {
            setMyCourses([]);
            console.error("Помилка завантаження даних:", err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!user || user.role !== 'instructor') {
            setLoading(false);
            return;
        }

        fetchCoursesAndCategories(user.user_id);
    }, [user]);

    const handleChange = (e) => {
        const value = e.target.name === 'category_id' ? parseInt(e.target.value) : e.target.value;
        setForm({ ...form, [e.target.name]: value });
    };

    const confirmAction = (message) => {
        return window.confirm(message);
    }

    const handleDelete = async (id) => {
        if (!confirmAction("Ви впевнені, що хочете видалити цей курс? Це незворотна дія.")) return;

        try {
            const res = await fetch(`http://localhost:8080/course/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Помилка видалення курсу");

            setMyCourses(prev => prev.filter(c => c.course_id !== id));
            console.log("Курс успішно видалено.");
        } catch (err) {
            console.error("Помилка видалення:", err.message);
        }
    };


    const handleSubmit = async (e) => {
        e.preventDefault();

        if (form.category_id === 0) {
            console.error("Будь ласка, оберіть категорію.");
            return;
        }

        const url = "http://localhost:8080/course";

        const courseData = {
            title: form.title,
            description: form.description,
            instructor_id: user.user_id,
            category_id: form.category_id,
        };

        try {
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(courseData),
            });

            if (!res.ok) throw new Error(`Помилка створення курсу`);

            const apiResponse = await res.json();

            if (!apiResponse || !apiResponse.course_id) {
                console.error("Сервер не повернув створений курс або його ID. Спроба перезавантаження...");
                // Аварійний механізм: повне перезавантаження, якщо немає ID
                await fetchCoursesAndCategories(user.user_id);
                return;
            }

            const createdCourse = {
                ...courseData,
                ...apiResponse,
                course_id: apiResponse.course_id, // Явно встановлюємо ID
            };

            // Додаємо назву категорії до нового курсу
            createdCourse.category_name = categories.find(cat => cat.category_id === createdCourse.category_id)?.name || "Невідомо";
            setMyCourses(prevCourses => (prevCourses || []).concat(createdCourse));
            console.log(`Курс успішно додано! Назва: ${createdCourse.title}`);
            setForm({ title: "", description: "", category_id: categories[0]?.category_id || 0 });

        } catch (err) {
            console.error("Помилка створення курсу:", err.message);
        }
    };

    const handleEditNavigate = (courseId) => {
        navigate(`/my-courses/edit/${courseId}`);
    };

    if (!user) {
        return <div className="page-message">Будь ласка, увійдіть, щоб переглянути ваші курси.</div>;
    }

    if (user.role !== 'instructor') {
        return <div className="page-message error-message">У вас немає прав доступу до цієї сторінки.</div>;
    }

    return (
        <div className="page-container instructor-dashboard">
            <header className="page-header">
                <h1>
                    Ваша Панель Вчителя <icons.BookOpen className="inline-icon"/>
                </h1>
                <p className="subtitle">Керуйте своїми курсами, додавайте нові матеріали та оновлюйте деталі.</p>
            </header>

            {/* БЛОК ДОДАВАННЯ НОВОГО КУРСУ */}
            <div className="add-course-block">
                <h2 className="add-course-title">
                    <icons.Plus className="icon-main"/> Додати новий курс
                </h2>
                <form onSubmit={handleSubmit} className="add-course-form">
                    {/* Поле Назва Курсу */}
                    <input
                        type="text"
                        name="title"
                        placeholder="Назва курсу (наприклад: 'Основи React.js')"
                        value={form.title}
                        onChange={handleChange}
                        required
                        className="form-input"
                    />
                    {/* Поле Опис Курсу */}
                    <textarea
                        name="description"
                        placeholder="Детальний опис курсу (що вивчатимуть студенти?)"
                        value={form.description}
                        onChange={handleChange}
                        required
                        rows="4"
                        className="form-input form-textarea"
                    />

                    {/* Поле Вибір Категорії */}
                    <select
                        name="category_id"
                        value={form.category_id}
                        onChange={handleChange}
                        required
                        className="form-input form-select"
                    >
                        <option value={0} disabled>Оберіть категорію</option>
                        {categories.map(cat => (
                            <option key={cat.category_id} value={cat.category_id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>

                    {/* Кнопка Створення */}
                    <button
                        type="submit"
                        className="btn btn-primary btn-full"
                    >
                        <icons.Plus className="icon-sm-left"/> Створити курс
                    </button>
                </form>
            </div>

            {/* СПИСОК ВАШИХ КУРСІВ */}
            <h1 className="section-title">
                Мої Активні Курси ({myCourses ? myCourses.length : 0})
            </h1>

            {loading && <p className="text-center loading-message">Завантаження курсів...</p>}
            {error && <p className="text-center error-message-small">Помилка: {error}</p>}

            <div className="courses-grid">
                {!loading && (!myCourses || myCourses.length === 0) ? (
                    <div className="no-courses-message">
                        <p className="text-lg">Курсів не знайдено. Створіть перший курс, використовуючи форму вище!</p>
                    </div>
                ) : (
                    !loading && myCourses.map((c) => (
                        <div key={c.course_id} className="course-card instructor-card">
                            <div>
                                <span className="course-category-tag">
                                    {c.category_name || "Категорія"}
                                </span>
                                <h3 className="course-card-title line-clamp-2">
                                    {c.title}
                                </h3>
                                <p className="course-card-description line-clamp-3">
                                    {c.description ? c.description : 'Без опису...'}
                                </p>
                            </div>
                            <div className="course-actions">
                                {/* Кнопка Редагувати */}
                                <button
                                    onClick={() => handleEditNavigate(c.course_id)}
                                    className="btn btn-edit"
                                >
                                    <icons.Edit className="icon-sm-left" /> Редагувати
                                </button>
                                {/* Кнопка Видалити */}
                                <button
                                    onClick={() => handleDelete(c.course_id)}
                                    className="btn btn-delete"
                                >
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
