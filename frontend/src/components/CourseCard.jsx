import { Link } from "react-router-dom";
import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { Heart } from "lucide-react";

const icons = {
    User: (props) => (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    ),
};

export default function CourseCard({ course }) {
    const coursePath = `/courses/${course.course_id}`;
    const { user } = useContext(AuthContext);
    const [isFavorite, setIsFavorite] = useState(false);
    const rating =
        typeof course.average_rating === "number"
            ? course.average_rating.toFixed(1)
            : course.average_rating?.Valid
                ? parseFloat(course.average_rating.Float64).toFixed(1)
                : "N/A";

    useEffect(() => {
        if (!user) return;
        fetch(`http://localhost:8080/favorites?user_id=${user.user_id}`)
            .then((res) => res.json())
            .then((data) => {
                setIsFavorite(data.some((f) => f.course_id === course.course_id));
            })
            .catch(() => {});
    }, [user, course.course_id]);

    const toggleFavorite = async (e) => {
        e.preventDefault();

        if (!user) {
            alert("Спочатку увійдіть у систему!");
            return;
        }

        if (isFavorite) {
            await fetch(`http://localhost:8080/favorite`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: user.user_id,
                    course_id: course.course_id,
                }),
            });
            setIsFavorite(false);
        } else {
            await fetch(`http://localhost:8080/favorite`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: user.user_id,
                    course_id: course.course_id,
                }),
            });
            setIsFavorite(true);
        }
    };

    return (
        <Link to={coursePath} className="course-link">
            <div className="course-card" style={{ position: "relative" }}>
                {/* Сердечко */}
                <Heart
                    onClick={toggleFavorite}
                    className="favorite-icon"
                    fill={isFavorite ? "#ef4444" : "none"}
                    color={isFavorite ? "#ef4444" : "#9ca3af"}
                    style={{
                        position: "absolute",
                        top: "12px",
                        right: "12px",
                        cursor: "pointer",
                        transition: "all 0.2s ease-in-out",
                    }}
                />

                <span className="course-category-tag">
                    {course.category_name || "Категорія не вказана"}
                </span>
                <h3 className="course-card-title">{course.title}</h3>
                <p className="course-card-description">
                    {course.description
                        ? `${course.description.substring(0, 100)}${
                            course.description.length > 100 ? "..." : ""
                        }`
                        : "Опис відсутній."}
                </p>

                <div className="course-card-meta">
                    <div className="course-card-rating">⭐ {rating}</div>
                    <div className="course-card-subscribers">
                        <icons.User className="icon" />
                        {course.subscribers_count || 0} підписник(ів)
                    </div>
                </div>
            </div>
        </Link>
    );
}
