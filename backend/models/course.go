package models

import "database/sql"

type Course struct {
	CourseID         int             `json:"course_id"`
	Title            string          `json:"title"`
	Description      string          `json:"description"`
	CategoryID       int             `json:"category_id"`
	InstructorID     int             `json:"instructor_id"`
	CreatedAt        string          `json:"created_at"`
	CategoryName     string          `json:"category_name"`
	AverageRating    sql.NullFloat64 `json:"average_rating"`
	SubscribersCount int             `json:"subscribers_count"`
}
