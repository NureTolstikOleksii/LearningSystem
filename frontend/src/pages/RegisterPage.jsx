import { useState } from "react";

export default function RegisterPage() {
    const [full_name, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("student");

    const handleRegister = (e) => {
        e.preventDefault();

        fetch("http://localhost:8080/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ full_name, email, password, role }),
        })
            .then(async (res) => {
                if (!res.ok) {
                    const msg = await res.text();
                    throw new Error(msg || "Помилка реєстрації");
                }
                return res.text();
            })
            .then((msg) => {
                alert(msg);
                window.location.href = "/login";
            })
            .catch((err) => alert(err.message));
    };

    return (
        <div className="page-container">
            <div className="add-course-block" style={{ maxWidth: "32rem" }}>
                <h2 className="add-course-title">Реєстрація користувача</h2>
                <form onSubmit={handleRegister} className="add-course-form">
                    <input
                        type="text"
                        placeholder="Повне ім'я"
                        value={full_name}
                        onChange={(e) => setFullName(e.target.value)}
                        className="form-input"
                        required
                    />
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
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="form-select"
                        required
                    >
                        <option value="student">Учень</option>
                        <option value="instructor">Викладач</option>
                    </select>

                    <button type="submit" className="btn btn-primary btn-full">
                        Зареєструватися
                    </button>
                </form>
                <p className="text-center" style={{ marginTop: "1rem", color: "#6b7280" }}>
                    Вже маєте акаунт?{" "}
                    <a href="/login" style={{ color: "#4f46e5", fontWeight: "600" }}>
                        Увійти
                    </a>
                </p>
            </div>
        </div>
    );
}
