CREATE TABLE IF NOT EXISTS venue_areas (
    area_id VARCHAR(30) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    state ENUM('open','limited','full','closed') NULL,
    checked_at BIGINT UNSIGNED NULL,
    revision BIGINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT IGNORE INTO venue_areas (area_id) VALUES
    ('teras'), ('halaman'), ('teras-belakang'), ('selasar'), ('indoor');

CREATE TABLE IF NOT EXISTS venue_owner (
    id TINYINT UNSIGNED PRIMARY KEY,
    password_hash VARCHAR(255) NOT NULL,
    epoch INT UNSIGNED NOT NULL DEFAULT 1,
    must_change TINYINT UNSIGNED NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS venue_limits (
    bucket SMALLINT UNSIGNED PRIMARY KEY,
    since BIGINT UNSIGNED NOT NULL,
    attempts SMALLINT UNSIGNED NOT NULL
) ENGINE=InnoDB;
