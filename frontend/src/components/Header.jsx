import { Link } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import "./Header.css";

export default function Header() {
    const { user, logout } = useContext(AuthContext);

    return (
        <header className="header">
            <div className="logo">Learning System</div>

            <nav className="nav">
                <Link to="/courses">Курси</Link>

                {user ? (
                    <>
                        {user.role === "instructor" && (
                            <>
                                <Link to="/my-courses">Мої курси</Link>
                                <Link to="/analytics">Аналітика</Link>
                            </>
                        )}
                        {user.role === "student" && (
                            <Link to="/subscriptions">Мої підписки</Link>
                        )}
                        <Link to="/favorites">Обрані</Link>

                        <span className="username">👋 {user.full_name}</span>
                        <button className="logout-btn" onClick={logout}>
                            Вийти
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login">Вхід</Link>
                        <Link to="/register">Реєстрація</Link>
                    </>
                )}
            </nav>
        </header>
    );
}
