package handlers

import (
	"LearningSystem/backend/db"
	"LearningSystem/backend/models"
	"encoding/json"
	"net/http"
)

// Реєстрація користувача
func RegisterUser(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	var user models.User
	err := json.NewDecoder(r.Body).Decode(&user)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	query := `INSERT INTO users (full_name, email, password, role, created_at)
			  VALUES ($1, $2, $3, $4, NOW()) RETURNING user_id`

	err = db.DB.QueryRow(query, user.FullName, user.Email, user.Password, user.Role).Scan(&user.UserID)
	if err != nil {
		http.Error(w, "Error creating user: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"message": "User registered successfully",
		"user_id": user.UserID,
	})
}

// Вхід користувача
func LoginUser(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	var creds struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	err := json.NewDecoder(r.Body).Decode(&creds)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	var user models.User
	query := `SELECT user_id, full_name, email, password, role FROM users WHERE email = $1`
	err = db.DB.QueryRow(query, creds.Email).Scan(
		&user.UserID,
		&user.FullName,
		&user.Email,
		&user.Password,
		&user.Role,
	)
	if err != nil {
		http.Error(w, "User not found", http.StatusUnauthorized)
		return
	}

	if creds.Password != user.Password {
		http.Error(w, "Invalid password", http.StatusUnauthorized)
		return
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"message":   "Login successful",
		"user_id":   user.UserID,
		"full_name": user.FullName,
		"role":      user.Role,
	})
}
