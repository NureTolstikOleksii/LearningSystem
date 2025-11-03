import React, { useEffect, useState } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, BarChart, Bar,
} from "recharts";
import {
    TrendingUp, TrendingDown, Star, Scale,
    Award, GraduationCap, CalendarDays, MessageSquare,
    FileText, FileSpreadsheet
} from "lucide-react";

const AnalyticsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("http://localhost:8080/analytics")
            .then((res) => res.json())
            .then((res) => {
                setData(res);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Error loading analytics:", err);
                setLoading(false);
            });
    }, []);

    if (loading)
        return (
            <div className="page-container text-center">
                <p className="loading-message">Завантаження аналітики...</p>
            </div>
        );

    if (!data)
        return (
            <div className="page-container text-center">
                <div className="page-message error-message">
                    Не вдалося завантажити дані.
                </div>
            </div>
        );

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Аналітика системи навчання</h1>
                <p className="subtitle">
                    Переглянь основні показники активності користувачів і курсів
                </p>

                <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem", justifyContent: "center" }}>
                    <button
                        className="download-btn pdf"
                        onClick={() => window.open("http://localhost:8080/download-report?format=pdf", "_blank")}
                    >
                        <FileText className="icon-left" />
                        Завантажити PDF
                    </button>

                    <button
                        className="download-btn csv"
                        onClick={() => window.open("http://localhost:8080/download-report?format=csv", "_blank")}
                    >
                        <FileSpreadsheet className="icon-left" />
                        Завантажити CSV
                    </button>
                </div>
            </div>

            {/* ОСНОВНІ СТАТИСТИКИ */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "1.25rem",
                    marginBottom: "2.5rem",
                }}
            >
                <StatCard icon={<TrendingUp className="icon" />} title="Найактивніший день" value={data.max_day} />
                <StatCard icon={<TrendingDown className="icon" />} title="Найспокійніший день" value={data.min_day} />
                <StatCard icon={<Star className="icon" />} title="Середній рейтинг" value={data.avg_check?.toFixed(2)} />
                {/*<StatCard icon={<Scale className="icon" />} title="Медіанний рейтинг" value={data.median_check?.toFixed(2)} />*/}
                <StatCard icon={<Award className="icon" />} title="Топ курс" value={data.top_product} />
                <StatCard icon={<GraduationCap className="icon" />} title="Найвищий рейтинг" value={data.top_rated} />
            </div>

            {/* ГРАФІК 1: Реєстрації */}
            <section className="add-course-block" style={{ marginBottom: "2rem" }}>
                <div className="add-course-title">
                    <CalendarDays className="icon" />
                    Кількість реєстрацій по днях
                </div>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={data.daily_registrations}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Line
                            type="monotone"
                            dataKey="count"
                            stroke="#6366f1"
                            strokeWidth={3}
                            dot={{ r: 3 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </section>

            {/* ГРАФІК 2: Відгуки */}
            <section className="add-course-block">
                <div className="add-course-title">
                    <MessageSquare className="icon" />
                    Кількість відгуків по курсах
                </div>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data.reviews_per_course}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="course" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </section>
        </div>
    );
};

const StatCard = ({ icon, title, value }) => (
    <div
        style={{
            background: "#fff",
            borderRadius: "0.75rem",
            padding: "1.5rem 1rem",
            textAlign: "center",
            border: "1px solid #e5e7eb",
            boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
            transition: "transform 0.2s ease, box-shadow 0.2s ease",
        }}
        className="fade-in"
    >
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "0.75rem" }}>
            {icon}
        </div>
        <h3 style={{ fontSize: "1rem", color: "#1e293b", marginBottom: "0.5rem" }}>{title}</h3>
        <p style={{ fontWeight: "600", color: "#4f46e5", fontSize: "1.1rem" }}>{value || "-"}</p>
    </div>
);

export default AnalyticsPage;
