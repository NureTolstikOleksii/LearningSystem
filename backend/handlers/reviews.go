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

func GetReviews(w http.ResponseWriter, r *http.Request) {
	courseID := r.URL.Query().Get("course_id")
	if courseID == "" {
		http.Error(w, "course_id is required", http.StatusBadRequest)
		return
	}

	rows, err := db.DB.Query(`
		SELECT review_id, course_id, user_id, rating, comment, created_at 
		FROM reviews 
		WHERE course_id = $1 
		ORDER BY created_at DESC`, courseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var reviews []models.Review
	for rows.Next() {
		var rev models.Review
		err := rows.Scan(&rev.ReviewID, &rev.CourseID, &rev.UserID, &rev.Rating, &rev.Comment, &rev.CreatedAt)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		reviews = append(reviews, rev)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(reviews)
}

func AddReview(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	var rev models.Review
	if err := json.NewDecoder(r.Body).Decode(&rev); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	query := `INSERT INTO reviews (course_id, user_id, rating, comment, created_at)
			  VALUES ($1, $2, $3, $4, NOW())`
	_, err := db.DB.Exec(query, rev.CourseID, rev.UserID, rev.Rating, rev.Comment)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Асинхронно перераховуємо середній рейтинг курсу
	go recalculateCourseStats(rev.CourseID)

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"message": "Review added successfully"})
}

func UpdateReview(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPut {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	idStr := strings.TrimPrefix(r.URL.Path, "/update-review/")
	reviewID, err := strconv.Atoi(idStr)
	if err != nil || reviewID <= 0 {
		http.Error(w, "Invalid review ID", http.StatusBadRequest)
		return
	}

	var updated models.Review
	if err := json.NewDecoder(r.Body).Decode(&updated); err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		return
	}

	query := `UPDATE reviews 
			  SET rating = $1, comment = $2 
			  WHERE review_id = $3`
	_, err = db.DB.Exec(query, updated.Rating, updated.Comment, reviewID)
	if err != nil {
		http.Error(w, "Failed to update review: "+err.Error(), http.StatusInternalServerError)
		return
	}

	// Асинхронно оновлюємо статистику курсу
	go recalculateCourseStats(updated.CourseID)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Review updated successfully",
	})
}

func DeleteReview(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	idStr := strings.TrimPrefix(r.URL.Path, "/delete-review/")
	reviewID, err := strconv.Atoi(idStr)
	if err != nil || reviewID <= 0 {
		http.Error(w, "Invalid review ID", http.StatusBadRequest)
		return
	}

	// Знаходимо курс, до якого належить відгук
	var courseID int
	err = db.DB.QueryRow(`SELECT course_id FROM reviews WHERE review_id = $1`, reviewID).Scan(&courseID)
	if err != nil {
		http.Error(w, "Review not found", http.StatusNotFound)
		return
	}

	_, err = db.DB.Exec(`DELETE FROM reviews WHERE review_id = $1`, reviewID)
	if err != nil {
		http.Error(w, "Failed to delete review: "+err.Error(), http.StatusInternalServerError)
		return
	}

	// Асинхронно оновлюємо статистику курсу
	go recalculateCourseStats(courseID)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Review deleted successfully",
	})
}

// Асинхронне оновлення статистики курсу
func recalculateCourseStats(courseID int) {
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("Recovered from panic in recalculateCourseStats:", r)
		}
	}()

	// просто підраховуємо в фоні, нічого не записуємо в таблицю courses
	var avgRating float64
	var count int
	err := db.DB.QueryRow(`
		SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0), COUNT(*) 
		FROM reviews 
		WHERE course_id = $1;
	`, courseID).Scan(&avgRating, &count)
	if err != nil {
		fmt.Println("Error recalculating stats for course", courseID, ":", err)
		return
	}

	fmt.Printf("Course %d → average rating %.2f (from %d reviews)\n", courseID, avgRating, count)
}
