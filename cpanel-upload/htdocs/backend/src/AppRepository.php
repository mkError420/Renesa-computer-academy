<?php
declare(strict_types=1);

namespace AldenAdvisory;

use PDO;
use RuntimeException;

/**
 * Full MySQL PDO repository implementing all public and admin operations
 * matching the Node/Express API contract.
 */
final class AppRepository
{
    private const DEFAULT_WHATSAPP_NUMBER = '+880 1792-785028';
    private const DEFAULT_SERVICES_IMAGE = '/src/assets/images/classic_advisory_hall_1796272461351.jpg';
    private const DEFAULT_TRAINING_IMAGE = '/src/assets/images/classic_seminar_room_1796272463110.jpg';
    private const DEFAULT_ABOUT_HEADING = 'আমাদের কথা';
    private const DEFAULT_ABOUT_CONTENT = 'রেনেশ কম্পিউটার বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ প্রদান করে। আমাদের প্রশিক্ষণ কোর্স শেষে অনলাইনে যাচাইযোগ্য সার্টিফিকেট প্রদান করা হয়।';
    private const DEFAULT_ABOUT_IMAGE = '';
    private const DEFAULT_LOGO_IMAGE = '';
    private const DEFAULT_LOGO_WIDTH = 240;
    private const DEFAULT_LOGO_HEIGHT = 48;
    private bool $settingsSchemaChecked = false;
    private bool $aboutTeamSchemaChecked = false;
    private bool $jobCircularsSchemaChecked = false;
    private bool $servicesSchemaChecked = false;
    private bool $topicsSchemaChecked = false;
    private bool $toolsSchemaChecked = false;
    private bool $toolAccessUsersSchemaChecked = false;
    private bool $onlineServicesSchemaChecked = false;

    public function __construct(private readonly PDO $pdo)
    {
    }

    // -------------------------------------------------------------------------
    // Site Settings & Public Overview
    // -------------------------------------------------------------------------

    private function ensureSettingsSchema(): void
    {
        if ($this->settingsSchemaChecked) {
            return;
        }
        $this->settingsSchemaChecked = true;
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'whatsapp_number'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN whatsapp_number VARCHAR(40) NOT NULL DEFAULT '+880 1792-785028' AFTER contact_email");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'services_image_url'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN services_image_url VARCHAR(500) NOT NULL DEFAULT '/src/assets/images/classic_advisory_hall_1796272461351.jpg' AFTER issuing_authority");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'training_image_url'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN training_image_url VARCHAR(500) NOT NULL DEFAULT '/src/assets/images/classic_seminar_room_1796272463110.jpg' AFTER services_image_url");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'about_heading'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN about_heading VARCHAR(180) NOT NULL DEFAULT 'আমাদের কথা' AFTER hero_summary");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'about_content'")->fetch()) {
            $this->pdo->exec('ALTER TABLE site_settings ADD COLUMN about_content MEDIUMTEXT NULL AFTER about_heading');
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'about_image_url'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN about_image_url VARCHAR(500) NOT NULL DEFAULT '' AFTER about_content");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'logo_image_url'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN logo_image_url VARCHAR(500) NOT NULL DEFAULT '' AFTER practice_name");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'logo_width'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN logo_width SMALLINT UNSIGNED NOT NULL DEFAULT 240 AFTER logo_image_url");
        }
        if (!$this->pdo->query("SHOW COLUMNS FROM site_settings LIKE 'logo_height'")->fetch()) {
            $this->pdo->exec("ALTER TABLE site_settings ADD COLUMN logo_height SMALLINT UNSIGNED NOT NULL DEFAULT 48 AFTER logo_width");
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function getSettings(): array
    {
        $this->ensureSettingsSchema();
        $stmt = $this->pdo->query('SELECT * FROM site_settings WHERE id = 1 LIMIT 1');
        $row = $stmt->fetch();
        if (!$row) {
            return [
                'practiceName' => 'রেনেশ কম্পিউটার',
                'tagline' => 'সিস্টেম আর্কিটেকচার, সফটওয়্যার নিরাপত্তা ও কারিগরি কম্পিউটার প্রশিক্ষণ',
                'heroHeading' => 'নির্ভরযোগ্য কারিগরি পরামর্শ এবং মানসম্মত কম্পিউটার প্রশিক্ষণ।',
                'heroSummary' => 'আমরা বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ দিয়ে থাকি—যার প্রতিটি কোর্স শেষে থাকে অনলাইনে যাচাইযোগ্য সার্টিফিকেট।',
                'aboutHeading' => self::DEFAULT_ABOUT_HEADING,
                'aboutContent' => self::DEFAULT_ABOUT_CONTENT,
                'aboutImageUrl' => self::DEFAULT_ABOUT_IMAGE,
                'logoImageUrl' => self::DEFAULT_LOGO_IMAGE,
                'logoWidth' => self::DEFAULT_LOGO_WIDTH,
                'logoHeight' => self::DEFAULT_LOGO_HEIGHT,
                'contactEmail' => 'inquiries@renesacomputer.example',
                'whatsappNumber' => self::DEFAULT_WHATSAPP_NUMBER,
                'officeLocation' => 'ঢাকা, বাংলাদেশ ও অনলাইন',
                'officeHours' => 'শনিবার – বৃহস্পতিবার, সকাল ০৯:০০ – সন্ধ্যা ০৬:০০',
                'issuingAuthority' => 'রেনেশ কম্পিউটার',
                'servicesImageUrl' => self::DEFAULT_SERVICES_IMAGE,
                'trainingImageUrl' => self::DEFAULT_TRAINING_IMAGE,
                'updatedAt' => gmdate('c'),
            ];
        }
        return $this->mapSettingsRow($row);
    }

    /**
     * @param array<string, string> $input
     * @return array<string, mixed>
     */
    public function updateSettings(array $input): array
    {
        $this->ensureSettingsSchema();
        $stmt = $this->pdo->prepare(
            'UPDATE site_settings
                SET practice_name = :practice_name,
                    tagline = :tagline,
                    hero_heading = :hero_heading,
                    hero_summary = :hero_summary,
                    contact_email = :contact_email,
                    whatsapp_number = :whatsapp_number,
                    office_location = :office_location,
                    office_hours = :office_hours,
                    issuing_authority = :issuing_authority,
                    logo_image_url = :logo_image_url,
                    logo_width = :logo_width,
                    logo_height = :logo_height,
                    services_image_url = :services_image_url,
                    training_image_url = :training_image_url,
                    updated_at = CURRENT_TIMESTAMP
              WHERE id = 1'
        );
        $stmt->execute([
            ':practice_name' => $input['practiceName'],
            ':tagline' => $input['tagline'],
            ':hero_heading' => $input['heroHeading'],
            ':hero_summary' => $input['heroSummary'],
            ':contact_email' => $input['contactEmail'],
            ':whatsapp_number' => $input['whatsappNumber'],
            ':office_location' => $input['officeLocation'],
            ':office_hours' => $input['officeHours'],
            ':issuing_authority' => $input['issuingAuthority'],
            ':logo_image_url' => $input['logoImageUrl'],
            ':logo_width' => $input['logoWidth'],
            ':logo_height' => $input['logoHeight'],
            ':services_image_url' => $input['servicesImageUrl'],
            ':training_image_url' => $input['trainingImageUrl'],
        ]);
        return $this->getSettings();
    }

    /**
     * @param array<string, string> $input
     * @return array<string, mixed>
     */
    public function updateAboutPage(array $input): array
    {
        $this->ensureSettingsSchema();
        $stmt = $this->pdo->prepare(
            'UPDATE site_settings
                SET about_heading = :about_heading,
                    about_content = :about_content,
                    about_image_url = :about_image_url,
                    updated_at = CURRENT_TIMESTAMP
              WHERE id = 1'
        );
        $stmt->execute([
            ':about_heading' => $input['aboutHeading'],
            ':about_content' => $input['aboutContent'],
            ':about_image_url' => $input['aboutImageUrl'],
        ]);
        return $this->getSettings();
    }

    /**
     * @return array<string, mixed>
     */
    public function getPublicOverview(): array
    {
        $settings = $this->getSettings();
        $services = $this->listServices(false);
        $topics = $this->listTopics(false);
        $allCerts = $this->listCertificates();

        $validCerts = array_values(array_filter(
            $allCerts,
            static fn (array $c): bool => CertificateRepository::resolveEffectiveStatus($c['status'], $c['expiryDate']) === 'valid'
        ));

        $sampleCodes = [];
        $firstValid = null;
        $firstExpired = null;
        $firstRevoked = null;

        foreach ($allCerts as $cert) {
            $eff = CertificateRepository::resolveEffectiveStatus($cert['status'], $cert['expiryDate']);
            if ($firstValid === null && $eff === 'valid') {
                $firstValid = $cert;
            } elseif ($firstExpired === null && $eff === 'expired') {
                $firstExpired = $cert;
            } elseif ($firstRevoked === null && $cert['status'] === 'revoked') {
                $firstRevoked = $cert;
            }
        }

        if ($firstValid !== null) {
            $sampleCodes[] = ['code' => $firstValid['certificateCode'], 'label' => 'Valid'];
        }
        if ($firstExpired !== null) {
            $sampleCodes[] = ['code' => $firstExpired['certificateCode'], 'label' => 'Expired'];
        }
        if ($firstRevoked !== null) {
            $sampleCodes[] = ['code' => $firstRevoked['certificateCode'], 'label' => 'Revoked'];
        }

        return [
            'settings' => $settings,
            'counts' => [
                'services' => count($services),
                'topics' => count($topics),
                'validCertificates' => count($validCerts),
            ],
            'sampleCodes' => $sampleCodes,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getPublicAboutPage(): array
    {
        $settings = $this->getSettings();
        return [
            'aboutHeading' => $settings['aboutHeading'],
            'aboutContent' => $settings['aboutContent'],
            'aboutImageUrl' => $settings['aboutImageUrl'],
            'practiceName' => $settings['practiceName'],
            'officeLocation' => $settings['officeLocation'],
            'officeHours' => $settings['officeHours'],
            'teamMembers' => $this->listAboutTeamMembers(false),
        ];
    }

    // -------------------------------------------------------------------------
    // About Page Team
    // -------------------------------------------------------------------------

    private function ensureAboutTeamSchema(): void
    {
        if ($this->aboutTeamSchemaChecked) {
            return;
        }
        $this->pdo->exec(
            "CREATE TABLE IF NOT EXISTS about_team_members (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                role VARCHAR(100) NOT NULL,
                bio TEXT NULL,
                image_url VARCHAR(500) NOT NULL DEFAULT '',
                sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
                is_published TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_about_team_published_order (is_published, sort_order, id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
        $this->aboutTeamSchemaChecked = true;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listAboutTeamMembers(bool $includeUnpublished): array
    {
        $this->ensureAboutTeamSchema();
        $sql = $includeUnpublished
            ? 'SELECT * FROM about_team_members ORDER BY sort_order ASC, id ASC'
            : 'SELECT * FROM about_team_members WHERE is_published = 1 ORDER BY sort_order ASC, id ASC';
        return array_map([$this, 'mapAboutTeamMemberRow'], $this->pdo->query($sql)->fetchAll());
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getAboutTeamMember(int $id): ?array
    {
        $this->ensureAboutTeamSchema();
        $stmt = $this->pdo->prepare('SELECT * FROM about_team_members WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapAboutTeamMemberRow($row) : null;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createAboutTeamMember(array $input): array
    {
        $this->ensureAboutTeamSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO about_team_members (name, role, bio, image_url, sort_order, is_published)
             VALUES (:name, :role, :bio, :image_url, :sort_order, :is_published)'
        );
        $stmt->execute([
            ':name' => $input['name'],
            ':role' => $input['role'],
            ':bio' => $input['bio'],
            ':image_url' => $input['imageUrl'],
            ':sort_order' => $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
        ]);
        return $this->getAboutTeamMember((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateAboutTeamMember(int $id, array $input): ?array
    {
        if ($this->getAboutTeamMember($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE about_team_members
                SET name = :name,
                    role = :role,
                    bio = :bio,
                    image_url = :image_url,
                    sort_order = :sort_order,
                    is_published = :is_published
              WHERE id = :id'
        );
        $stmt->execute([
            ':name' => $input['name'],
            ':role' => $input['role'],
            ':bio' => $input['bio'],
            ':image_url' => $input['imageUrl'],
            ':sort_order' => $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
            ':id' => $id,
        ]);
        return $this->getAboutTeamMember($id);
    }

    public function deleteAboutTeamMember(int $id): bool
    {
        $this->ensureAboutTeamSchema();
        $stmt = $this->pdo->prepare('DELETE FROM about_team_members WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    // -------------------------------------------------------------------------
    // Job Circulars
    // -------------------------------------------------------------------------

    private function ensureJobCircularsSchema(): void
    {
        if ($this->jobCircularsSchemaChecked) {
            return;
        }
        $this->pdo->exec(
            "CREATE TABLE IF NOT EXISTS job_circulars (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(180) NOT NULL,
                category ENUM('Govt', 'Non-Govt') NOT NULL DEFAULT 'Govt',
                description TEXT NULL,
                image_url VARCHAR(500) NOT NULL,
                sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
                is_published TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_job_circulars_published_cat_order (is_published, category, sort_order, id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
        $this->jobCircularsSchemaChecked = true;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listJobCirculars(bool $includeUnpublished, ?string $category = null): array
    {
        $this->ensureJobCircularsSchema();
        if ($includeUnpublished) {
            $sql = 'SELECT * FROM job_circulars ORDER BY sort_order ASC, id DESC';
            return array_map([$this, 'mapJobCircularRow'], $this->pdo->query($sql)->fetchAll());
        }
        if ($category === 'Govt' || $category === 'Non-Govt') {
            $stmt = $this->pdo->prepare(
                'SELECT * FROM job_circulars WHERE is_published = 1 AND category = :category ORDER BY sort_order ASC, id DESC'
            );
            $stmt->execute([':category' => $category]);
            return array_map([$this, 'mapJobCircularRow'], $stmt->fetchAll());
        }
        $sql = 'SELECT * FROM job_circulars WHERE is_published = 1 ORDER BY sort_order ASC, id DESC';
        return array_map([$this, 'mapJobCircularRow'], $this->pdo->query($sql)->fetchAll());
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getJobCircular(int $id): ?array
    {
        $this->ensureJobCircularsSchema();
        $stmt = $this->pdo->prepare('SELECT * FROM job_circulars WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapJobCircularRow($row) : null;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createJobCircular(array $input): array
    {
        $this->ensureJobCircularsSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO job_circulars (title, category, description, image_url, sort_order, is_published)
             VALUES (:title, :category, :description, :image_url, :sort_order, :is_published)'
        );
        $stmt->execute([
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':description' => $input['description'],
            ':image_url' => $input['imageUrl'],
            ':sort_order' => $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
        ]);
        return $this->getJobCircular((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateJobCircular(int $id, array $input): ?array
    {
        if ($this->getJobCircular($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE job_circulars
                SET title = :title,
                    category = :category,
                    description = :description,
                    image_url = :image_url,
                    sort_order = :sort_order,
                    is_published = :is_published
              WHERE id = :id'
        );
        $stmt->execute([
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':description' => $input['description'],
            ':image_url' => $input['imageUrl'],
            ':sort_order' => $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
            ':id' => $id,
        ]);
        return $this->getJobCircular($id);
    }

    public function deleteJobCircular(int $id): bool
    {
        $this->ensureJobCircularsSchema();
        $stmt = $this->pdo->prepare('DELETE FROM job_circulars WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    // -------------------------------------------------------------------------
    // Services
    // -------------------------------------------------------------------------

    private function ensureServicesSchema(): void
    {
        if ($this->servicesSchemaChecked) {
            return;
        }
        $this->servicesSchemaChecked = true;
        if (!$this->pdo->query("SHOW COLUMNS FROM services LIKE 'cover_image_url'")->fetch()) {
            $this->pdo->exec("ALTER TABLE services ADD COLUMN cover_image_url VARCHAR(500) NOT NULL DEFAULT '' AFTER deliverables_json");
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listServices(bool $includeUnpublished): array
    {
        $this->ensureServicesSchema();
        $sql = $includeUnpublished
            ? 'SELECT * FROM services ORDER BY sort_order ASC, id ASC'
            : 'SELECT * FROM services WHERE is_published = 1 ORDER BY sort_order ASC, id ASC';
        $rows = $this->pdo->query($sql)->fetchAll();
        return array_map([$this, 'mapServiceRow'], $rows);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getServiceById(int $id): ?array
    {
        $this->ensureServicesSchema();
        $stmt = $this->pdo->prepare('SELECT * FROM services WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapServiceRow($row) : null;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createService(array $input): array
    {
        $this->ensureServicesSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO services (
                title, category, engagement_model, typical_duration, summary,
                deliverables_json, cover_image_url, sort_order, is_published
             ) VALUES (
                :title, :category, :engagement_model, :typical_duration, :summary,
                :deliverables_json, :cover_image_url, :sort_order, :is_published
             )'
        );
        $stmt->execute([
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':engagement_model' => $input['engagementModel'],
            ':typical_duration' => $input['typicalDuration'],
            ':summary' => $input['summary'],
            ':deliverables_json' => json_encode($input['deliverables'], JSON_UNESCAPED_UNICODE),
            ':cover_image_url' => (string) ($input['coverImageUrl'] ?? ''),
            ':sort_order' => (int) $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
        ]);

        return $this->getServiceById((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateService(int $id, array $input): ?array
    {
        if ($this->getServiceById($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE services
                SET title = :title,
                    category = :category,
                    engagement_model = :engagement_model,
                    typical_duration = :typical_duration,
                    summary = :summary,
                    deliverables_json = :deliverables_json,
                    cover_image_url = :cover_image_url,
                    sort_order = :sort_order,
                    is_published = :is_published,
                    updated_at = CURRENT_TIMESTAMP
              WHERE id = :id'
        );
        $stmt->execute([
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':engagement_model' => $input['engagementModel'],
            ':typical_duration' => $input['typicalDuration'],
            ':summary' => $input['summary'],
            ':deliverables_json' => json_encode($input['deliverables'], JSON_UNESCAPED_UNICODE),
            ':cover_image_url' => (string) ($input['coverImageUrl'] ?? ''),
            ':sort_order' => (int) $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
            ':id' => $id,
        ]);

        return $this->getServiceById($id);
    }

    public function deleteService(int $id): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM services WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    // -------------------------------------------------------------------------
    // Online Tools
    // -------------------------------------------------------------------------

    private function ensureToolsSchema(): void
    {
        if ($this->toolsSchemaChecked) {
            return;
        }
        $this->toolsSchemaChecked = true;
        $this->pdo->exec(
            "CREATE TABLE IF NOT EXISTS tools (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(60) NOT NULL UNIQUE,
                title VARCHAR(140) NOT NULL,
                category VARCHAR(80) NOT NULL,
                section_name VARCHAR(80) NOT NULL DEFAULT 'All Tools',
                description VARCHAR(500) NOT NULL DEFAULT '',
                icon VARCHAR(40) NOT NULL DEFAULT 'wrench',
                accent_color CHAR(7) NOT NULL DEFAULT '#4f46e5',
                badge VARCHAR(30) NOT NULL DEFAULT '',
                tool_type ENUM('builtin', 'external') NOT NULL DEFAULT 'builtin',
                external_url VARCHAR(500) NOT NULL DEFAULT '',
                sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
                is_featured TINYINT(1) NOT NULL DEFAULT 0,
                is_published TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_tools_published_order (is_published, sort_order, id),
                INDEX idx_tools_category (category)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $count = (int) $this->pdo->query('SELECT COUNT(*) FROM tools')->fetchColumn();
        if ($count !== 0) {
            // Ensure newly added popular tools are available in existing databases without overwriting customizations
            $ensureStmt = $this->pdo->prepare(
                'INSERT IGNORE INTO tools (
                    slug, title, category, section_name, description, icon, accent_color, badge,
                    tool_type, external_url, sort_order, is_featured, is_published
                 ) VALUES (
                    :slug, :title, :category, :section_name, :description, :icon, :accent_color, :badge,
                    :tool_type, :external_url, :sort_order, :is_featured, :is_published
                 )'
            );
            $ensureStmt->execute([
                ':slug' => 'marriage-memories',
                ':title' => 'Marriage memories',
                ':category' => 'ID & Photo Studio',
                ':section_name' => 'Popular',
                ':description' => 'বিবাহের স্মারক কার্ড, কাপল ফটো ফ্রেম, মেমোরি কোলাজ অ্যালবাম ও বিবাহবার্ষিকী হিসাবসহ প্রিন্ট-রেডি PNG/PDF তৈরি করুন।',
                ':icon' => 'heart-handshake',
                ':accent_color' => '#be123c',
                ':badge' => 'Popular',
                ':tool_type' => 'builtin',
                ':external_url' => '',
                ':sort_order' => 5,
                ':is_featured' => 1,
                ':is_published' => 1,
            ]);
            $ensureStmt->execute([
                ':slug' => 'height-weight-measurement',
                ':title' => 'Height & Weight Measurement',
                ':category' => 'Calculators & Utilities',
                ':section_name' => 'Popular',
                ':description' => 'বাংলাদেশি (ফুট-ইঞ্চি, হাত, মণ, সের, ভরি-আনা-রতি) ও আন্তর্জাতিক এককে উচ্চতা-ওজন রূপান্তর এবং BMI ও আদর্শ ওজন ক্যালকুলেটর।',
                ':icon' => 'ruler',
                ':accent_color' => '#0f766e',
                ':badge' => 'New',
                ':tool_type' => 'builtin',
                ':external_url' => '',
                ':sort_order' => 6,
                ':is_featured' => 1,
                ':is_published' => 1,
            ]);
            $ensureStmt->execute([
                ':slug' => 'police-gd-writing',
                ':title' => 'Police GD Writing',
                ':category' => 'Legal & Office Forms',
                ':section_name' => 'Popular',
                ':description' => 'বাংলা ও ইংরেজিতে মোবাইল, এনআইডি, পাসপোর্ট, সার্টিফিকেট বা যেকোনো হারানো জিনিসের পুলিশ জিডি (GD) আবেদন লিখে A4 প্রিন্ট করুন।',
                ':icon' => 'shield-alert',
                ':accent_color' => '#1e3a8a',
                ':badge' => 'Popular',
                ':tool_type' => 'builtin',
                ':external_url' => '',
                ':sort_order' => 7,
                ':is_featured' => 1,
                ':is_published' => 1,
            ]);
            return;
        }

        $seedFile = __DIR__ . '/../config/tools.json';
        $seedContent = is_file($seedFile) ? file_get_contents($seedFile) : false;
        $tools = is_string($seedContent) ? json_decode($seedContent, true) : null;
        if (!is_array($tools)) {
            throw new RuntimeException('Default tools catalog is missing or invalid.');
        }

        $insert = $this->pdo->prepare(
            'INSERT INTO tools (
                slug, title, category, section_name, description, icon, accent_color, badge,
                tool_type, external_url, sort_order, is_featured, is_published
             ) VALUES (
                :slug, :title, :category, :section_name, :description, :icon, :accent_color, :badge,
                :tool_type, :external_url, :sort_order, :is_featured, :is_published
             )'
        );
        foreach ($tools as $tool) {
            if (!is_array($tool)) {
                throw new RuntimeException('Default tools catalog contains an invalid entry.');
            }
            $insert->execute([
                ':slug' => (string) ($tool['slug'] ?? ''),
                ':title' => (string) ($tool['title'] ?? ''),
                ':category' => (string) ($tool['category'] ?? ''),
                ':section_name' => (string) ($tool['sectionName'] ?? 'All Tools'),
                ':description' => (string) ($tool['description'] ?? ''),
                ':icon' => (string) ($tool['icon'] ?? 'wrench'),
                ':accent_color' => (string) ($tool['accentColor'] ?? '#4f46e5'),
                ':badge' => (string) ($tool['badge'] ?? ''),
                ':tool_type' => (string) ($tool['toolType'] ?? 'builtin'),
                ':external_url' => (string) ($tool['externalUrl'] ?? ''),
                ':sort_order' => (int) ($tool['sortOrder'] ?? 0),
                ':is_featured' => !empty($tool['isFeatured']) ? 1 : 0,
                ':is_published' => !empty($tool['isPublished']) ? 1 : 0,
            ]);
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listTools(bool $includeUnpublished, ?string $category = null, ?string $query = null): array
    {
        $this->ensureToolsSchema();
        $sql = $includeUnpublished
            ? 'SELECT * FROM tools ORDER BY sort_order ASC, id ASC'
            : 'SELECT * FROM tools WHERE is_published = 1 ORDER BY sort_order ASC, id ASC';
        $tools = array_map([$this, 'mapToolRow'], $this->pdo->query($sql)->fetchAll());
        if ($category !== null && trim($category) !== '' && $category !== 'All') {
            $tools = array_values(array_filter(
                $tools,
                static fn (array $tool): bool => strcasecmp($tool['category'], trim($category)) === 0
            ));
        }
        $query = mb_strtolower(trim((string) $query));
        if ($query !== '') {
            $tools = array_values(array_filter(
                $tools,
                static fn (array $tool): bool => str_contains(
                    mb_strtolower($tool['title'] . ' ' . $tool['description'] . ' ' . $tool['category'] . ' ' . $tool['slug']),
                    $query
                )
            ));
        }
        return $tools;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createTool(array $input): array
    {
        $this->ensureToolsSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO tools (
                slug, title, category, section_name, description, icon, accent_color, badge,
                tool_type, external_url, sort_order, is_featured, is_published
             ) VALUES (
                :slug, :title, :category, :section_name, :description, :icon, :accent_color, :badge,
                :tool_type, :external_url, :sort_order, :is_featured, :is_published
             )'
        );
        $stmt->execute($this->toolParams($input));
        $created = $this->getToolById((int) $this->pdo->lastInsertId());
        if ($created === null) {
            throw new RuntimeException('Created tool could not be reloaded.');
        }
        return $created;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateTool(int $id, array $input): ?array
    {
        if ($this->getToolById($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE tools SET
                slug = :slug, title = :title, category = :category, section_name = :section_name,
                description = :description, icon = :icon, accent_color = :accent_color, badge = :badge,
                tool_type = :tool_type, external_url = :external_url, sort_order = :sort_order,
                is_featured = :is_featured, is_published = :is_published
             WHERE id = :id'
        );
        $params = $this->toolParams($input);
        $params[':id'] = $id;
        $stmt->execute($params);
        return $this->getToolById($id);
    }

    public function getToolById(int $id): ?array
    {
        $this->ensureToolsSchema();
        $stmt = $this->pdo->prepare('SELECT * FROM tools WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapToolRow($row) : null;
    }

    public function deleteTool(int $id): bool
    {
        $this->ensureToolsSchema();
        $stmt = $this->pdo->prepare('DELETE FROM tools WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    private function toolParams(array $input): array
    {
        return [
            ':slug' => $input['slug'],
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':section_name' => $input['sectionName'],
            ':description' => $input['description'],
            ':icon' => $input['icon'],
            ':accent_color' => $input['accentColor'],
            ':badge' => $input['badge'],
            ':tool_type' => $input['toolType'],
            ':external_url' => $input['externalUrl'],
            ':sort_order' => $input['sortOrder'],
            ':is_featured' => $input['isFeatured'] ? 1 : 0,
            ':is_published' => $input['isPublished'] ? 1 : 0,
        ];
    }

    // -------------------------------------------------------------------------
    // Training Topics
    // -------------------------------------------------------------------------

    private function ensureTopicsSchema(): void
    {
        if ($this->topicsSchemaChecked) {
            return;
        }
        $this->topicsSchemaChecked = true;
        if (!$this->pdo->query("SHOW COLUMNS FROM training_topics LIKE 'cover_image_url'")->fetch()) {
            $this->pdo->exec("ALTER TABLE training_topics ADD COLUMN cover_image_url VARCHAR(500) NOT NULL DEFAULT '' AFTER syllabus_json");
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listTopics(bool $includeUnpublished): array
    {
        $this->ensureTopicsSchema();
        $sql = $includeUnpublished
            ? 'SELECT * FROM training_topics ORDER BY course_code ASC, id ASC'
            : 'SELECT * FROM training_topics WHERE is_published = 1 ORDER BY course_code ASC, id ASC';
        $rows = $this->pdo->query($sql)->fetchAll();
        return array_map([$this, 'mapTopicRow'], $rows);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getTopicById(int $id): ?array
    {
        $this->ensureTopicsSchema();
        $stmt = $this->pdo->prepare('SELECT * FROM training_topics WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapTopicRow($row) : null;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createTopic(array $input): array
    {
        $this->ensureTopicsSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO training_topics (
                course_code, title, category, level, duration, format, audience,
                summary, syllabus_json, cover_image_url, is_published
             ) VALUES (
                :course_code, :title, :category, :level, :duration, :format, :audience,
                :summary, :syllabus_json, :cover_image_url, :is_published
             )'
        );
        $stmt->execute([
            ':course_code' => $input['courseCode'],
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':level' => $input['level'],
            ':duration' => $input['duration'],
            ':format' => $input['format'],
            ':audience' => $input['audience'],
            ':summary' => $input['summary'],
            ':syllabus_json' => json_encode($input['syllabus'], JSON_UNESCAPED_UNICODE),
            ':cover_image_url' => (string) ($input['coverImageUrl'] ?? ''),
            ':is_published' => $input['isPublished'] ? 1 : 0,
        ]);

        return $this->getTopicById((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateTopic(int $id, array $input): ?array
    {
        if ($this->getTopicById($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE training_topics
                SET course_code = :course_code,
                    title = :title,
                    category = :category,
                    level = :level,
                    duration = :duration,
                    format = :format,
                    audience = :audience,
                    summary = :summary,
                    syllabus_json = :syllabus_json,
                    cover_image_url = :cover_image_url,
                    is_published = :is_published,
                    updated_at = CURRENT_TIMESTAMP
              WHERE id = :id'
        );
        $stmt->execute([
            ':course_code' => $input['courseCode'],
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':level' => $input['level'],
            ':duration' => $input['duration'],
            ':format' => $input['format'],
            ':audience' => $input['audience'],
            ':summary' => $input['summary'],
            ':syllabus_json' => json_encode($input['syllabus'], JSON_UNESCAPED_UNICODE),
            ':cover_image_url' => (string) ($input['coverImageUrl'] ?? ''),
            ':is_published' => $input['isPublished'] ? 1 : 0,
            ':id' => $id,
        ]);

        return $this->getTopicById($id);
    }

    public function deleteTopic(int $id): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM training_topics WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    // -------------------------------------------------------------------------
    // Certificates
    // -------------------------------------------------------------------------

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listCertificates(): array
    {
        $rows = $this->pdo
            ->query('SELECT * FROM certificates ORDER BY issue_date DESC, id DESC')
            ->fetchAll();
        return array_map([$this, 'mapCertificateRow'], $rows);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getCertificateById(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM certificates WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapCertificateRow($row) : null;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createCertificate(array $input): array
    {
        $stmt = $this->pdo->prepare(
            'INSERT INTO certificates (
                certificate_code, recipient_name, recipient_email, topic_id, program_title,
                issue_date, expiry_date, status, instructor_name, issuing_authority, notes
             ) VALUES (
                :certificate_code, :recipient_name, :recipient_email, :topic_id, :program_title,
                :issue_date, :expiry_date, :status, :instructor_name, :issuing_authority, :notes
             )'
        );
        $stmt->execute([
            ':certificate_code' => $input['certificateCode'],
            ':recipient_name' => $input['recipientName'],
            ':recipient_email' => $input['recipientEmail'],
            ':topic_id' => $input['topicId'],
            ':program_title' => $input['programTitle'],
            ':issue_date' => $input['issueDate'],
            ':expiry_date' => $input['expiryDate'],
            ':status' => $input['status'],
            ':instructor_name' => $input['instructorName'],
            ':issuing_authority' => $input['issuingAuthority'],
            ':notes' => $input['notes'],
        ]);

        return $this->getCertificateById((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateCertificate(int $id, array $input): ?array
    {
        if ($this->getCertificateById($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE certificates
                SET certificate_code = :certificate_code,
                    recipient_name = :recipient_name,
                    recipient_email = :recipient_email,
                    topic_id = :topic_id,
                    program_title = :program_title,
                    issue_date = :issue_date,
                    expiry_date = :expiry_date,
                    status = :status,
                    instructor_name = :instructor_name,
                    issuing_authority = :issuing_authority,
                    notes = :notes,
                    updated_at = CURRENT_TIMESTAMP
              WHERE id = :id'
        );
        $stmt->execute([
            ':certificate_code' => $input['certificateCode'],
            ':recipient_name' => $input['recipientName'],
            ':recipient_email' => $input['recipientEmail'],
            ':topic_id' => $input['topicId'],
            ':program_title' => $input['programTitle'],
            ':issue_date' => $input['issueDate'],
            ':expiry_date' => $input['expiryDate'],
            ':status' => $input['status'],
            ':instructor_name' => $input['instructorName'],
            ':issuing_authority' => $input['issuingAuthority'],
            ':notes' => $input['notes'],
            ':id' => $id,
        ]);

        return $this->getCertificateById($id);
    }

    public function deleteCertificate(int $id): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM certificates WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    // -------------------------------------------------------------------------
    // Admin Users
    // -------------------------------------------------------------------------

    private const DEFAULT_ADMIN_EMAIL = 'admin@renesacomputer.com';
    private const DEFAULT_ADMIN_HASH = '$2y$12$Oj3GO8VRFXu035/Xf4s4LeNBz7YgiB19FdmsL.slzjYtLBcUuf93m';
    private bool $adminSchemaChecked = false;

    private function ensureAdminSchema(): void
    {
        if ($this->adminSchemaChecked) {
            return;
        }
        $this->adminSchemaChecked = true;
        $col = $this->pdo->query("SHOW COLUMNS FROM admin_users LIKE 'role'")->fetch();
        if (!$col) {
            $this->pdo->exec("ALTER TABLE admin_users ADD COLUMN role VARCHAR(40) NOT NULL DEFAULT 'Super Admin' AFTER email");
        }
    }

    private function ensureDefaultAdmin(): void
    {
        $this->ensureAdminSchema();
        $count = (int) $this->pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
        if ($count === 0) {
            $stmt = $this->pdo->prepare(
                "INSERT IGNORE INTO admin_users (email, role, password_hash) VALUES (:email, 'Super Admin', :password_hash)"
            );
            $stmt->execute([
                ':email' => self::DEFAULT_ADMIN_EMAIL,
                ':password_hash' => self::DEFAULT_ADMIN_HASH,
            ]);
        }
    }

    public function hasDatabaseAdmin(): bool
    {
        $this->ensureDefaultAdmin();
        $count = (int) $this->pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
        return $count > 0;
    }

    /**
     * @return array{id: int, email: string}|null
     */
    public function claimInitialAdmin(string $email, string $passwordHash): ?array
    {
        $this->pdo->beginTransaction();
        try {
            $count = (int) $this->pdo->query('SELECT COUNT(*) FROM admin_users FOR UPDATE')->fetchColumn();
            if ($count > 0) {
                $this->pdo->rollBack();
                return null;
            }
            $stmt = $this->pdo->prepare(
                'INSERT INTO admin_users (email, password_hash) VALUES (:email, :password_hash)'
            );
            $normalizedEmail = strtolower(trim($email));
            $stmt->execute([
                ':email' => $normalizedEmail,
                ':password_hash' => $passwordHash,
            ]);
            $id = (int) $this->pdo->lastInsertId();
            $this->pdo->commit();
            return ['id' => $id, 'email' => $normalizedEmail];
        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $e;
        }
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findAdminByEmail(?string $email): ?array
    {
        $this->ensureDefaultAdmin();
        if ($email !== null && $email !== '') {
            $stmt = $this->pdo->prepare('SELECT * FROM admin_users WHERE LOWER(email) = LOWER(:email) LIMIT 1');
            $stmt->execute([':email' => $email]);
            $row = $stmt->fetch();
            return $row ?: null;
        }
        $row = $this->pdo->query('SELECT * FROM admin_users ORDER BY id ASC LIMIT 1')->fetch();
        return $row ?: null;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listAdmins(): array
    {
        $this->ensureDefaultAdmin();
        $rows = $this->pdo->query('SELECT id, email, role, created_at FROM admin_users ORDER BY id ASC')->fetchAll();
        return array_map(static fn (array $r): array => [
            'id' => (int) $r['id'],
            'email' => (string) $r['email'],
            'role' => (string) ($r['role'] ?? 'Admin'),
            'createdAt' => (string) $r['created_at'],
        ], $rows);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getAdminById(int $id): ?array
    {
        $this->ensureDefaultAdmin();
        $stmt = $this->pdo->prepare('SELECT id, email, role, created_at FROM admin_users WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $r = $stmt->fetch();
        if (!$r) {
            return null;
        }
        return [
            'id' => (int) $r['id'],
            'email' => (string) $r['email'],
            'role' => (string) ($r['role'] ?? 'Admin'),
            'createdAt' => (string) $r['created_at'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createAdmin(string $email, string $role, string $passwordHash): array
    {
        $this->ensureDefaultAdmin();
        $stmt = $this->pdo->prepare(
            'INSERT INTO admin_users (email, role, password_hash) VALUES (:email, :role, :password_hash)'
        );
        $stmt->execute([
            ':email' => strtolower(trim($email)),
            ':role' => $role,
            ':password_hash' => $passwordHash,
        ]);
        $id = (int) $this->pdo->lastInsertId();
        $created = $this->getAdminById($id);
        if ($created === null) {
            throw new RuntimeException('Failed to fetch created admin user.');
        }
        return $created;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function updateAdmin(int $id, string $email, string $role, ?string $passwordHash): ?array
    {
        $this->ensureDefaultAdmin();
        if ($this->getAdminById($id) === null) {
            return null;
        }
        if ($passwordHash !== null) {
            $stmt = $this->pdo->prepare(
                'UPDATE admin_users SET email = :email, role = :role, password_hash = :password_hash WHERE id = :id'
            );
            $stmt->execute([
                ':email' => strtolower(trim($email)),
                ':role' => $role,
                ':password_hash' => $passwordHash,
                ':id' => $id,
            ]);
        } else {
            $stmt = $this->pdo->prepare(
                'UPDATE admin_users SET email = :email, role = :role WHERE id = :id'
            );
            $stmt->execute([
                ':email' => strtolower(trim($email)),
                ':role' => $role,
                ':id' => $id,
            ]);
        }
        return $this->getAdminById($id);
    }

    public function deleteAdmin(int $id): bool
    {
        $this->ensureDefaultAdmin();
        $stmt = $this->pdo->prepare('DELETE FROM admin_users WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    // -------------------------------------------------------------------------
    // Dashboard & Backups
    // -------------------------------------------------------------------------

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getRecentVerifications(int $limit = 10): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, certificate_code, outcome, checked_at
               FROM verification_logs
              ORDER BY id DESC
              LIMIT :lim'
        );
        $stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll();

        return array_map(static fn (array $r): array => [
            'id' => (int) $r['id'],
            'certificateCode' => (string) $r['certificate_code'],
            'outcome' => (string) $r['outcome'],
            'checkedAt' => (string) $r['checked_at'],
        ], $rows);
    }

    /**
     * @return array<string, mixed>
     */
    public function getDashboardStats(string $backupDir): array
    {
        $services = $this->listServices(true);
        $topics = $this->listTopics(true);
        $certs = $this->listCertificates();

        $validCertificates = 0;
        $revokedCertificates = 0;
        $expiredCertificates = 0;

        foreach ($certs as $cert) {
            $eff = CertificateRepository::resolveEffectiveStatus($cert['status'], $cert['expiryDate']);
            if ($eff === 'valid') {
                $validCertificates++;
            } elseif ($eff === 'revoked') {
                $revokedCertificates++;
            } else {
                $expiredCertificates++;
            }
        }

        $publishedServices = count(array_filter($services, static fn (array $s): bool => (bool) $s['isPublished']));
        $publishedTopics = count(array_filter($topics, static fn (array $t): bool => (bool) $t['isPublished']));
        $backups = $this->listBackups($backupDir);

        return [
            'totalServices' => count($services),
            'publishedServices' => $publishedServices,
            'totalTopics' => count($topics),
            'publishedTopics' => $publishedTopics,
            'totalCertificates' => count($certs),
            'validCertificates' => $validCertificates,
            'revokedCertificates' => $revokedCertificates,
            'expiredCertificates' => $expiredCertificates,
            'recentVerifications' => $this->getRecentVerifications(10),
            'latestBackup' => $backups[0] ?? null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createBackupSnapshot(string $backupDir): array
    {
        if (!is_dir($backupDir) && !mkdir($backupDir, 0750, true) && !is_dir($backupDir)) {
            throw new RuntimeException('Unable to create backup directory.');
        }

        $resolvedDir = realpath($backupDir);
        if ($resolvedDir === false) {
            throw new RuntimeException('Invalid backup directory.');
        }

        $ms = (int) (microtime(true) * 1000) % 1000;
        $filename = sprintf('backup-%s-%03dZ.json', gmdate('Y-m-d\TH-i-s'), $ms);
        $targetFile = $resolvedDir . DIRECTORY_SEPARATOR . $filename;

        $services = $this->listServices(true);
        $topics = $this->listTopics(true);
        $certificates = $this->listCertificates();
        $aboutTeamMembers = $this->listAboutTeamMembers(true);
        $jobCirculars = $this->listJobCirculars(true);
        $settings = $this->getSettings();
        $exportedAt = gmdate('c');

        $payload = [
            'schemaVersion' => '1.0',
            'exportedAt' => $exportedAt,
            'counts' => [
                'services' => count($services),
                'topics' => count($topics),
                'certificates' => count($certificates),
                'aboutTeamMembers' => count($aboutTeamMembers),
                'jobCirculars' => count($jobCirculars),
            ],
            'data' => [
                'settings' => $settings,
                'services' => $services,
                'trainingTopics' => $topics,
                'certificates' => $certificates,
                'aboutTeamMembers' => $aboutTeamMembers,
                'jobCirculars' => $jobCirculars,
            ],
        ];

        $serialized = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($serialized === false || file_put_contents($targetFile, $serialized) === false) {
            throw new RuntimeException('Unable to write backup snapshot.');
        }

        return [
            'filename' => $filename,
            'createdAt' => $exportedAt,
            'sizeBytes' => (int) filesize($targetFile),
            'serviceCount' => count($services),
            'topicCount' => count($topics),
            'certificateCount' => count($certificates),
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listBackups(string $backupDir): array
    {
        $resolvedDir = realpath($backupDir);
        if ($resolvedDir === false || !is_dir($resolvedDir)) {
            return [];
        }

        $entries = scandir($resolvedDir);
        if ($entries === false) {
            return [];
        }

        $files = array_values(array_filter(
            $entries,
            static fn (string $f): bool => Validator::isSafeBackupFilename($f)
        ));
        rsort($files, SORT_STRING);

        $records = [];
        foreach ($files as $filename) {
            $path = $resolvedDir . DIRECTORY_SEPARATOR . $filename;
            if (!is_file($path)) {
                continue;
            }
            $raw = file_get_contents($path);
            $parsed = is_string($raw) ? json_decode($raw, true) : null;
            if (!is_array($parsed)) {
                continue;
            }
            $records[] = [
                'filename' => $filename,
                'createdAt' => (string) ($parsed['exportedAt'] ?? gmdate('c', (int) filemtime($path))),
                'sizeBytes' => (int) filesize($path),
                'serviceCount' => (int) ($parsed['counts']['services'] ?? 0),
                'topicCount' => (int) ($parsed['counts']['topics'] ?? 0),
                'certificateCount' => (int) ($parsed['counts']['certificates'] ?? 0),
            ];
        }

        return $records;
    }

    public function readBackupFile(string $backupDir, string $filename): ?string
    {
        if (!Validator::isSafeBackupFilename($filename)) {
            return null;
        }
        $resolvedDir = realpath($backupDir);
        if ($resolvedDir === false) {
            return null;
        }
        $target = realpath($resolvedDir . DIRECTORY_SEPARATOR . $filename);
        if ($target === false || !str_starts_with($target, $resolvedDir . DIRECTORY_SEPARATOR) || !is_file($target)) {
            return null;
        }
        $content = file_get_contents($target);
        return is_string($content) ? $content : null;
    }

    // -------------------------------------------------------------------------
    // Row Mappers
    // -------------------------------------------------------------------------

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapToolRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'category' => (string) $row['category'],
            'sectionName' => (string) $row['section_name'],
            'description' => (string) $row['description'],
            'icon' => (string) $row['icon'],
            'accentColor' => (string) $row['accent_color'],
            'badge' => (string) $row['badge'],
            'toolType' => (string) $row['tool_type'],
            'externalUrl' => (string) $row['external_url'],
            'sortOrder' => (int) $row['sort_order'],
            'isFeatured' => (bool) $row['is_featured'],
            'isPublished' => (bool) $row['is_published'],
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    private function mapServiceRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'category' => (string) $row['category'],
            'engagementModel' => (string) $row['engagement_model'],
            'typicalDuration' => (string) $row['typical_duration'],
            'summary' => (string) $row['summary'],
            'deliverables' => $this->decodeJsonArray((string) $row['deliverables_json']),
            'coverImageUrl' => (string) ($row['cover_image_url'] ?? ''),
            'sortOrder' => (int) $row['sort_order'],
            'isPublished' => ((int) $row['is_published']) === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapTopicRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'courseCode' => (string) $row['course_code'],
            'title' => (string) $row['title'],
            'category' => (string) $row['category'],
            'level' => (string) $row['level'],
            'duration' => (string) $row['duration'],
            'format' => (string) $row['format'],
            'audience' => (string) $row['audience'],
            'summary' => (string) $row['summary'],
            'syllabus' => $this->decodeJsonArray((string) $row['syllabus_json']),
            'coverImageUrl' => (string) ($row['cover_image_url'] ?? ''),
            'isPublished' => ((int) $row['is_published']) === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapCertificateRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'certificateCode' => (string) $row['certificate_code'],
            'recipientName' => (string) $row['recipient_name'],
            'recipientEmail' => (string) $row['recipient_email'],
            'topicId' => $row['topic_id'] !== null ? (int) $row['topic_id'] : null,
            'programTitle' => (string) $row['program_title'],
            'issueDate' => (string) $row['issue_date'],
            'expiryDate' => $row['expiry_date'] !== null ? (string) $row['expiry_date'] : null,
            'status' => (string) $row['status'],
            'instructorName' => (string) $row['instructor_name'],
            'issuingAuthority' => (string) $row['issuing_authority'],
            'notes' => (string) ($row['notes'] ?? ''),
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapSettingsRow(array $row): array
    {
        return [
            'practiceName' => (string) $row['practice_name'],
            'tagline' => (string) $row['tagline'],
            'heroHeading' => (string) $row['hero_heading'],
            'heroSummary' => (string) $row['hero_summary'],
            'aboutHeading' => ((string) ($row['about_heading'] ?? '')) ?: self::DEFAULT_ABOUT_HEADING,
            'aboutContent' => ((string) ($row['about_content'] ?? '')) ?: self::DEFAULT_ABOUT_CONTENT,
            'aboutImageUrl' => (string) ($row['about_image_url'] ?? self::DEFAULT_ABOUT_IMAGE),
            'contactEmail' => (string) $row['contact_email'],
            'whatsappNumber' => (string) ($row['whatsapp_number'] ?? self::DEFAULT_WHATSAPP_NUMBER),
            'officeLocation' => (string) $row['office_location'],
            'officeHours' => (string) $row['office_hours'],
            'issuingAuthority' => (string) $row['issuing_authority'],
            'logoImageUrl' => (string) ($row['logo_image_url'] ?? self::DEFAULT_LOGO_IMAGE),
            'logoWidth' => ((int) ($row['logo_width'] ?? 0)) ?: self::DEFAULT_LOGO_WIDTH,
            'logoHeight' => ((int) ($row['logo_height'] ?? 0)) ?: self::DEFAULT_LOGO_HEIGHT,
            'servicesImageUrl' => ((string) ($row['services_image_url'] ?? '')) ?: self::DEFAULT_SERVICES_IMAGE,
            'trainingImageUrl' => ((string) ($row['training_image_url'] ?? '')) ?: self::DEFAULT_TRAINING_IMAGE,
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapAboutTeamMemberRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'role' => (string) $row['role'],
            'bio' => (string) ($row['bio'] ?? ''),
            'imageUrl' => (string) ($row['image_url'] ?? ''),
            'sortOrder' => (int) $row['sort_order'],
            'isPublished' => ((int) $row['is_published']) === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapJobCircularRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'category' => (string) $row['category'],
            'description' => (string) ($row['description'] ?? ''),
            'imageUrl' => (string) ($row['image_url'] ?? ''),
            'sortOrder' => (int) $row['sort_order'],
            'isPublished' => ((int) $row['is_published']) === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    // -------------------------------------------------------------------------
    // Tool Access Users (Online Tools lock)
    // -------------------------------------------------------------------------

    private function ensureToolAccessUsersSchema(): void
    {
        if ($this->toolAccessUsersSchemaChecked) {
            return;
        }
        $this->pdo->exec(
            "CREATE TABLE IF NOT EXISTS tool_access_users (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                notes VARCHAR(255) NOT NULL DEFAULT '',
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
        $this->toolAccessUsersSchemaChecked = true;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listToolAccessUsers(): array
    {
        $this->ensureToolAccessUsersSchema();
        $rows = $this->pdo->query(
            'SELECT id, username, is_active, notes, created_at, updated_at FROM tool_access_users ORDER BY id DESC'
        )->fetchAll();
        return array_map([$this, 'mapToolAccessUserRow'], $rows);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getToolAccessUserById(int $id): ?array
    {
        $this->ensureToolAccessUsersSchema();
        $stmt = $this->pdo->prepare(
            'SELECT id, username, is_active, notes, created_at, updated_at FROM tool_access_users WHERE id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapToolAccessUserRow($row) : null;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findToolAccessUserByUsername(string $username): ?array
    {
        $this->ensureToolAccessUsersSchema();
        $stmt = $this->pdo->prepare(
            'SELECT id, username, password_hash, is_active, notes, created_at, updated_at FROM tool_access_users WHERE LOWER(username) = LOWER(:username) LIMIT 1'
        );
        $stmt->execute([':username' => trim($username)]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    /**
     * @return array<string, mixed>
     */
    public function createToolAccessUser(string $username, string $passwordHash, bool $isActive, string $notes): array
    {
        $this->ensureToolAccessUsersSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO tool_access_users (username, password_hash, is_active, notes)
             VALUES (:username, :password_hash, :is_active, :notes)'
        );
        $stmt->execute([
            ':username' => trim($username),
            ':password_hash' => $passwordHash,
            ':is_active' => $isActive ? 1 : 0,
            ':notes' => trim($notes),
        ]);
        return $this->getToolAccessUserById((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function updateToolAccessUser(int $id, string $username, ?string $passwordHash, bool $isActive, string $notes): ?array
    {
        if ($this->getToolAccessUserById($id) === null) {
            return null;
        }
        if ($passwordHash !== null) {
            $stmt = $this->pdo->prepare(
                'UPDATE tool_access_users
                    SET username = :username,
                        password_hash = :password_hash,
                        is_active = :is_active,
                        notes = :notes
                  WHERE id = :id'
            );
            $stmt->execute([
                ':username' => trim($username),
                ':password_hash' => $passwordHash,
                ':is_active' => $isActive ? 1 : 0,
                ':notes' => trim($notes),
                ':id' => $id,
            ]);
        } else {
            $stmt = $this->pdo->prepare(
                'UPDATE tool_access_users
                    SET username = :username,
                        is_active = :is_active,
                        notes = :notes
                  WHERE id = :id'
            );
            $stmt->execute([
                ':username' => trim($username),
                ':is_active' => $isActive ? 1 : 0,
                ':notes' => trim($notes),
                ':id' => $id,
            ]);
        }
        return $this->getToolAccessUserById($id);
    }

    public function deleteToolAccessUser(int $id): bool
    {
        $this->ensureToolAccessUsersSchema();
        $stmt = $this->pdo->prepare('DELETE FROM tool_access_users WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapToolAccessUserRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'username' => (string) $row['username'],
            'isActive' => ((int) $row['is_active']) === 1,
            'notes' => (string) ($row['notes'] ?? ''),
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    // -------------------------------------------------------------------------
    // Online Services (Bangladesh Government Portals Directory)
    // -------------------------------------------------------------------------

    private function ensureOnlineServicesSchema(): void
    {
        if ($this->onlineServicesSchemaChecked) {
            return;
        }
        $this->pdo->exec(
            "CREATE TABLE IF NOT EXISTS online_services (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(160) NOT NULL,
                category VARCHAR(80) NOT NULL,
                url VARCHAR(500) NOT NULL,
                description VARCHAR(400) NOT NULL DEFAULT '',
                icon VARCHAR(40) NOT NULL DEFAULT 'globe',
                accent_color CHAR(7) NOT NULL DEFAULT '#0f766e',
                sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
                is_published TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_online_services_published_order (is_published, sort_order, id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $count = (int) $this->pdo->query('SELECT COUNT(*) FROM online_services')->fetchColumn();
        if ($count === 0) {
            $seedFile = __DIR__ . '/../config/online_services.json';
            $seedContent = is_file($seedFile) ? file_get_contents($seedFile) : false;
            $items = is_string($seedContent) ? json_decode($seedContent, true) : null;
            if (is_array($items)) {
                $insert = $this->pdo->prepare(
                    'INSERT INTO online_services (
                        title, category, url, description, icon, accent_color, sort_order, is_published
                     ) VALUES (
                        :title, :category, :url, :description, :icon, :accent_color, :sort_order, :is_published
                     )'
                );
                foreach ($items as $item) {
                    if (!is_array($item)) continue;
                    $insert->execute([
                        ':title' => (string) ($item['title'] ?? ''),
                        ':category' => (string) ($item['category'] ?? ''),
                        ':url' => (string) ($item['url'] ?? ''),
                        ':description' => (string) ($item['description'] ?? ''),
                        ':icon' => (string) ($item['icon'] ?? 'globe'),
                        ':accent_color' => (string) ($item['accentColor'] ?? '#0f766e'),
                        ':sort_order' => (int) ($item['sortOrder'] ?? 0),
                        ':is_published' => !empty($item['isPublished']) ? 1 : 0,
                    ]);
                }
            }
        }
        $this->onlineServicesSchemaChecked = true;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listOnlineServices(bool $includeUnpublished, ?string $category = null, ?string $query = null): array
    {
        $this->ensureOnlineServicesSchema();
        $sql = $includeUnpublished
            ? 'SELECT * FROM online_services ORDER BY sort_order ASC, id ASC'
            : 'SELECT * FROM online_services WHERE is_published = 1 ORDER BY sort_order ASC, id ASC';
        $items = array_map([$this, 'mapOnlineServiceRow'], $this->pdo->query($sql)->fetchAll());
        $cat = $category !== null ? mb_strtolower(trim($category)) : '';
        $needle = $query !== null ? mb_strtolower(trim($query)) : '';
        return array_values(array_filter($items, static function (array $item) use ($cat, $needle): bool {
            if ($cat !== '' && $cat !== 'all' && $cat !== 'সব সেবা' && mb_strtolower((string) $item['category']) !== $cat) {
                return false;
            }
            if ($needle !== '') {
                $hay = mb_strtolower($item['title'] . ' ' . $item['category'] . ' ' . $item['description'] . ' ' . $item['url']);
                if (mb_strpos($hay, $needle) === false) {
                    return false;
                }
            }
            return true;
        }));
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getOnlineServiceById(int $id): ?array
    {
        $this->ensureOnlineServicesSchema();
        $stmt = $this->pdo->prepare('SELECT * FROM online_services WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->mapOnlineServiceRow($row) : null;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function createOnlineService(array $input): array
    {
        $this->ensureOnlineServicesSchema();
        $stmt = $this->pdo->prepare(
            'INSERT INTO online_services (title, category, url, description, icon, accent_color, sort_order, is_published)
             VALUES (:title, :category, :url, :description, :icon, :accent_color, :sort_order, :is_published)'
        );
        $stmt->execute([
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':url' => $input['url'],
            ':description' => $input['description'],
            ':icon' => $input['icon'],
            ':accent_color' => $input['accentColor'],
            ':sort_order' => $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
        ]);
        return $this->getOnlineServiceById((int) $this->pdo->lastInsertId()) ?? [];
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>|null
     */
    public function updateOnlineService(int $id, array $input): ?array
    {
        if ($this->getOnlineServiceById($id) === null) {
            return null;
        }
        $stmt = $this->pdo->prepare(
            'UPDATE online_services
                SET title = :title,
                    category = :category,
                    url = :url,
                    description = :description,
                    icon = :icon,
                    accent_color = :accent_color,
                    sort_order = :sort_order,
                    is_published = :is_published
              WHERE id = :id'
        );
        $stmt->execute([
            ':title' => $input['title'],
            ':category' => $input['category'],
            ':url' => $input['url'],
            ':description' => $input['description'],
            ':icon' => $input['icon'],
            ':accent_color' => $input['accentColor'],
            ':sort_order' => $input['sortOrder'],
            ':is_published' => $input['isPublished'] ? 1 : 0,
            ':id' => $id,
        ]);
        return $this->getOnlineServiceById($id);
    }

    public function deleteOnlineService(int $id): bool
    {
        $this->ensureOnlineServicesSchema();
        $stmt = $this->pdo->prepare('DELETE FROM online_services WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function mapOnlineServiceRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'category' => (string) $row['category'],
            'url' => (string) $row['url'],
            'description' => (string) ($row['description'] ?? ''),
            'icon' => (string) ($row['icon'] ?? 'globe'),
            'accentColor' => (string) ($row['accent_color'] ?? '#0f766e'),
            'sortOrder' => (int) $row['sort_order'],
            'isPublished' => ((int) $row['is_published']) === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @return array<int, string>
     */
    private function decodeJsonArray(string $raw): array
    {
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            return [];
        }
        return array_map(static fn (mixed $v): string => (string) $v, $decoded);
    }
}
