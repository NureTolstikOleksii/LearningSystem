package models

type Review struct {
	ReviewID  int    `json:"review_id"`
	CourseID  int    `json:"course_id"`
	UserID    int    `json:"user_id"`
	Rating    int    `json:"rating"`
	Comment   string `json:"comment"`
	CreatedAt string `json:"created_at"`
}
