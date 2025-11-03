import { useEffect, useState } from "react";
import CourseCard from "../components/CourseCard";

const icons = {
    Star: (props) => (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14
                             18.18 21.02 12 17.77 5.82 21.02
                             7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
    ),
    Medal: (props) => (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="7"/>
            <path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.11"/>
        </svg>
    ),
    Comment: (props) => (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5
                     a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
    ),
    Search: (props) => (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
    ),
    Filter: (props) => (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16l-6 8v6l-4 2v-8z" />
        </svg>
    ),
};

export default function CoursesPage() {
    const [courses, setCourses] = useState([]);
    const [filteredCourses, setFilteredCourses] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedRating, setSelectedRating] = useState(0);
    const [showFilters, setShowFilters] = useState(false);

    const [topCourses, setTopCourses] = useState(null);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Пагінація
    const [currentPage, setCurrentPage] = useState(1);
    const coursesPerPage = 9;
    const totalPages = Math.ceil(filteredCourses.length / coursesPerPage);
    const startIndex = (currentPage - 1) * coursesPerPage;
    const currentCourses = filteredCourses.slice(startIndex, startIndex + coursesPerPage);

    // Завантаження курсів
    useEffect(() => {
        setLoading(true);
        fetch(`http://localhost:8080/courses?search=${encodeURIComponent(search)}`)
            .then((res) => res.json())
            .then((data) => {
                setCourses(Array.isArray(data) ? data : []);
                setLoading(false);
                setCurrentPage(1);
            })
            .catch(() => {
                setError("Не вдалося завантажити курси.");
                setLoading(false);
            });
    }, [search]);

    // Завантаження категорій
    useEffect(() => {
        fetch("http://localhost:8080/categories")
            .then((res) => res.json())
            .then((data) => setCategories(Array.isArray(data) ? data : []))
            .catch(() => {});
    }, []);

    // Завантаження топ курсів
    useEffect(() => {
        fetch("http://localhost:8080/top-courses")
            .then((res) => res.json())
            .then((data) => {
                if (data && typeof data === "object") setTopCourses(data);
            })
            .catch(() => {});
    }, []);

    // Фільтрація
    useEffect(() => {
        let filtered = courses;
        if (selectedCategory) {
            filtered = filtered.filter((c) => c.category_name === selectedCategory);
        }
        if (selectedRating > 0) {
            filtered = filtered.filter(
                (c) => (c.average_rating?.Float64 || 0) >= selectedRating
            );
        }
        setFilteredCourses(filtered);
        setCurrentPage(1);
    }, [selectedCategory, selectedRating, courses]);

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Каталог курсів</h1>
                <p className="subtitle">Знайди потрібний курс серед запропонованих</p>
            </div>

            {/* ТОП КУРСІВ */}
            {topCourses && (
                <section className="top-courses-block">
                    <h2>ТОП курсів</h2>
                    <div className="top-courses-section">
                        {[
                            { title: "Найпопулярніші", data: topCourses.popular, icon: <icons.Star className="icon" /> },
                            { title: "Найкращий рейтинг", data: topCourses.top_rated, icon: <icons.Medal className="icon" /> },
                            { title: "Найбільше відгуків", data: topCourses.most_reviewed, icon: <icons.Comment className="icon" /> },
                        ].map(({ title, data, icon }) => (
                            <div key={title} className="top-category">
                                <h3>{icon} {title}</h3>
                                <div className="top-courses-grid">
                                    {Array.isArray(data) && data.length > 0 ? (
                                        data.map((c) => <CourseCard key={c.course_id} course={c} />)
                                    ) : (
                                        <p className="no-courses-message">Немає даних</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Пошук + кнопка фільтрів */}
            <div className="search-header" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <h2 className="search-title" style={{ flexGrow: 1 }}>
                    <icons.Search className="icon" />
                    Пошук курсів
                </h2>
                <button
                    className={`filter-toggle-btn ${showFilters ? "active" : ""}`}
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <icons.Filter className="icon" />
                    {showFilters ? "Сховати фільтри" : "Показати фільтри"}
                </button>
            </div>


            <div className="search-bar">
                <input
                    type="text"
                    placeholder="Введіть назву курсу..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="search-input"
                />
            </div>

            {/* Панель фільтрації */}
            {showFilters && (
                <div
                    className="filters-panel"
                    style={{
                        background: "#fff",
                        borderRadius: "12px",
                        padding: "1.5rem",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                        marginBottom: "2rem",
                    }}
                >
                    <h3 style={{ color: "#4338ca", marginBottom: "1rem" }}>Фільтри</h3>
                    <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
                        <div>
                            <label style={{ fontWeight: 600 }}>Категорія:</label>
                            <select
                                className="form-select"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                style={{ marginTop: "0.5rem", width: "220px" }}
                            >
                                <option value="">Усі категорії</option>
                                {categories.map((cat) => (
                                    <option key={cat.category_id} value={cat.name}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={{ fontWeight: 600 }}>Мінімальний рейтинг:</label>
                            <select
                                className="form-select"
                                value={selectedRating}
                                onChange={(e) => setSelectedRating(parseFloat(e.target.value))}
                                style={{ marginTop: "0.5rem", width: "220px" }}
                            >
                                <option value="0">Будь-який</option>
                                {[5, 4, 3, 2, 1].map((r) => (
                                    <option key={r} value={r}>⭐ {r}+</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {(selectedCategory || selectedRating > 0) && (
                        <button
                            className="btn btn-outline"
                            onClick={() => {
                                setSelectedCategory("");
                                setSelectedRating(0);
                            }}
                            style={{ marginTop: "1rem" }}
                        >
                            Скинути фільтри
                        </button>
                    )}
                </div>
            )}

            {/* Список курсів */}
            <div className="courses-grid">
                {loading && <p className="loading-message">Завантаження курсів...</p>}
                {error && <p className="error-message">{error}</p>}
                {!loading && !error && currentCourses.length === 0 && (
                    <p className="no-courses-message">Курсів не знайдено</p>
                )}
                {!loading && !error &&
                    currentCourses.map((c) => <CourseCard key={c.course_id} course={c} />)}
            </div>

            {/* Пагінація */}
            {totalPages > 1 && (
                <div className="pagination">
                    <button
                        className="pagination-btn"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                        ⬅ Назад
                    </button>

                    {[...Array(totalPages)].map((_, i) => (
                        <button
                            key={i}
                            className={`pagination-btn ${currentPage === i + 1 ? "active" : ""}`}
                            onClick={() => setCurrentPage(i + 1)}
                        >
                            {i + 1}
                        </button>
                    ))}

                    <button
                        className="pagination-btn"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >
                        Далі ➡
                    </button>
                </div>
            )}
        </div>
    );
}
