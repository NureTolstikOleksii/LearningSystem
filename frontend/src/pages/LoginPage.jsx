import { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const { login } = useContext(AuthContext);

    const handleLogin = (e) => {
        e.preventDefault();

        fetch("http://localhost:8080/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        })
            .then(async (res) => {
                if (!res.ok) {
                    const msg = await res.text();
                    throw new Error(msg);
                }
                return res.json();
            })
            .then((data) => {
                login(data);
                alert(`Вітаємо, ${data.full_name}!`);
                window.location.href = "/courses";
            })
            .catch((err) => alert(err.message));
    };

    return (
        <div className="page-container">
            <div className="add-course-block" style={{ maxWidth: "28rem" }}>
                <h2 className="add-course-title">Вхід до системи</h2>
                <form onSubmit={handleLogin} className="add-course-form">
                    <input
                        type="email"
                        placeholder="Електронна пошта"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="form-input"
                        required
                    />
                    <input
                        type="password"
                        placeholder="Пароль"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="form-input"
                        required
                    />
                    <button type="submit" className="btn btn-primary btn-full">
                        Увійти
                    </button>
                </form>
                <p className="text-center" style={{ marginTop: "1rem", color: "#6b7280" }}>
                    Немає акаунта?{" "}
                    <a href="/register" style={{ color: "#4f46e5", fontWeight: "600" }}>
                        Зареєструватися
                    </a>
                </p>
            </div>
        </div>
    );
}
