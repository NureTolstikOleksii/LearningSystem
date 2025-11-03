import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "../index.css";

export default function SubscriptionsPage() {
    const { user } = useContext(AuthContext);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        fetch(`http://localhost:8080/subscriptions?user_id=${user.user_id}`)
            .then((res) => res.json())
            .then((data) => {
                setCourses(data);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Error loading subscriptions:", err);
                setLoading(false);
            });
    }, [user]);

    if (!user) {
        return (
            <div className="page-container">
                <div className="page-message error-message">
                    Увійдіть у систему, щоб переглядати підписки.
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="page-container loading-message">
                Завантаження підписок...
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Мої підписки</h1>
                <p className="subtitle">
                    Перегляньте курси, на які ви підписалися.
                </p>
            </div>

            {courses.length === 0 ? (
                <div className="page-message">
                    Ви ще не підписалися на жоден курс.
                </div>
            ) : (
                <div className="courses-grid">
                    {courses.map((course) => (
                        <Link
                            to={`/courses/${course.course_id}`}
                            key={course.course_id}
                            className="course-link"
                        >
                            <div className="course-card">
                                <span className="course-category-tag">
                                    {course.category_name || "Категорія не вказана"}
                                </span>
                                <h3 className="course-card-title">{course.title}</h3>
                                <p className="course-card-description">
                                    {course.description?.substring(0, 100) || "Опис відсутній."}
                                </p>
                                <div className="course-card-meta">
                                    <div className="course-card-rating">
                                        ⭐ {typeof course.average_rating === "number"
                                        ? course.average_rating.toFixed(1)
                                        : course.average_rating?.Float64
                                            ? parseFloat(course.average_rating.Float64).toFixed(1)
                                            : "N/A"}
                                    </div>
                                    <div className="course-card-subscribers">
                                        👥 {course.subscribers_count || 0} підписник(ів)
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
