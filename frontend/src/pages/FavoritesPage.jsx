import React, { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import CourseCard from "../components/CourseCard";

export default function FavoritesPage() {
    const { user } = useContext(AuthContext);
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        fetch(`http://localhost:8080/favorites?user_id=${user.user_id}`)
            .then((res) => res.json())
            .then((data) => {
                setFavorites(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Помилка при завантаженні обраних:", err);
                setFavorites([]);
                setLoading(false);
            });
    }, [user]);

    if (!user)
        return (
            <div className="page-container text-center">
                <div className="page-message error-message">
                    Увійдіть у систему, щоб переглянути обрані курси.
                </div>
            </div>
        );

    if (loading)
        return (
            <div className="page-container text-center">
                <p className="loading-message">Завантаження обраних курсів...</p>
            </div>
        );

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Обрані курси</h1>
                <p className="subtitle">
                    Переглянь свої улюблені курси
                </p>
            </div>

            {favorites.length === 0 ? (
                <div className="page-message">
                    У вас ще немає обраних курсів.
                </div>
            ) : (
                <div className="courses-grid">
                    {favorites.map((fav) => (
                        <CourseCard key={fav.course_id} course={fav} />
                    ))}
                </div>
            )}
        </div>
    );
}
