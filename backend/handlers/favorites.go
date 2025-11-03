package handlers

import (
	"encoding/json"
	"net/http"
	"sync"

	"LearningSystem/backend/db"
	"LearningSystem/backend/models"
)

func GetFavorites(w http.ResponseWriter, r *http.Request) {
	userID := r.URL.Query().Get("user_id")
	if userID == "" {
		http.Error(w, "Missing user_id", http.StatusBadRequest)
		return
	}

	// Отримуємо ID курсів користувача
	courseRows, err := db.DB.Query(`SELECT course_id FROM favorites WHERE user_id = $1`, userID)
	if err != nil {
		http.Error(w, "Database error: "+err.Error(), http.StatusInternalServerError)
		return
	}
	defer courseRows.Close()

	var courseIDs []int
	for courseRows.Next() {
		var id int
		if err := courseRows.Scan(&id); err == nil {
			courseIDs = append(courseIDs, id)
		}
	}

	if len(courseIDs) == 0 {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode([]interface{}{})
		return
	}

	// Канал для результатів
	type courseResult struct {
		Data map[string]interface{}
		Err  error
	}

	resultCh := make(chan courseResult, len(courseIDs))
	var wg sync.WaitGroup

	// Паралельно вантажимо інформацію про кожен курс
	for _, id := range courseIDs {
		wg.Add(1)
		go func(cid int) {
			defer wg.Done()

			row := db.DB.QueryRow(`
				SELECT 
					c.course_id,
					c.title,
					c.description,
					c.category_id,
					cat.name AS category_name,
					COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS average_rating,
					COUNT(DISTINCT reg.registration_id) AS subscribers_count
				FROM courses c
				JOIN categories cat ON c.category_id = cat.category_id
				LEFT JOIN reviews r ON c.course_id = r.course_id
				LEFT JOIN registrations reg ON c.course_id = reg.course_id
				WHERE c.course_id = $1
				GROUP BY c.course_id, cat.name;
			`, cid)

			var c models.Course
			var categoryName string
			var avgRating float64
			var subscribersCount int

			err := row.Scan(
				&c.CourseID,
				&c.Title,
				&c.Description,
				&c.CategoryID,
				&categoryName,
				&avgRating,
				&subscribersCount,
			)
			if err != nil {
				resultCh <- courseResult{Err: err}
				return
			}

			resultCh <- courseResult{
				Data: map[string]interface{}{
					"course_id":         c.CourseID,
					"title":             c.Title,
					"description":       c.Description,
					"category_name":     categoryName,
					"average_rating":    avgRating,
					"subscribers_count": subscribersCount,
				},
			}
		}(id)
	}

	go func() {
		wg.Wait()
		close(resultCh)
	}()

	//  результати
	var favorites []map[string]interface{}
	for res := range resultCh {
		if res.Err != nil {
			continue
		}
		favorites = append(favorites, res.Data)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(favorites)
}

func AddFavorite(w http.ResponseWriter, r *http.Request) {
	var fav models.Favorite
	err := json.NewDecoder(r.Body).Decode(&fav)
	if err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}

	_, err = db.DB.Exec(`
        INSERT INTO favorites (user_id, course_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, course_id) DO NOTHING;
    `, fav.UserID, fav.CourseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "added"})
}

func DeleteFavorite(w http.ResponseWriter, r *http.Request) {
	var fav models.Favorite
	err := json.NewDecoder(r.Body).Decode(&fav)
	if err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}

	_, err = db.DB.Exec(`
        DELETE FROM favorites
        WHERE user_id = $1 AND course_id = $2;
    `, fav.UserID, fav.CourseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "removed"})
}
