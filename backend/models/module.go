package models

type Module struct {
	ModuleID        int    `json:"module_id"`
	CourseID        int    `json:"course_id"`
	Title           string `json:"title"`
	Content         string `json:"content"`
	DurationMinutes int    `json:"duration_minutes"`
	OrderNumber     int    `json:"order_number"`
	CreatedAt       string `json:"created_at"`
}
