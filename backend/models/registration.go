package models

type Registration struct {
	RegistrationID   int    `json:"registration_id"`
	UserID           int    `json:"user_id"`
	CourseID         int    `json:"course_id"`
	RegistrationDate string `json:"registration_date"`
	Status           string `json:"status"`
}
