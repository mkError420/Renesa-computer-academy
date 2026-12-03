<?php
declare(strict_types=1);

namespace AldenAdvisory;

use PDO;

/**
 * Parameterized MySQL repository for public certificate verification and
 * authenticated registry management.
 */
final class CertificateRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * Looks up a certificate by normalized unique identifier using the indexed
     * uq_certificates_code key and omits private PII (recipient_email, notes).
     *
     * @return array<string, mixed>
     */
    public function verifyByCode(string $rawCode): array
    {
        $code = strtoupper(trim($rawCode));
        $checkedAt = gmdate('c');

        $stmt = $this->pdo->prepare(
            'SELECT certificate_code, recipient_name, program_title, issue_date, expiry_date,
                    status, instructor_name, issuing_authority
               FROM certificates
              WHERE certificate_code = :code
              LIMIT 1'
        );
        $stmt->execute([':code' => $code]);
        $row = $stmt->fetch();

        if (!$row) {
            $this->logCheck($code, 'not_found');
            return [
                'found' => false,
                'isValid' => false,
                'checkedCode' => $code,
                'checkedAt' => $checkedAt,
                'statusLabel' => 'Record Not Found',
                'message' => sprintf('No certificate matching identifier "%s" exists in the official registry.', $code),
                'certificate' => null,
            ];
        }

        $effectiveStatus = self::resolveEffectiveStatus((string) $row['status'], $row['expiry_date'] !== null ? (string) $row['expiry_date'] : null);
        $this->logCheck($code, $effectiveStatus);

        $statusLabel = 'Valid Certificate';
        $message = 'This credential is authentic and active in the official registry.';

        if ($effectiveStatus === 'revoked') {
            $statusLabel = 'Revoked Certificate';
            $message = 'This credential has been revoked by the issuing authority and is no longer valid.';
        } elseif ($effectiveStatus === 'expired') {
            $statusLabel = 'Expired Certificate';
            $message = 'This credential was legitimately issued but has passed its validity date.';
        }

        return [
            'found' => true,
            'isValid' => $effectiveStatus === 'valid',
            'checkedCode' => $code,
            'checkedAt' => $checkedAt,
            'statusLabel' => $statusLabel,
            'message' => $message,
            'certificate' => [
                'certificateCode' => (string) $row['certificate_code'],
                'recipientName' => (string) $row['recipient_name'],
                'programTitle' => (string) $row['program_title'],
                'issueDate' => (string) $row['issue_date'],
                'expiryDate' => $row['expiry_date'] !== null ? (string) $row['expiry_date'] : null,
                'status' => (string) $row['status'],
                'effectiveStatus' => $effectiveStatus,
                'instructorName' => (string) $row['instructor_name'],
                'issuingAuthority' => (string) $row['issuing_authority'],
            ],
        ];
    }

    public static function resolveEffectiveStatus(string $status, ?string $expiryDate): string
    {
        if ($status === 'revoked' || $status === 'expired') {
            return $status;
        }
        if ($expiryDate !== null && $expiryDate !== '' && $expiryDate < gmdate('Y-m-d')) {
            return 'expired';
        }
        return 'valid';
    }

    private function logCheck(string $code, string $outcome): void
    {
        $stmt = $this->pdo->prepare(
            'INSERT INTO verification_logs (certificate_code, outcome) VALUES (:code, :outcome)'
        );
        $stmt->execute([':code' => $code, ':outcome' => $outcome]);
    }
}
