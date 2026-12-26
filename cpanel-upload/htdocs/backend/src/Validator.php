<?php
declare(strict_types=1);

namespace AldenAdvisory;

/**
 * Strict input validation matching the Node/Zod API schemas.
 */
final class Validator
{
    private const DATE_PATTERN = '/^\d{4}-\d{2}-\d{2}$/';
    private const CERT_CODE_PATTERN = '/^[A-Z0-9][A-Z0-9-]{3,39}$/';
    private const COURSE_CODE_PATTERN = '/^[A-Z0-9][A-Z0-9-]{1,19}$/';
    private const BACKUP_FILENAME_PATTERN = '/^backup-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.json$/';

    /** @var array<int, string> */
    private const TOPIC_LEVELS = ['Foundational', 'Intermediate', 'Advanced', 'Executive'];

    /** @var array<int, string> */
    private const CERT_STATUSES = ['valid', 'revoked', 'expired'];

    /** @var array<int, string> */
    private const ADMIN_ROLES = ['Super Admin', 'Admin', 'Editor', 'Moderator'];

    public static function normalizeCertificateCode(string $raw): string
    {
        return strtoupper(trim($raw));
    }

    public static function isValidCertificateCodeFormat(string $code): bool
    {
        return preg_match(self::CERT_CODE_PATTERN, self::normalizeCertificateCode($code)) === 1;
    }

    public static function parsePositiveIntId(string $raw): ?int
    {
        if (preg_match('/^\d+$/', $raw) !== 1) {
            return null;
        }
        $val = (int) $raw;
        return $val > 0 ? $val : null;
    }

    public static function isSafeBackupFilename(string $filename): bool
    {
        return preg_match(self::BACKUP_FILENAME_PATTERN, $filename) === 1;
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array<string, mixed>}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateServiceInput(array $input): array
    {
        $details = [];
        $title = self::cleanStr($input['title'] ?? '');
        $category = self::cleanStr($input['category'] ?? '');
        $engagementModel = self::cleanStr($input['engagementModel'] ?? '');
        $typicalDuration = self::cleanStr($input['typicalDuration'] ?? '');
        $summary = self::cleanStr($input['summary'] ?? '');
        $deliverablesRaw = $input['deliverables'] ?? [];
        $coverImageUrl = self::cleanStr($input['coverImageUrl'] ?? '');
        $sortOrder = isset($input['sortOrder']) ? (int) $input['sortOrder'] : 0;
        $isPublished = array_key_exists('isPublished', $input) ? (bool) $input['isPublished'] : true;

        if (mb_strlen($title) < 3 || mb_strlen($title) > 140) {
            $details[] = 'title: Title must be between 3 and 140 characters';
        }

        if (mb_strlen($category) < 2 || mb_strlen($category) > 60) {
            $details[] = 'category: Category is required';
        }
        if (mb_strlen($engagementModel) < 2 || mb_strlen($engagementModel) > 60) {
            $details[] = 'engagementModel: Engagement model is required';
        }
        if (mb_strlen($typicalDuration) < 2 || mb_strlen($typicalDuration) > 60) {
            $details[] = 'typicalDuration: Duration is required';
        }
        if (mb_strlen($summary) < 10 || mb_strlen($summary) > 1200) {
            $details[] = 'summary: Summary must be between 10 and 1200 characters';
        }

        $deliverables = self::cleanStringArray($deliverablesRaw, 2, 160);
        if (count($deliverables) < 1 || count($deliverables) > 12) {
            $details[] = 'deliverables: At least one valid deliverable (max 12) is required';
        }

        if ($coverImageUrl !== '' && (mb_strlen($coverImageUrl) > 500 || !self::isSafeImageUrl($coverImageUrl))) {
            $details[] = 'coverImageUrl: Cover image must be a valid http(s) or relative path URL';
        }

        if ($sortOrder < 0 || $sortOrder > 999) {
            $details[] = 'sortOrder: Sort order must be between 0 and 999';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'title' => $title,
                'category' => $category,
                'engagementModel' => $engagementModel,
                'typicalDuration' => $typicalDuration,
                'summary' => $summary,
                'deliverables' => $deliverables,
                'coverImageUrl' => $coverImageUrl,
                'sortOrder' => $sortOrder,
                'isPublished' => $isPublished,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array<string, mixed>}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateToolInput(array $input): array
    {
        $details = [];
        $slug = strtolower(self::cleanStr($input['slug'] ?? ''));
        $title = self::cleanStr($input['title'] ?? '');
        $category = self::cleanStr($input['category'] ?? '');
        $sectionName = self::cleanStr($input['sectionName'] ?? 'All Tools') ?: 'All Tools';
        $description = self::cleanStr($input['description'] ?? '');
        $icon = self::cleanStr($input['icon'] ?? 'wrench') ?: 'wrench';
        $accentColor = self::cleanStr($input['accentColor'] ?? '#4f46e5');
        $badge = self::cleanStr($input['badge'] ?? '');
        $toolType = self::cleanStr($input['toolType'] ?? 'builtin');
        $externalUrl = self::cleanStr($input['externalUrl'] ?? '');
        $sortOrder = filter_var($input['sortOrder'] ?? 0, FILTER_VALIDATE_INT);
        $isFeatured = filter_var($input['isFeatured'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $isPublished = filter_var($input['isPublished'] ?? true, FILTER_VALIDATE_BOOLEAN);

        if (preg_match('/^[a-z0-9][a-z0-9-]{1,59}$/', $slug) !== 1) {
            $details[] = 'slug: Slug must be 2–60 lowercase letters, numbers, or hyphens';
        }
        if (mb_strlen($title) < 2 || mb_strlen($title) > 140) {
            $details[] = 'title: Title must be between 2 and 140 characters';
        }
        if (mb_strlen($category) < 2 || mb_strlen($category) > 80) {
            $details[] = 'category: Category must be between 2 and 80 characters';
        }
        if (mb_strlen($sectionName) > 80) {
            $details[] = 'sectionName: Section name must be at most 80 characters';
        }
        if (mb_strlen($description) > 500) {
            $details[] = 'description: Description must be at most 500 characters';
        }
        if (mb_strlen($icon) < 1 || mb_strlen($icon) > 40) {
            $details[] = 'icon: Icon must be between 1 and 40 characters';
        }
        if (preg_match('/^#[0-9a-fA-F]{6}$/', $accentColor) !== 1) {
            $details[] = 'accentColor: Accent color must be a valid 6-digit hex color';
        }
        if (mb_strlen($badge) > 30) {
            $details[] = 'badge: Badge must be at most 30 characters';
        }
        if (!in_array($toolType, ['builtin', 'external'], true)) {
            $details[] = 'toolType: Tool type must be builtin or external';
        }
        if ($externalUrl !== '' && !self::isSafeImageUrl($externalUrl)) {
            $details[] = 'externalUrl: External URL must be a valid http(s) or relative path URL';
        }
        if ($toolType === 'external' && $externalUrl === '') {
            $details[] = 'externalUrl: External tools require a URL';
        }
        if ($sortOrder === false || $sortOrder < 0 || $sortOrder > 9999) {
            $details[] = 'sortOrder: Sort order must be between 0 and 9999';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'slug' => $slug,
                'title' => $title,
                'category' => $category,
                'sectionName' => $sectionName,
                'description' => $description,
                'icon' => $icon,
                'accentColor' => $accentColor,
                'badge' => $badge,
                'toolType' => $toolType,
                'externalUrl' => $externalUrl,
                'sortOrder' => (int) $sortOrder,
                'isFeatured' => $isFeatured,
                'isPublished' => $isPublished,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array<string, mixed>}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateTopicInput(array $input): array
    {
        $details = [];
        $courseCode = strtoupper(self::cleanStr($input['courseCode'] ?? ''));
        $title = self::cleanStr($input['title'] ?? '');
        $category = self::cleanStr($input['category'] ?? '');
        $level = self::cleanStr($input['level'] ?? '');
        $duration = self::cleanStr($input['duration'] ?? '');
        $format = self::cleanStr($input['format'] ?? '');
        $audience = self::cleanStr($input['audience'] ?? '');
        $summary = self::cleanStr($input['summary'] ?? '');
        $syllabusRaw = $input['syllabus'] ?? [];
        $coverImageUrl = self::cleanStr($input['coverImageUrl'] ?? '');
        $isPublished = array_key_exists('isPublished', $input) ? (bool) $input['isPublished'] : true;

        if (preg_match(self::COURSE_CODE_PATTERN, $courseCode) !== 1) {
            $details[] = 'courseCode: Course code must be 2–20 uppercase letters, numbers, or hyphens (e.g., TRN-101)';
        }
        if (mb_strlen($title) < 3 || mb_strlen($title) > 160) {
            $details[] = 'title: Title must be between 3 and 160 characters';
        }
        if (mb_strlen($category) < 2 || mb_strlen($category) > 60) {
            $details[] = 'category: Category is required';
        }
        if (!in_array($level, self::TOPIC_LEVELS, true)) {
            $details[] = 'level: Invalid training level';
        }
        if (mb_strlen($duration) < 2 || mb_strlen($duration) > 60) {
            $details[] = 'duration: Duration is required';
        }
        if (mb_strlen($format) < 2 || mb_strlen($format) > 80) {
            $details[] = 'format: Format is required';
        }
        if (mb_strlen($audience) < 2 || mb_strlen($audience) > 160) {
            $details[] = 'audience: Target audience is required';
        }
        if (mb_strlen($summary) < 10 || mb_strlen($summary) > 1200) {
            $details[] = 'summary: Summary must be between 10 and 1200 characters';
        }

        if ($syllabusRaw === null || $syllabusRaw === []) {
            $syllabus = [];
        } else {
            $syllabus = self::cleanStringArray($syllabusRaw, 1, 500);
            if ($syllabus === []) {
                $details[] = 'syllabus: Each syllabus module must be between 1 and 500 characters';
            }
        }

        if ($coverImageUrl !== '' && (mb_strlen($coverImageUrl) > 500 || !self::isSafeImageUrl($coverImageUrl))) {
            $details[] = 'coverImageUrl: Cover image must be a valid http(s) or relative path URL';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'courseCode' => $courseCode,
                'title' => $title,
                'category' => $category,
                'level' => $level,
                'duration' => $duration,
                'format' => $format,
                'audience' => $audience,
                'summary' => $summary,
                'syllabus' => $syllabus,
                'coverImageUrl' => $coverImageUrl,
                'isPublished' => $isPublished,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array<string, mixed>}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateCertificateInput(array $input): array
    {
        $details = [];
        $code = self::normalizeCertificateCode((string) ($input['certificateCode'] ?? ''));
        $recipientName = self::cleanStr($input['recipientName'] ?? '');
        $recipientEmail = self::cleanStr($input['recipientEmail'] ?? '');
        $topicIdRaw = $input['topicId'] ?? null;
        $topicId = ($topicIdRaw === null || $topicIdRaw === '') ? null : (int) $topicIdRaw;
        $programTitle = self::cleanStr($input['programTitle'] ?? '');
        $issueDate = self::cleanStr($input['issueDate'] ?? '');
        $expiryRaw = $input['expiryDate'] ?? null;
        $expiryDate = ($expiryRaw === null || self::cleanStr($expiryRaw) === '') ? null : self::cleanStr($expiryRaw);
        $status = self::cleanStr($input['status'] ?? 'valid');
        $instructorName = self::cleanStr($input['instructorName'] ?? '');
        $issuingAuthority = self::cleanStr($input['issuingAuthority'] ?? '');
        $notes = self::cleanStr($input['notes'] ?? '');

        if (preg_match(self::CERT_CODE_PATTERN, $code) !== 1) {
            $details[] = 'certificateCode: Certificate ID must be 4–40 uppercase letters, digits, or hyphens (e.g., CERT-2026-001)';
        }
        if (mb_strlen($recipientName) < 2 || mb_strlen($recipientName) > 120) {
            $details[] = 'recipientName: Recipient name is required';
        }
        if (!filter_var($recipientEmail, FILTER_VALIDATE_EMAIL) || mb_strlen($recipientEmail) > 160) {
            $details[] = 'recipientEmail: Valid recipient email is required';
        }
        if ($topicId !== null && $topicId <= 0) {
            $details[] = 'topicId: Invalid topic ID';
        }
        if (mb_strlen($programTitle) < 3 || mb_strlen($programTitle) > 180) {
            $details[] = 'programTitle: Program title is required';
        }
        if (preg_match(self::DATE_PATTERN, $issueDate) !== 1) {
            $details[] = 'issueDate: Issue date must use YYYY-MM-DD format';
        }
        if ($expiryDate !== null && preg_match(self::DATE_PATTERN, $expiryDate) !== 1) {
            $details[] = 'expiryDate: Expiry date must use YYYY-MM-DD format';
        }
        if (!in_array($status, self::CERT_STATUSES, true)) {
            $details[] = 'status: Status must be valid, revoked, or expired';
        }
        if (mb_strlen($instructorName) < 2 || mb_strlen($instructorName) > 120) {
            $details[] = 'instructorName: Instructor name is required';
        }
        if (mb_strlen($issuingAuthority) < 2 || mb_strlen($issuingAuthority) > 140) {
            $details[] = 'issuingAuthority: Issuing authority is required';
        }
        if (mb_strlen($notes) > 500) {
            $details[] = 'notes: Notes cannot exceed 500 characters';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'certificateCode' => $code,
                'recipientName' => $recipientName,
                'recipientEmail' => $recipientEmail,
                'topicId' => $topicId,
                'programTitle' => $programTitle,
                'issueDate' => $issueDate,
                'expiryDate' => $expiryDate,
                'status' => $status,
                'instructorName' => $instructorName,
                'issuingAuthority' => $issuingAuthority,
                'notes' => $notes,
            ],
        ];
    }

    private const DEFAULT_WHATSAPP_NUMBER = '+880 1792-785028';
    private const DEFAULT_SERVICES_IMAGE = '/src/assets/images/classic_advisory_hall_1796272461351.jpg';
    private const DEFAULT_TRAINING_IMAGE = '/src/assets/images/classic_seminar_room_1796272463110.jpg';
    private const DEFAULT_LOGO_IMAGE = '';

    public static function isSafeImageUrl(string $url): bool
    {
        $trimmed = trim($url);
        if ($trimmed === '' || mb_strlen($trimmed) > 500) {
            return false;
        }
        if (str_starts_with($trimmed, '/')) {
            return !str_starts_with($trimmed, '//');
        }
        $scheme = parse_url($trimmed, PHP_URL_SCHEME);
        return is_string($scheme) && in_array(strtolower($scheme), ['http', 'https'], true);
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array<string, string>}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateSettingsInput(array $input): array
    {
        $details = [];
        $practiceName = self::cleanStr($input['practiceName'] ?? '');
        $tagline = self::cleanStr($input['tagline'] ?? '');
        $heroHeading = self::cleanStr($input['heroHeading'] ?? '');
        $heroSummary = self::cleanStr($input['heroSummary'] ?? '');
        $contactEmail = self::cleanStr($input['contactEmail'] ?? '');
        $whatsappNumber = array_key_exists('whatsappNumber', $input)
            ? self::cleanStr($input['whatsappNumber'])
            : self::DEFAULT_WHATSAPP_NUMBER;
        $officeLocation = self::cleanStr($input['officeLocation'] ?? '');
        $officeHours = self::cleanStr($input['officeHours'] ?? '');
        $issuingAuthority = self::cleanStr($input['issuingAuthority'] ?? '');
        $logoImageUrl = self::cleanStr($input['logoImageUrl'] ?? self::DEFAULT_LOGO_IMAGE);
        $logoWidth = filter_var($input['logoWidth'] ?? 240, FILTER_VALIDATE_INT);
        $logoHeight = filter_var($input['logoHeight'] ?? 48, FILTER_VALIDATE_INT);
        $servicesImageUrl = self::cleanStr($input['servicesImageUrl'] ?? '') ?: self::DEFAULT_SERVICES_IMAGE;
        $trainingImageUrl = self::cleanStr($input['trainingImageUrl'] ?? '') ?: self::DEFAULT_TRAINING_IMAGE;

        if (mb_strlen($practiceName) < 2 || mb_strlen($practiceName) > 100) {
            $details[] = 'practiceName: Practice name must be 2–100 characters';
        }
        if (mb_strlen($tagline) < 4 || mb_strlen($tagline) > 180) {
            $details[] = 'tagline: Tagline must be 4–180 characters';
        }
        if (mb_strlen($heroHeading) < 6 || mb_strlen($heroHeading) > 200) {
            $details[] = 'heroHeading: Hero heading must be 6–200 characters';
        }
        if (mb_strlen($heroSummary) < 12 || mb_strlen($heroSummary) > 600) {
            $details[] = 'heroSummary: Hero summary must be 12–600 characters';
        }
        if (!filter_var($contactEmail, FILTER_VALIDATE_EMAIL) || mb_strlen($contactEmail) > 140) {
            $details[] = 'contactEmail: Valid contact email is required';
        }
        if (mb_strlen($whatsappNumber) > 40) {
            $details[] = 'whatsappNumber: WhatsApp number cannot exceed 40 characters';
        }
        if (mb_strlen($officeLocation) < 2 || mb_strlen($officeLocation) > 120) {
            $details[] = 'officeLocation: Office location is required';
        }
        if (mb_strlen($officeHours) < 2 || mb_strlen($officeHours) > 120) {
            $details[] = 'officeHours: Office hours are required';
        }
        if (mb_strlen($issuingAuthority) < 2 || mb_strlen($issuingAuthority) > 140) {
            $details[] = 'issuingAuthority: Issuing authority is required';
        }
        if ($logoImageUrl !== '' && !self::isSafeImageUrl($logoImageUrl)) {
            $details[] = 'logoImageUrl: Logo must be a valid http(s) or relative path URL';
        }
        if ($logoWidth === false || $logoWidth < 40 || $logoWidth > 400) {
            $details[] = 'logoWidth: Logo width must be between 40 and 400 px';
        }
        if ($logoHeight === false || $logoHeight < 20 || $logoHeight > 120) {
            $details[] = 'logoHeight: Logo height must be between 20 and 120 px';
        }
        if (!self::isSafeImageUrl($servicesImageUrl)) {
            $details[] = 'servicesImageUrl: Services image must be a valid http(s) or relative path URL';
        }
        if (!self::isSafeImageUrl($trainingImageUrl)) {
            $details[] = 'trainingImageUrl: Training image must be a valid http(s) or relative path URL';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'practiceName' => $practiceName,
                'tagline' => $tagline,
                'heroHeading' => $heroHeading,
                'heroSummary' => $heroSummary,
                'contactEmail' => $contactEmail,
                'whatsappNumber' => $whatsappNumber,
                'officeLocation' => $officeLocation,
                'officeHours' => $officeHours,
                'issuingAuthority' => $issuingAuthority,
                'logoImageUrl' => $logoImageUrl,
                'logoWidth' => (int) $logoWidth,
                'logoHeight' => (int) $logoHeight,
                'servicesImageUrl' => $servicesImageUrl,
                'trainingImageUrl' => $trainingImageUrl,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{aboutHeading: string, aboutContent: string, aboutImageUrl: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateAboutPageInput(array $input): array
    {
        $heading = self::cleanStr($input['aboutHeading'] ?? '');
        $content = self::cleanStr($input['aboutContent'] ?? '');
        $imageUrl = self::cleanStr($input['aboutImageUrl'] ?? '');
        $details = [];

        if (mb_strlen($heading) < 2 || mb_strlen($heading) > 180) {
            $details[] = 'aboutHeading: About page heading must be 2–180 characters';
        }
        if (mb_strlen($content) < 20 || mb_strlen($content) > 10000) {
            $details[] = 'aboutContent: About page content must be 20–10000 characters';
        }
        if ($imageUrl !== '' && (mb_strlen($imageUrl) > 500 || !self::isSafeImageUrl($imageUrl))) {
            $details[] = 'aboutImageUrl: About image must be a valid http(s) or relative path URL';
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'aboutHeading' => $heading,
                'aboutContent' => $content,
                'aboutImageUrl' => $imageUrl,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{name: string, role: string, bio: string, imageUrl: string, sortOrder: int, isPublished: bool}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateAboutTeamMemberInput(array $input): array
    {
        $name = self::cleanStr($input['name'] ?? '');
        $role = self::cleanStr($input['role'] ?? '');
        $bio = self::cleanStr($input['bio'] ?? '');
        $imageUrl = self::cleanStr($input['imageUrl'] ?? '');
        $sortOrder = filter_var($input['sortOrder'] ?? 0, FILTER_VALIDATE_INT);
        $isPublished = $input['isPublished'] ?? true;
        $details = [];

        if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
            $details[] = 'name: Name must be 2–100 characters';
        }
        if (mb_strlen($role) < 2 || mb_strlen($role) > 100) {
            $details[] = 'role: Role must be 2–100 characters';
        }
        if (mb_strlen($bio) > 1200) {
            $details[] = 'bio: Biography cannot exceed 1200 characters';
        }
        if ($imageUrl !== '' && (mb_strlen($imageUrl) > 500 || !self::isSafeImageUrl($imageUrl))) {
            $details[] = 'imageUrl: Member image must be a valid http(s) or relative path URL';
        }
        if ($sortOrder === false || $sortOrder < 0 || $sortOrder > 999) {
            $details[] = 'sortOrder: Sort order must be between 0 and 999';
        }
        if (!is_bool($isPublished)) {
            $details[] = 'isPublished: Published state must be a boolean';
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'name' => $name,
                'role' => $role,
                'bio' => $bio,
                'imageUrl' => $imageUrl,
                'sortOrder' => (int) $sortOrder,
                'isPublished' => $isPublished,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{title: string, category: string, description: string, imageUrl: string, sortOrder: int, isPublished: bool}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateJobCircularInput(array $input): array
    {
        $title = self::cleanStr($input['title'] ?? '');
        $category = self::cleanStr($input['category'] ?? '');
        $description = self::cleanStr($input['description'] ?? '');
        $imageUrl = self::cleanStr($input['imageUrl'] ?? '');
        $sortOrder = filter_var($input['sortOrder'] ?? 0, FILTER_VALIDATE_INT);
        $isPublished = $input['isPublished'] ?? true;
        $details = [];

        if (mb_strlen($title) < 2 || mb_strlen($title) > 180) {
            $details[] = 'title: Title must be 2–180 characters';
        }
        if (!in_array($category, ['Govt', 'Non-Govt'], true)) {
            $details[] = 'category: Category must be Govt or Non-Govt';
        }
        if (mb_strlen($description) > 2000) {
            $details[] = 'description: Description cannot exceed 2000 characters';
        }
        if ($imageUrl === '' || mb_strlen($imageUrl) > 500 || !self::isSafeImageUrl($imageUrl)) {
            $details[] = 'imageUrl: Circular image must be a valid http(s) or relative path URL';
        }
        if ($sortOrder === false || $sortOrder < 0 || $sortOrder > 999) {
            $details[] = 'sortOrder: Sort order must be between 0 and 999';
        }
        if (!is_bool($isPublished)) {
            $details[] = 'isPublished: Published state must be a boolean';
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'title' => $title,
                'category' => $category,
                'description' => $description,
                'imageUrl' => $imageUrl,
                'sortOrder' => (int) $sortOrder,
                'isPublished' => $isPublished,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{email: string, password: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateAdminSetup(array $input): array
    {
        $details = [];
        $email = self::cleanStr($input['email'] ?? '');
        $password = is_string($input['password'] ?? null) ? (string) $input['password'] : '';

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) {
            $details[] = 'email: Enter a valid administrator email';
        }
        if (strlen($password) < 8) {
            $details[] = 'password: Administrator password must be at least 8 characters';
        } elseif (strlen($password) > 128) {
            $details[] = 'password: Password is too long';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'email' => strtolower($email),
                'password' => $password,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{email: ?string, password: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateAdminLogin(array $input): array
    {
        $details = [];
        $emailRaw = isset($input['email']) ? self::cleanStr($input['email']) : '';
        $email = $emailRaw === '' ? null : $emailRaw;
        $password = is_string($input['password'] ?? null) ? (string) $input['password'] : '';

        if ($email !== null && (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160)) {
            $details[] = 'email: Invalid email format';
        }
        if ($password === '' || strlen($password) > 128) {
            $details[] = 'password: Password is required';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'email' => $email !== null ? strtolower($email) : null,
                'password' => $password,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{email: string, role: string, password: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateAdminCreate(array $input): array
    {
        $details = [];
        $email = self::cleanStr($input['email'] ?? '');
        $role = self::cleanStr($input['role'] ?? 'Admin');
        $password = is_string($input['password'] ?? null) ? (string) $input['password'] : '';

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) {
            $details[] = 'email: Valid administrator email is required';
        }
        if (!in_array($role, self::ADMIN_ROLES, true)) {
            $details[] = 'role: Invalid administrator role';
        }
        if (strlen($password) < 8 || strlen($password) > 128) {
            $details[] = 'password: Administrator password must be 8–128 characters';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'email' => strtolower($email),
                'role' => $role,
                'password' => $password,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{email: string, role: string, password: ?string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateAdminUpdate(array $input): array
    {
        $details = [];
        $email = self::cleanStr($input['email'] ?? '');
        $role = self::cleanStr($input['role'] ?? '');
        $passwordRaw = is_string($input['password'] ?? null) ? (string) $input['password'] : '';
        $password = $passwordRaw === '' ? null : $passwordRaw;

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) {
            $details[] = 'email: Valid administrator email is required';
        }
        if (!in_array($role, self::ADMIN_ROLES, true)) {
            $details[] = 'role: Invalid administrator role';
        }
        if ($password !== null && (strlen($password) < 8 || strlen($password) > 128)) {
            $details[] = 'password: New password must be 8–128 characters';
        }

        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }

        return [
            'ok' => true,
            'data' => [
                'email' => strtolower($email),
                'role' => $role,
                'password' => $password,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{username: string, password: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateToolAccessLogin(array $input): array
    {
        $details = [];
        $username = self::cleanStr($input['username'] ?? '');
        $password = is_string($input['password'] ?? null) ? (string) $input['password'] : '';

        if ($username === '' || mb_strlen($username) > 100) {
            $details[] = 'username: ইউজারনেম দিন';
        }
        if ($password === '' || strlen($password) > 128) {
            $details[] = 'password: পাসওয়ার্ড দিন';
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }
        return ['ok' => true, 'data' => ['username' => $username, 'password' => $password]];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{username: string, password: string, isActive: bool, notes: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateToolAccessUserCreate(array $input): array
    {
        $details = [];
        $username = self::cleanStr($input['username'] ?? '');
        $password = is_string($input['password'] ?? null) ? (string) $input['password'] : '';
        $isActive = array_key_exists('isActive', $input) ? (bool) $input['isActive'] : true;
        $notes = self::cleanStr($input['notes'] ?? '');

        if (mb_strlen($username) < 2 || mb_strlen($username) > 100) {
            $details[] = 'username: ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে';
        }
        if (strlen($password) < 4 || strlen($password) > 128) {
            $details[] = 'password: পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে';
        }
        if (mb_strlen($notes) > 255) {
            $details[] = 'notes: নোট সর্বোচ্চ ২৫৫ অক্ষরের হতে পারবে';
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }
        return [
            'ok' => true,
            'data' => [
                'username' => $username,
                'password' => $password,
                'isActive' => $isActive,
                'notes' => $notes,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{username: string, password: string|null, isActive: bool, notes: string}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateToolAccessUserUpdate(array $input): array
    {
        $details = [];
        $username = self::cleanStr($input['username'] ?? '');
        $passwordRaw = is_string($input['password'] ?? null) ? (string) $input['password'] : '';
        $password = $passwordRaw === '' ? null : $passwordRaw;
        $isActive = array_key_exists('isActive', $input) ? (bool) $input['isActive'] : true;
        $notes = self::cleanStr($input['notes'] ?? '');

        if (mb_strlen($username) < 2 || mb_strlen($username) > 100) {
            $details[] = 'username: ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে';
        }
        if ($password !== null && (strlen($password) < 4 || strlen($password) > 128)) {
            $details[] = 'password: নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে';
        }
        if (mb_strlen($notes) > 255) {
            $details[] = 'notes: নোট সর্বোচ্চ ২৫৫ অক্ষরের হতে পারবে';
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }
        return [
            'ok' => true,
            'data' => [
                'username' => $username,
                'password' => $password,
                'isActive' => $isActive,
                'notes' => $notes,
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{ok: true, data: array{title: string, category: string, url: string, description: string, icon: string, accentColor: string, sortOrder: int, isPublished: bool}}|array{ok: false, error: string, details: array<int, string>}
     */
    public static function validateOnlineServiceInput(array $input): array
    {
        $details = [];
        $title = self::cleanStr($input['title'] ?? '');
        $category = self::cleanStr($input['category'] ?? '');
        $url = self::cleanStr($input['url'] ?? '');
        $description = self::cleanStr($input['description'] ?? '');
        $icon = self::cleanStr($input['icon'] ?? 'globe') ?: 'globe';
        $accentColor = self::cleanStr($input['accentColor'] ?? '#0f766e') ?: '#0f766e';
        $sortOrder = filter_var($input['sortOrder'] ?? 0, FILTER_VALIDATE_INT);
        $isPublished = array_key_exists('isPublished', $input) ? (bool) $input['isPublished'] : true;

        if (mb_strlen($title) < 2 || mb_strlen($title) > 160) {
            $details[] = 'title: শিরোনাম কমপক্ষে ২ অক্ষরের হতে হবে';
        }
        if (mb_strlen($category) < 2 || mb_strlen($category) > 80) {
            $details[] = 'category: ক্যাটাগরি দিন';
        }
        if ($url === '' || mb_strlen($url) > 500 || !preg_match('#^https?://#i', $url)) {
            $details[] = 'url: লিংকটি অবশ্যই http:// অথবা https:// দিয়ে শুরু হতে হবে';
        }
        if (mb_strlen($description) > 400) {
            $details[] = 'description: বিবরণ সর্বোচ্চ ৪০০ অক্ষরের হতে পারবে';
        }
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $accentColor)) {
            $accentColor = '#0f766e';
        }
        if ($sortOrder === false || $sortOrder < 0 || $sortOrder > 9999) {
            $sortOrder = 0;
        }
        if ($details !== []) {
            return ['ok' => false, 'error' => $details[0], 'details' => $details];
        }
        return [
            'ok' => true,
            'data' => [
                'title' => $title,
                'category' => $category,
                'url' => $url,
                'description' => $description,
                'icon' => mb_substr($icon, 0, 40),
                'accentColor' => $accentColor,
                'sortOrder' => (int) $sortOrder,
                'isPublished' => $isPublished,
            ],
        ];
    }

    private static function cleanStr(mixed $val): string
    {
        return is_string($val) ? trim($val) : '';
    }

    /**
     * @return array<int, string>
     */
    private static function cleanStringArray(mixed $raw, int $minLen, int $maxLen): array
    {
        if (!is_array($raw)) {
            return [];
        }
        $out = [];
        foreach ($raw as $item) {
            if (!is_string($item)) {
                return [];
            }
            $trimmed = trim($item);
            $len = mb_strlen($trimmed);
            if ($len < $minLen || $len > $maxLen) {
                return [];
            }
            $out[] = $trimmed;
        }
        return $out;
    }
}
