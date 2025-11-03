package handlers

import (
	"LearningSystem/backend/db"
	"LearningSystem/backend/models"
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
)

func GetCourses(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("search")
	category := r.URL.Query().Get("category")

	baseQuery := `
        SELECT 
            c.course_id, c.title, c.description, c.category_id, c.instructor_id, c.created_at, 
            cat.name AS category_name, 
            AVG(r.rating) AS average_rating,
            COUNT(DISTINCT reg.registration_id) AS subscribers_count
        FROM 
            courses c
        LEFT JOIN 
            categories cat ON c.category_id = cat.category_id
        LEFT JOIN 
            reviews r ON c.course_id = r.course_id
        LEFT JOIN 
            registrations reg ON c.course_id = reg.course_id
    `

	var query string
	var args []interface{}

	if search != "" {
		query = baseQuery + ` WHERE c.title ILIKE '%' || $1 || '%' GROUP BY c.course_id, cat.name ORDER BY c.course_id`
		args = append(args, search)
	} else if category != "" {
		query = baseQuery + ` WHERE c.category_id = $1 GROUP BY c.course_id, cat.name ORDER BY c.course_id`
		args = append(args, category)
	} else {
		query = baseQuery + ` GROUP BY c.course_id, cat.name ORDER BY c.course_id`
	}

	rows, err := db.DB.Query(query, args...)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var courses []models.Course
	for rows.Next() {
		var c models.Course
		err := rows.Scan(
			&c.CourseID, &c.Title, &c.Description, &c.CategoryID, &c.InstructorID, &c.CreatedAt,
			&c.CategoryName, &c.AverageRating, &c.SubscribersCount,
		)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		courses = append(courses, c)
	}

	if err = rows.Err(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(courses)
}

func GetCourseDetail(w http.ResponseWriter, r *http.Request) {
	path := r.URL.Path
	courseID := path[len("/courses/"):]

	if courseID == "" {
		http.Error(w, "Course ID is required", http.StatusBadRequest)
		return
	}

	var course models.Course
	query := `
    SELECT 
        c.course_id, c.title, c.description, c.category_id, c.instructor_id, c.created_at, 
        cat.name AS category_name, 
        AVG(r.rating) AS average_rating,
        COUNT(DISTINCT reg.registration_id) AS subscribers_count
    FROM 
        courses c
    LEFT JOIN 
        categories cat ON c.category_id = cat.category_id
    LEFT JOIN 
        reviews r ON c.course_id = r.course_id
    LEFT JOIN 
        registrations reg ON c.course_id = reg.course_id
    WHERE 
        c.course_id = $1
    GROUP BY 
        c.course_id, cat.name
`

	err := db.DB.QueryRow(query, courseID).Scan(
		&course.CourseID,
		&course.Title,
		&course.Description,
		&course.CategoryID,
		&course.InstructorID,
		&course.CreatedAt,
		&course.CategoryName,
		&course.AverageRating,
		&course.SubscribersCount,
	)

	if err == sql.ErrNoRows {
		http.Error(w, "Course not found", http.StatusNotFound)
		return
	}
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(course)
}

func GetInstructorCourses(w http.ResponseWriter, r *http.Request) {
	instructorID := r.URL.Query().Get("instructor_id")
	if instructorID == "" {
		http.Error(w, "instructor_id is required", http.StatusBadRequest)
		return
	}

	rows, err := db.DB.Query(`
        SELECT course_id, title, description, category_id, instructor_id, created_at
        FROM courses WHERE instructor_id = $1 ORDER BY created_at DESC`, instructorID)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var courses []models.Course
	for rows.Next() {
		var c models.Course
		err := rows.Scan(&c.CourseID, &c.Title, &c.Description, &c.CategoryID, &c.InstructorID, &c.CreatedAt)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		courses = append(courses, c)
	}

	if err = rows.Err(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(courses)
}

// Додавання нового курсу
func CreateCourse(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	var c models.Course
	err := json.NewDecoder(r.Body).Decode(&c)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	query := `INSERT INTO courses (title, description, category_id, instructor_id, created_at)
            VALUES ($1, $2, $3, $4, NOW()) RETURNING course_id`

	err = db.DB.QueryRow(query, c.Title, c.Description, c.CategoryID, c.InstructorID).Scan(&c.CourseID)
	if err != nil {
		http.Error(w, "Error creating course: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{"message": "Course created successfully", "course_id": c.CourseID})
}

// Редагування курсу
func UpdateCourse(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPut {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	// Отримання ID з URL
	path := r.URL.Path
	courseIDStr := path[len("/course/"):]
	courseID, err := strconv.Atoi(courseIDStr)
	if err != nil {
		http.Error(w, "Invalid course ID", http.StatusBadRequest)
		return
	}

	var c models.Course
	err = json.NewDecoder(r.Body).Decode(&c)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	query := `UPDATE courses SET title=$1, description=$2, category_id=$3 WHERE course_id=$4`
	result, err := db.DB.Exec(query, c.Title, c.Description, c.CategoryID, courseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		http.Error(w, "Course not found or no changes made", http.StatusNotFound)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Course updated successfully"})
}

// Видалення курсу
func DeleteCourse(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Invalid request method", http.StatusMethodNotAllowed)
		return
	}

	path := r.URL.Path
	courseIDStr := path[len("/course/"):]
	courseID, err := strconv.Atoi(courseIDStr)
	if err != nil {
		http.Error(w, "Invalid course ID", http.StatusBadRequest)
		return
	}

	query := `DELETE FROM courses WHERE course_id=$1`
	result, err := db.DB.Exec(query, courseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		http.Error(w, "Course not found", http.StatusNotFound)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Course deleted successfully"})
}

func GetTopCourses(w http.ResponseWriter, r *http.Request) {
	query := `
        SELECT 
            c.course_id, c.title, c.description, 
            cat.name AS category_name,
            AVG(r.rating) AS average_rating,
            COUNT(DISTINCT reg.registration_id) AS subscribers_count,
            COUNT(DISTINCT r.review_id) AS reviews_count
        FROM courses c
        LEFT JOIN categories cat ON c.category_id = cat.category_id
        LEFT JOIN reviews r ON c.course_id = r.course_id
        LEFT JOIN registrations reg ON c.course_id = reg.course_id
        GROUP BY c.course_id, cat.name
    `

	type TopResult struct {
		Popular      []models.Course `json:"popular"`
		TopRated     []models.Course `json:"top_rated"`
		MostReviewed []models.Course `json:"most_reviewed"`
	}

	// Найпопулярніші
	popularRows, err := db.DB.Query(query + ` ORDER BY subscribers_count DESC LIMIT 1`)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer popularRows.Close()

	var popular []models.Course
	for popularRows.Next() {
		var c models.Course
		err := popularRows.Scan(&c.CourseID, &c.Title, &c.Description, &c.CategoryName, &c.AverageRating, &c.SubscribersCount, new(int))
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		popular = append(popular, c)
	}

	// Найвищий рейтинг
	ratingRows, err := db.DB.Query(query + ` ORDER BY average_rating DESC NULLS LAST LIMIT 1`)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer ratingRows.Close()

	var topRated []models.Course
	for ratingRows.Next() {
		var c models.Course
		err := ratingRows.Scan(&c.CourseID, &c.Title, &c.Description, &c.CategoryName, &c.AverageRating, &c.SubscribersCount, new(int))
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		topRated = append(topRated, c)
	}

	// Найбільше відгуків
	reviewRows, err := db.DB.Query(query + ` ORDER BY reviews_count DESC LIMIT 1`)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer reviewRows.Close()

	var mostReviewed []models.Course
	for reviewRows.Next() {
		var c models.Course
		err := reviewRows.Scan(&c.CourseID, &c.Title, &c.Description, &c.CategoryName, &c.AverageRating, &c.SubscribersCount, new(int))
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		mostReviewed = append(mostReviewed, c)
	}

	result := TopResult{
		Popular:      popular,
		TopRated:     topRated,
		MostReviewed: mostReviewed,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}
