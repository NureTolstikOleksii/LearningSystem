package handlers

import (
	"LearningSystem/backend/db"
	"LearningSystem/backend/models"
	"encoding/json"
	"net/http"
	"strconv"
)

// модулі для конкретного курсу
func GetModulesByCourse(w http.ResponseWriter, r *http.Request) {
	courseID := r.URL.Query().Get("course_id")
	if courseID == "" {
		http.Error(w, "Course ID is required", http.StatusBadRequest)
		return
	}

	rows, err := db.DB.Query(`
        SELECT module_id, course_id, title, content, duration_minutes, order_number, created_at
        FROM modules 
        WHERE course_id = $1 
        ORDER BY order_number`, courseID)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var modules []models.Module
	for rows.Next() {
		var m models.Module
		err := rows.Scan(&m.ModuleID, &m.CourseID, &m.Title, &m.Content, &m.DurationMinutes, &m.OrderNumber, &m.CreatedAt)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		modules = append(modules, m)
	}

	if err = rows.Err(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(modules)
}

func CreateModule(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	var m models.Module
	err := json.NewDecoder(r.Body).Decode(&m)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Присвоєння порядкового номера
	var maxOrder int
	_ = db.DB.QueryRow("SELECT COALESCE(MAX(order_number), 0) FROM modules WHERE course_id = $1", m.CourseID).Scan(&maxOrder)
	m.OrderNumber = maxOrder + 1

	query := `
        INSERT INTO modules (course_id, title, content, duration_minutes, order_number, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING module_id`

	err = db.DB.QueryRow(query, m.CourseID, m.Title, m.Content, m.DurationMinutes, m.OrderNumber).Scan(&m.ModuleID)
	if err != nil {
		http.Error(w, "Error creating module: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(m)
}

func UpdateModule(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPut {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	path := r.URL.Path
	moduleIDStr := path[len("/module/"):]
	moduleID, err := strconv.Atoi(moduleIDStr)
	if err != nil {
		http.Error(w, "Invalid module ID", http.StatusBadRequest)
		return
	}

	var m models.Module
	err = json.NewDecoder(r.Body).Decode(&m)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	query := `
        UPDATE modules 
        SET title=$1, content=$2, duration_minutes=$3, order_number=$4 
        WHERE module_id=$5`

	result, err := db.DB.Exec(query, m.Title, m.Content, m.DurationMinutes, m.OrderNumber, moduleID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		http.Error(w, "Module not found or no changes made", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Module updated successfully"})
}

func DeleteModule(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	path := r.URL.Path
	moduleIDStr := path[len("/module/"):]
	moduleID, err := strconv.Atoi(moduleIDStr)
	if err != nil {
		http.Error(w, "Invalid module ID", http.StatusBadRequest)
		return
	}

	query := `DELETE FROM modules WHERE module_id=$1`
	result, err := db.DB.Exec(query, moduleID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		http.Error(w, "Module not found", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Module deleted successfully"})
}
