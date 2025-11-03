package handlers

import (
	"LearningSystem/backend/db"
	"LearningSystem/backend/models"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
)

func RegisterCourse(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	var reg models.Registration
	if err := json.NewDecoder(r.Body).Decode(&reg); err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		return
	}

	// Перевіряємо, чи користувач уже зареєстрований на курс
	var count int
	err := db.DB.QueryRow(`
		SELECT COUNT(*) FROM registrations
		WHERE user_id = $1 AND course_id = $2
	`, reg.UserID, reg.CourseID).Scan(&count)
	if err != nil {
		http.Error(w, "Database check error: "+err.Error(), http.StatusInternalServerError)
		return
	}

	if count > 0 {
		http.Error(w, "Ви вже зареєстровані на цей курс", http.StatusConflict)
		return
	}

	_, err = db.DB.Exec(`
		INSERT INTO registrations (user_id, course_id, registration_date, status)
		VALUES ($1, $2, NOW(), 'active')
	`, reg.UserID, reg.CourseID)
	if err != nil {
		http.Error(w, "Database insert error: "+err.Error(), http.StatusInternalServerError)
		return
	}

	// Асинхронно оновлюємо статистику курсу
	go recalculateCourseSubscribers(reg.CourseID)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Підписка успішно оформлена",
	})
}

func UnregisterCourse(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	parts := strings.Split(strings.TrimPrefix(r.URL.Path, "/unregister-course/"), "/")
	if len(parts) != 2 {
		http.Error(w, "Invalid parameters", http.StatusBadRequest)
		return
	}

	userID, err1 := strconv.Atoi(parts[0])
	courseID, err2 := strconv.Atoi(parts[1])
	if err1 != nil || err2 != nil {
		http.Error(w, "Invalid user or course ID", http.StatusBadRequest)
		return
	}

	result, err := db.DB.Exec(`
		DELETE FROM registrations
		WHERE user_id = $1 AND course_id = $2
	`, userID, courseID)
	if err != nil {
		http.Error(w, "Database error: "+err.Error(), http.StatusInternalServerError)
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		http.Error(w, "No active registration found", http.StatusNotFound)
		return
	}

	go recalculateCourseSubscribers(courseID)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Ви успішно відписалися від курсу",
	})
}

// Перевірка статусу
func CheckRegistration(w http.ResponseWriter, r *http.Request) {
	userID := r.URL.Query().Get("user_id")
	courseID := r.URL.Query().Get("course_id")

	if userID == "" || courseID == "" {
		http.Error(w, "user_id and course_id required", http.StatusBadRequest)
		return
	}

	var count int
	err := db.DB.QueryRow(`
		SELECT COUNT(*) FROM registrations
		WHERE user_id = $1 AND course_id = $2
	`, userID, courseID).Scan(&count)
	if err != nil {
		http.Error(w, "Database error: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]bool{
		"registered": count > 0,
	})
}

func GetSubscriptions(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	userID := r.URL.Query().Get("user_id")
	if userID == "" {
		http.Error(w, "Missing user_id", http.StatusBadRequest)
		return
	}

	rows, err := db.DB.Query(`
		SELECT 
			c.course_id,
			c.title,
			c.description,
			COALESCE(cat.name, '') AS category_name,
			COUNT(r2.user_id) AS subscribers_count,
			COALESCE(AVG(rv.rating), 0) AS average_rating
		FROM registrations r
		JOIN courses c ON r.course_id = c.course_id
		LEFT JOIN categories cat ON c.category_id = cat.category_id
		LEFT JOIN registrations r2 ON c.course_id = r2.course_id
		LEFT JOIN reviews rv ON c.course_id = rv.course_id
		WHERE r.user_id = $1
		GROUP BY c.course_id, cat.name
	`, userID)
	if err != nil {
		http.Error(w, "Database error: "+err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	type Subscription struct {
		CourseID         int      `json:"course_id"`
		Title            string   `json:"title"`
		Description      string   `json:"description"`
		CategoryName     string   `json:"category_name"`
		SubscribersCount int      `json:"subscribers_count"`
		AverageRating    *float64 `json:"average_rating"`
	}

	var subscriptions []Subscription
	for rows.Next() {
		var s Subscription
		err := rows.Scan(
			&s.CourseID,
			&s.Title,
			&s.Description,
			&s.CategoryName,
			&s.SubscribersCount,
			&s.AverageRating,
		)
		if err != nil {
			http.Error(w, "Row scan error: "+err.Error(), http.StatusInternalServerError)
			return
		}
		subscriptions = append(subscriptions, s)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(subscriptions)
}

// Фонова функція оновлення статистики
func recalculateCourseSubscribers(courseID int) {
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("Recovered from panic in recalculateCourseSubscribers:", r)
		}
	}()

	var count int
	err := db.DB.QueryRow(`
		SELECT COUNT(*) FROM registrations WHERE course_id = $1
	`, courseID).Scan(&count)
	if err != nil {
		fmt.Println("Error recalculating subscribers for course", courseID, ":", err)
		return
	}

	fmt.Printf("Course %d → %d active subscribers\n", courseID, count)
}
