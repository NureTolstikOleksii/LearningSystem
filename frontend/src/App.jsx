import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useContext } from "react";
import { AuthProvider, AuthContext } from "./context/AuthContext";

import Header from "./components/Header";
import CoursesPage from "./pages/CoursesPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CourseDetailPage from "./pages/CourseDetailPage";
import MyCoursesPage from "./pages/MyCoursesPage";
import CourseEditPage from "./pages/CourseEditPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import FavoritesPage from "./pages/FavoritesPage";
import SubscriptionsPage from "./pages/SubscriptionsPage.jsx";

function AppContent() {
    const { user } = useContext(AuthContext);

    return (
        <>
            <Header />
            <Routes>
                <Route path="/" element={<CoursesPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:courseId" element={<CourseDetailPage />} />
                <Route path="/my-courses" element={<MyCoursesPage />} />
                <Route path="/my-courses/edit/:courseId" element={<CourseEditPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/favorites" element={<FavoritesPage userId={user?.user_id} />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/subscriptions" element={<SubscriptionsPage />} />
            </Routes>
        </>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <Router>
                <AppContent />
            </Router>
        </AuthProvider>
    );
}
