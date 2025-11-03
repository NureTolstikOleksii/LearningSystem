package db

import (
	"LearningSystem/backend/config"
	"database/sql"
	"fmt"

	_ "github.com/lib/pq"
)

var DB *sql.DB

func Connect() error {
	cfg := config.LoadConfig()
	connStr := cfg.GetPostgresConnStr()

	var err error
	DB, err = sql.Open("postgres", connStr)
	if err != nil {
		return err
	}

	err = DB.Ping()
	if err != nil {
		return err
	}

	fmt.Println("Connected to PostgreSQL database!")
	return nil
}

func GetDB() *sql.DB {
	return DB
}
