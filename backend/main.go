package main

import (
	"LearningSystem/backend/db"
	"LearningSystem/backend/handlers"
	"fmt"
	"log"
	"net/http"
)

// Middleware для CORS
func enableCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func main() {
	// Підключення до бази даних
	err := db.Connect()
	if err != nil {
		log.Fatal("Database connection error:", err)
	}
	fmt.Println("Database connected successfully")

	mux := http.NewServeMux()

	// Авторизація
	mux.HandleFunc("/register", handlers.RegisterUser)
	mux.HandleFunc("/login", handlers.LoginUser)

	// Курси
	mux.HandleFunc("/categories", handlers.GetCategories)
	mux.HandleFunc("/courses", handlers.GetCourses)
	mux.HandleFunc("/courses/", handlers.GetCourseDetail)
	mux.HandleFunc("/top-courses", handlers.GetTopCourses)
	mux.HandleFunc("/instructor-courses", handlers.GetInstructorCourses)
	mux.HandleFunc("/course", handlers.CreateCourse) // POST
	mux.HandleFunc("/course/", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodPut:
			handlers.UpdateCourse(w, r)
		case http.MethodDelete:
			handlers.DeleteCourse(w, r)
		default:
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		}
	})

	// Модулі
	mux.HandleFunc("/modules", handlers.GetModulesByCourse)
	mux.HandleFunc("/module", handlers.CreateModule)
	mux.HandleFunc("/module/", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodPut:
			handlers.UpdateModule(w, r)
		case http.MethodDelete:
			handlers.DeleteModule(w, r)
		default:
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		}
	})

	// Відгуки
	mux.HandleFunc("/reviews", handlers.GetReviews)
	mux.HandleFunc("/add-review", handlers.AddReview)
	mux.HandleFunc("/update-review/", handlers.UpdateReview)
	mux.HandleFunc("/delete-review/", handlers.DeleteReview)

	// Реєстрація
	mux.HandleFunc("/register-course", handlers.RegisterCourse)
	mux.HandleFunc("/check-registration", handlers.CheckRegistration)
	mux.HandleFunc("/unregister-course/", handlers.UnregisterCourse)
	mux.HandleFunc("/subscriptions", handlers.GetSubscriptions)

	// Обране
	mux.HandleFunc("/favorites", handlers.GetFavorites)
	mux.HandleFunc("/favorite", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodPost:
			handlers.AddFavorite(w, r)
		case http.MethodDelete:
			handlers.DeleteFavorite(w, r)
		default:
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		}
	})

	// Аналітика та звіти
	mux.HandleFunc("/analytics", handlers.AnalyticsHandler)
	mux.HandleFunc("/download-report", handlers.DownloadReportHandler)

	// Запуск сервера
	handlerWithCORS := enableCORS(mux)

	fmt.Println("Server running at: http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", handlerWithCORS))
}
