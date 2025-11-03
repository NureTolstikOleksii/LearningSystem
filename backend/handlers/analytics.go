package handlers

import (
	"database/sql"
	"encoding/json"
	_ "fmt"
	"net/http"
	"sort"
	"sync"

	"LearningSystem/backend/db"
)

type AnalyticsResponse struct {
	DailyRegistrations []DailyPoint  `json:"daily_registrations"`
	ReviewsPerCourse   []CourseCount `json:"reviews_per_course"`
	MaxDay             string        `json:"max_day"`
	MinDay             string        `json:"min_day"`
	TopCourse          string        `json:"top_product"`
	TopRatedCourse     string        `json:"top_rated"`
	AverageRating      float64       `json:"avg_check"`
	MedianRating       float64       `json:"median_check"`
}

type DailyPoint struct {
	Day   string `json:"day"`
	Count int    `json:"count"`
}

type CourseCount struct {
	Course string  `json:"course"`
	Count  int     `json:"count"`
	Avg    float64 `json:"avg"`
}

func AnalyticsHandler(w http.ResponseWriter, r *http.Request) {
	dbConn := db.GetDB()
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Content-Type", "application/json")

	// створюємо канали
	dailyCh := make(chan []DailyPoint, 1)
	reviewCh := make(chan []CourseCount, 1)
	ratingCh := make(chan []CourseCount, 1)
	errCh := make(chan error, 3)

	var wg sync.WaitGroup
	wg.Add(3)

	go func() {
		defer wg.Done()
		data, err := fetchDailyRegistrations(dbConn)
		if err != nil {
			errCh <- err
			return
		}
		dailyCh <- data
	}()

	go func() {
		defer wg.Done()
		data, err := fetchReviewsPerCourse(dbConn)
		if err != nil {
			errCh <- err
			return
		}
		reviewCh <- data
	}()

	go func() {
		defer wg.Done()
		data, err := fetchCourseRatings(dbConn)
		if err != nil {
			errCh <- err
			return
		}
		ratingCh <- data
	}()

	// горутина для закриття каналів
	go func() {
		wg.Wait()
		close(dailyCh)
		close(reviewCh)
		close(ratingCh)
		close(errCh)
	}()

	var daily []DailyPoint
	var reviews, ratings []CourseCount

	for {
		select {
		case d, ok := <-dailyCh:
			if ok {
				daily = d
			}
		case r, ok := <-reviewCh:
			if ok {
				reviews = r
			}
		case rt, ok := <-ratingCh:
			if ok {
				ratings = rt
			}
		case err, ok := <-errCh:
			if ok {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
		}

		// вихід, якщо всі канали вже закриті
		if daily != nil && reviews != nil && ratings != nil {
			break
		}
	}

	//  підрахунки
	maxDay, minDay := findMaxMin(daily)
	topCourse := findTopCourse(reviews)
	topRated, avg, median := findTopRated(ratings)

	resp := AnalyticsResponse{
		DailyRegistrations: daily,
		ReviewsPerCourse:   reviews,
		MaxDay:             maxDay,
		MinDay:             minDay,
		TopCourse:          topCourse,
		TopRatedCourse:     topRated,
		AverageRating:      avg,
		MedianRating:       median,
	}

	json.NewEncoder(w).Encode(resp)
}

func fetchDailyRegistrations(dbConn *sql.DB) ([]DailyPoint, error) {
	const query = `
	WITH days AS (
		SELECT d::date AS day
		FROM generate_series(current_date - interval '14 days', current_date, interval '1 day') AS d
	)
	SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
	       COALESCE(COUNT(r.registration_id), 0) AS count
	FROM days d
	LEFT JOIN registrations r ON r.registration_date::date = d.day
	GROUP BY d.day
	ORDER BY d.day;
	`

	rows, err := dbConn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var data []DailyPoint
	for rows.Next() {
		var p DailyPoint
		if err := rows.Scan(&p.Day, &p.Count); err != nil {
			return nil, err
		}
		data = append(data, p)
	}
	return data, nil
}

func fetchReviewsPerCourse(dbConn *sql.DB) ([]CourseCount, error) {
	const query = `
	SELECT c.title, COUNT(r.review_id)
	FROM courses c
	LEFT JOIN reviews r ON c.course_id = r.course_id
	GROUP BY c.title
	ORDER BY COUNT(r.review_id) DESC;
	`

	rows, err := dbConn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var data []CourseCount
	for rows.Next() {
		var c CourseCount
		if err := rows.Scan(&c.Course, &c.Count); err != nil {
			return nil, err
		}
		data = append(data, c)
	}
	return data, nil
}

func fetchCourseRatings(dbConn *sql.DB) ([]CourseCount, error) {
	const query = `
	SELECT c.title, COALESCE(AVG(r.rating), 0)
	FROM courses c
	LEFT JOIN reviews r ON c.course_id = r.course_id
	GROUP BY c.title
	ORDER BY AVG(r.rating) DESC;
	`

	rows, err := dbConn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var data []CourseCount
	for rows.Next() {
		var c CourseCount
		if err := rows.Scan(&c.Course, &c.Avg); err != nil {
			return nil, err
		}
		data = append(data, c)
	}
	return data, nil
}

func findMaxMin(data []DailyPoint) (string, string) {
	if len(data) == 0 {
		return "-", "-"
	}
	max, min := data[0].Count, data[0].Count
	maxDay, minDay := data[0].Day, data[0].Day
	for _, d := range data {
		if d.Count > max {
			max = d.Count
			maxDay = d.Day
		}
		if d.Count < min {
			min = d.Count
			minDay = d.Day
		}
	}
	return maxDay, minDay
}

func findTopCourse(courses []CourseCount) string {
	if len(courses) == 0 {
		return "-"
	}
	return courses[0].Course
}

func findTopRated(courses []CourseCount) (string, float64, float64) {
	if len(courses) == 0 {
		return "-", 0, 0
	}

	top := courses[0].Course
	maxRating := courses[0].Avg
	sum := 0.0
	var ratings []float64

	for _, c := range courses {
		sum += c.Avg
		ratings = append(ratings, c.Avg)
		if c.Avg > maxRating {
			maxRating = c.Avg
			top = c.Course
		}
	}

	sort.Float64s(ratings)
	n := len(ratings)
	median := 0.0
	if n%2 == 0 {
		median = (ratings[n/2-1] + ratings[n/2]) / 2
	} else {
		median = ratings[n/2]
	}

	avg := sum / float64(len(courses))
	return top, avg, median
}
