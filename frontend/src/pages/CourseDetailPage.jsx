import { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const icons = {
    Edit: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="M15 5l4 4"/></svg>,
    Trash: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>,
    Plus: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
    Heart: (props) => (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="30" height="30"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06
                 a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78
                 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
    ),
};

export default function CourseDetailPage() {
    const { courseId } = useParams();
    const { user } = useContext(AuthContext);

    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isRegistered, setIsRegistered] = useState(false);

    // Форма нового відгуку
    const [newReview, setNewReview] = useState({ rating: 5, comment: "" });
    const [submitting, setSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    // Редагування
    const [editingReview, setEditingReview] = useState(null);
    const [editComment, setEditComment] = useState("");
    const [editRating, setEditRating] = useState(5);
    const [isFavorite, setIsFavorite] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState(false);

    useEffect(() => {
        const fetchCourseData = async () => {
            try {
                const courseRes = await fetch(`http://localhost:8080/courses/${courseId}`);
                if (!courseRes.ok) throw new Error("Курс не знайдено");
                const courseData = await courseRes.json();
                setCourse(courseData);

                const modulesRes = await fetch(`http://localhost:8080/modules?course_id=${courseId}`);
                const modulesData = await modulesRes.json();
                setModules(Array.isArray(modulesData) ? modulesData : []);

                const reviewsRes = await fetch(`http://localhost:8080/reviews?course_id=${courseId}`);
                const reviewsData = await reviewsRes.json();
                setReviews(Array.isArray(reviewsData) ? reviewsData : []);

                if (user) {
                    const favRes = await fetch(`http://localhost:8080/favorites?user_id=${user.user_id}`);
                    const favData = await favRes.json();
                    const isFav = Array.isArray(favData) && favData.some(f => Number(f.course_id) === Number(courseId));
                    setIsFavorite(isFav);

                    if (user.role === "student") {
                        const checkRes = await fetch(
                            `http://localhost:8080/check-registration?user_id=${user.user_id}&course_id=${courseId}`
                        );
                        if (checkRes.ok) {
                            const { registered } = await checkRes.json();
                            setIsRegistered(registered);
                        }
                    }
                }

                setLoading(false);
            } catch (err) {
                console.error("Помилка при завантаженні курсу:", err);
                setError(err.message);
                setLoading(false);
            }
        };

        fetchCourseData();
    }, [courseId, user?.user_id]);


    const toggleFavorite = async () => {
        if (!user) {
            alert("Увійдіть у систему, щоб додати курс в обрані.");
            return;
        }
        if (!course) return;

        setFavoriteLoading(true);

        try {
            const payload = {
                user_id: user.user_id,
                course_id: course.course_id || Number(courseId),
            };

            if (!isFavorite) {
                await fetch("http://localhost:8080/favorite", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                setIsFavorite(true);
            } else {
                await fetch("http://localhost:8080/favorite", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                setIsFavorite(false);
            }
        } catch (err) {
            alert("Помилка при оновленні обраного: " + err.message);
        } finally {
            setFavoriteLoading(false);
        }
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (newReview.comment.trim() === "") return;

        setSubmitting(true);
        setSuccessMessage("");

        try {
            const res = await fetch(`http://localhost:8080/add-review`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    course_id: parseInt(courseId),
                    rating: newReview.rating,
                    comment: newReview.comment,
                    user_id: user.user_id,
                }),
            });

            if (!res.ok) throw new Error("Не вдалося залишити відгук");

            const createdReview = await res.json();

            if (!createdReview || !createdReview.review_id) {
                const refreshed = await fetch(`http://localhost:8080/reviews?course_id=${courseId}`).then((r) => r.json());
                setReviews(Array.isArray(refreshed) ? refreshed : []);
            } else {
                setReviews((prev) => [createdReview, ...prev]);
            }

            setNewReview({ rating: 5, comment: "" });
            setSuccessMessage("Дякуємо! Ваш відгук успішно додано.");
        } catch (err) {
            alert("Помилка: " + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditStart = (review) => {
        setEditingReview(review);
        setEditComment(review.comment);
        setEditRating(review.rating);
    };

    const handleEditSave = async () => {
        try {
            const res = await fetch(`http://localhost:8080/update-review/${editingReview.review_id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    rating: editRating,
                    comment: editComment,
                }),
            });

            if (!res.ok) throw new Error("Не вдалося оновити відгук");

            setReviews((prev) =>
                prev.map((r) =>
                    r.review_id === editingReview.review_id
                        ? { ...r, rating: editRating, comment: editComment }
                        : r
                )
            );
            setEditingReview(null);
        } catch (err) {
            alert("Помилка: " + err.message);
        }
    };

    const handleDelete = async (reviewId) => {
        if (!window.confirm("Ви дійсно хочете видалити цей відгук?")) return;

        try {
            const res = await fetch(`http://localhost:8080/delete-review/${reviewId}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Не вдалося видалити відгук");
            setReviews((prev) => prev.filter((r) => r.review_id !== reviewId));
        } catch (err) {
            alert("Помилка: " + err.message);
        }
    };

    if (loading) return <div className="page-container loading-message">Завантаження...</div>;
    if (error) return <div className="page-container error-message">{error}</div>;

    const rating = course.average_rating?.Valid
        ? parseFloat(course.average_rating.Float64).toFixed(1)
        : "Без оцінки";

    return (
        <div className="page-container course-detail">
            <header className="page-header">
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "1rem" }}>
                    <h1>{course.title}</h1>
                    {user && (
                        <button
                            onClick={toggleFavorite}
                            disabled={favoriteLoading}
                            style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                padding: "4px",
                                color: isFavorite ? "#ef4444" : "#9ca3af",
                                transition: "color 0.2s ease",
                            }}
                            title={isFavorite ? "Видалити з обраного" : "Додати в обрані"}
                        >
                            <icons.Heart
                                width="40"
                                height="40"
                                style={{
                                    fill: isFavorite ? "#ef4444" : "none",
                                    stroke: isFavorite ? "#ef4444" : "#6b7280",
                                    filter: isFavorite ? "drop-shadow(0 0 4px rgba(239,68,68,0.6))" : "none",
                                    transition: "all 0.2s ease",
                                    marginTop: "25px",
                                }}
                            />
                        </button>
                    )}
                </div>
                <p className="subtitle">
                    Категорія: {course.category_name || "Невідома"} | Рейтинг: ⭐ {rating}
                </p>
            </header>

            <section className="add-course-block">
                <h2 className="add-course-title">Про курс</h2>
                <p className="course-description">{course.description}</p>
                <p className="course-meta">
                    Вчитель ID: {course.instructor_id} <br />
                    Створено: {new Date(course.created_at).toLocaleDateString("uk-UA")}
                </p>

                {user && user.role === "student" && (
                    <div className="enroll-section">
                        {isRegistered ? (
                            <button
                                className="btn btn-delete btn-full"
                                onClick={async () => {
                                    if (!window.confirm("Ви впевнені, що хочете відписатися від курсу?")) return;
                                    try {
                                        const res = await fetch(
                                            `http://localhost:8080/unregister-course/${user.user_id}/${course.course_id}`,
                                            { method: "DELETE" }
                                        );
                                        if (!res.ok) throw new Error("Не вдалося відписатися");
                                        const data = await res.json();
                                        alert(data.message);
                                        setIsRegistered(false);
                                    } catch (err) {
                                        alert("Помилка: " + err.message);
                                    }
                                }}
                            >
                                Відписатися від курсу
                            </button>
                        ) : (
                            <button
                                className="btn btn-primary btn-full"
                                onClick={async () => {
                                    try {
                                        const res = await fetch("http://localhost:8080/register-course", {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({
                                                user_id: user.user_id,
                                                course_id: course.course_id,
                                            }),
                                        });

                                        if (res.status === 409) {
                                            alert("Ви вже зареєстровані на цей курс!");
                                            setIsRegistered(true);
                                            return;
                                        }

                                        if (!res.ok) throw new Error("Не вдалося підписатися на курс");

                                        const data = await res.json();
                                        alert(data.message);
                                        setIsRegistered(true);
                                    } catch (err) {
                                        alert("Помилка: " + err.message);
                                    }
                                }}
                            >
                                Підписатися на курс
                            </button>
                        )}
                    </div>
                )}
                {!user && (
                    <p className="not-logged-message">
                        <a href="/login">Увійдіть</a> у систему, щоб підписатися на курс.
                    </p>
                )}
            </section>

            {/* Модулі */}
            <section className="add-course-block">
                <h2 className="add-course-title">Модулі ({modules.length})</h2>
                {modules.length === 0 ? (
                    <p className="no-courses-message">Цей курс ще не має модулів.</p>
                ) : (
                    <div className="modules-list">
                        {modules.map((m, i) => (
                            <div key={m.module_id || i} className="module-card">
                                <div className="module-header">
                                    <h3>{m.order_number}. {m.title}</h3>
                                    <span className="module-duration">{m.duration_minutes} хв</span>
                                </div>
                                <p className="module-content">{m.content}</p>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Відгуки */}
            <section className="add-course-block">
                <h2 className="add-course-title">Відгуки ({reviews.length})</h2>

                {user ? (
                    <form onSubmit={handleReviewSubmit} className="review-form">
                        <label>
                            Оцінка:
                            <select
                                value={newReview.rating}
                                onChange={(e) => setNewReview({ ...newReview, rating: parseInt(e.target.value) })}
                                className="form-select"
                            >
                                {[5, 4, 3, 2, 1].map((r) => (
                                    <option key={r} value={r}>⭐ {r}</option>
                                ))}
                            </select>
                        </label>

                        <textarea
                            className="form-textarea"
                            placeholder="Напишіть свій коментар..."
                            value={newReview.comment}
                            onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                            required
                        />

                        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                            <icons.Plus className="icon-sm-left" /> {submitting ? "Надсилається..." : "Надіслати відгук"}
                        </button>

                        {successMessage && <p className="success-message">{successMessage}</p>}
                    </form>
                ) : (
                    <p className="not-logged-message">
                        Щоб залишити відгук, будь ласка, <a href="/login">увійдіть</a> у систему.
                    </p>
                )}

                {reviews.length === 0 ? (
                    <p className="no-courses-message">Поки немає відгуків.</p>
                ) : (
                    <div className="reviews-list">
                        {reviews.map((r) => (
                            <div key={r.review_id} className="review-card">
                                <div className="review-header">
                                    <strong>{r.full_name || `Користувач №${r.user_id}`}</strong>
                                    <span className="review-rating">⭐ {r.rating}</span>
                                </div>

                                {/* Форма редагування */}
                                {editingReview?.review_id === r.review_id ? (
                                    <form onSubmit={(e) => { e.preventDefault(); handleEditSave(); }} className="review-form">
                                        <label>
                                            Оцінка:
                                            <select
                                                value={editRating}
                                                onChange={(e) => setEditRating(parseInt(e.target.value))}
                                                className="form-select"
                                            >
                                                {[5, 4, 3, 2, 1].map((num) => (
                                                    <option key={num} value={num}>⭐ {num}</option>
                                                ))}
                                            </select>
                                        </label>

                                        <textarea
                                            className="form-textarea"
                                            value={editComment}
                                            onChange={(e) => setEditComment(e.target.value)}
                                            required
                                        />

                                        <div className="form-actions">
                                            <button type="submit" className="btn btn-secondary">Зберегти</button>
                                        </div>
                                    </form>
                                ) : (
                                    <p className="review-text">{r.comment}</p>
                                )}

                                <small className="review-date">
                                    {new Date(r.created_at).toLocaleDateString("uk-UA")}
                                </small>

                                {user && r.user_id === user.user_id && !editingReview && (
                                    <div className="review-actions">
                                        <button className="btn btn-edit" onClick={() => handleEditStart(r)}>
                                            <icons.Edit className="icon-sm-left" /> Редагувати
                                        </button>
                                        <button className="btn btn-delete" onClick={() => handleDelete(r.review_id)}>
                                            <icons.Trash className="icon-sm-left" /> Видалити
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
