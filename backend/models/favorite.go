package models

type Favorite struct {
	FavoriteID int    `json:"favorite_id"`
	UserID     int    `json:"user_id"`
	CourseID   int    `json:"course_id"`
	CreatedAt  string `json:"created_at"`
}
