package handlers

import (
	"LearningSystem/backend/db"
	"LearningSystem/backend/models"
	"encoding/json"
	"net/http"
)

func GetCategories(w http.ResponseWriter, r *http.Request) {
	rows, err := db.DB.Query(`
        SELECT category_id, name, description
        FROM categories
        ORDER BY name`)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()
	var categories []models.Category

	for rows.Next() {
		var c models.Category
		err := rows.Scan(&c.CategoryID, &c.Name, &c.Description)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		categories = append(categories, c)
	}

	if err = rows.Err(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(categories)
}
