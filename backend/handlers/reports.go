package handlers

import (
	"LearningSystem/backend/db"
	"bytes"
	"encoding/csv"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/jung-kurt/gofpdf"
)

func DownloadReportHandler(w http.ResponseWriter, r *http.Request) {
	format := r.URL.Query().Get("format")

	switch format {
	case "pdf":
		generatePDFReport(w)
	case "csv":
		generateCSVReport(w)
	default:
		http.Error(w, "Invalid format. Use ?format=pdf or ?format=csv", http.StatusBadRequest)
	}
}

func generateCSVReport(w http.ResponseWriter) {
	w.Header().Set("Content-Type", "text/csv")
	w.Header().Set("Content-Disposition", "attachment; filename=analytics_report.csv")

	writer := csv.NewWriter(w)
	defer writer.Flush()

	headers := []string{"Назва курсу", "Категорія", "Підписники", "Середній рейтинг", "Дата останньої активності"}
	if err := writer.Write(headers); err != nil {
		http.Error(w, "Failed to write CSV header: "+err.Error(), http.StatusInternalServerError)
		return
	}

	rows, err := db.DB.Query(`
		SELECT 
			c.title,
			cat.name AS category,
			COUNT(r.user_id) AS subscribers,
			COALESCE(ROUND(AVG(rv.rating)::numeric, 2), 0) AS avg_rating,
			MAX(r.registration_date)::date AS last_active
		FROM courses c
		LEFT JOIN registrations r ON c.course_id = r.course_id
		LEFT JOIN categories cat ON c.category_id = cat.category_id
		LEFT JOIN reviews rv ON c.course_id = rv.course_id
		GROUP BY c.course_id, cat.name
		ORDER BY subscribers DESC;
	`)
	if err != nil {
		http.Error(w, "Database error: "+err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var title, category string
		var subscribers int
		var avgRating float64
		var lastActive *time.Time

		rows.Scan(&title, &category, &subscribers, &avgRating, &lastActive)

		dateStr := "-"
		if lastActive != nil {
			dateStr = lastActive.Format("2006-01-02")
		}

		writer.Write([]string{
			title,
			category,
			strconv.Itoa(subscribers),
			fmt.Sprintf("%.2f", avgRating),
			dateStr,
		})
	}
}

func generatePDFReport(w http.ResponseWriter) {
	pdf := gofpdf.New("P", "mm", "A4", "")
	pdf.AddUTF8Font("DejaVu", "", "backend/fonts/DejaVuSans.ttf")
	pdf.SetFont("DejaVu", "", 14)

	pdf.AddPage()
	pdf.Cell(0, 10, "Аналітичний звіт системи навчання")
	pdf.Ln(12)

	pdf.SetFont("DejaVu", "", 11)
	pdf.Cell(0, 8, "Дата створення: "+time.Now().Format("2006-01-02 15:04"))
	pdf.Ln(12)

	rows, err := db.DB.Query(`
		SELECT 
			c.title,
			COUNT(r.user_id) AS subscribers,
			COALESCE(ROUND(AVG(rv.rating)::numeric, 2), 0) AS avg_rating
		FROM courses c
		LEFT JOIN registrations r ON c.course_id = r.course_id
		LEFT JOIN reviews rv ON c.course_id = rv.course_id
		GROUP BY c.course_id
		ORDER BY subscribers DESC;
	`)
	if err != nil {
		http.Error(w, "Database error: "+err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var title string
		var subs int
		var rating float64
		rows.Scan(&title, &subs, &rating)
		line := fmt.Sprintf("• %s — %d підписників | рейтинг %.2f", title, subs, rating)
		pdf.MultiCell(0, 8, line, "", "", false)
	}

	// Формуємо PDF у пам’яті
	var buf bytes.Buffer
	err = pdf.Output(&buf)
	if err != nil {
		http.Error(w, "Failed to generate PDF: "+err.Error(), http.StatusInternalServerError)
		return
	}

	// Відправляємо готовий PDF клієнту
	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", "attachment; filename=analytics_report.pdf")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(buf.Bytes())
}
