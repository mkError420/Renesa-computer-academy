/**
 * OpenAPI 3.0.3 (Swagger) specification generator and self-contained HTML viewer.
 */

export function buildOpenApiSpec(serverUrl: string = '/') {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Renesh Computer — Services, Training & Certificate Registry API',
      version: '1.0.0',
      description:
        'RESTful API serving advisory services, training curriculum topics, public certificate verification, and Bearer-authenticated administration and backup workflows. All database queries use indexed, parameterized prepared statements.',
    },
    servers: [
      {
        url: serverUrl,
        description: 'Active application server',
      },
    ],
    tags: [
      { name: 'Public', description: 'Unauthenticated endpoints for visitors and certificate verification' },
      { name: 'Auth', description: 'Administrator setup, sign-in, and session verification' },
      { name: 'Admin Services', description: 'Manage published and draft advisory services' },
      { name: 'Admin Training', description: 'Manage training curriculum topics and syllabi' },
      { name: 'Admin Certificates', description: 'Issue, update, revoke, and audit credentials' },
      { name: 'Admin Operations', description: 'Site settings, About page management, dashboard metrics, and backups' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'HMAC-SHA256 Token',
          description: 'Obtain via POST /api/admin/auth/login or POST /api/admin/auth/setup.',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            details: { type: 'array', items: { type: 'string' } },
          },
          required: ['error'],
        },
        ServiceInput: {
          type: 'object',
          required: ['title', 'category', 'engagementModel', 'typicalDuration', 'summary', 'deliverables'],
          properties: {
            title: { type: 'string', example: 'Database Architecture & Query Optimization' },
            category: { type: 'string', example: 'Data Systems' },
            engagementModel: { type: 'string', example: 'Fixed-Scope Audit' },
            typicalDuration: { type: 'string', example: '3 – 5 Weeks' },
            summary: { type: 'string' },
            deliverables: { type: 'array', items: { type: 'string' } },
            sortOrder: { type: 'integer', default: 0 },
            isPublished: { type: 'boolean', default: true },
          },
        },
        TrainingTopicInput: {
          type: 'object',
          required: ['courseCode', 'title', 'category', 'level', 'duration', 'format', 'audience', 'summary', 'syllabus'],
          properties: {
            courseCode: { type: 'string', example: 'TRN-101' },
            title: { type: 'string', example: 'Secure Web Engineering & Defensive PHP / SQL' },
            category: { type: 'string', example: 'Security' },
            level: { type: 'string', enum: ['Foundational', 'Intermediate', 'Advanced', 'Executive'] },
            duration: { type: 'string', example: '3 Days (21 Hours)' },
            format: { type: 'string', example: 'Live Seminar & Labs' },
            audience: { type: 'string', example: 'Backend & Full-Stack Engineers' },
            summary: { type: 'string' },
            syllabus: { type: 'array', items: { type: 'string' } },
            isPublished: { type: 'boolean', default: true },
          },
        },
        CertificateInput: {
          type: 'object',
          required: ['certificateCode', 'recipientName', 'recipientEmail', 'programTitle', 'issueDate', 'instructorName', 'issuingAuthority'],
          properties: {
            certificateCode: { type: 'string', example: 'CERT-2026-001' },
            recipientName: { type: 'string', example: 'Eleanor Vance' },
            recipientEmail: { type: 'string', format: 'email' },
            topicId: { type: 'integer', nullable: true },
            programTitle: { type: 'string' },
            issueDate: { type: 'string', format: 'date', example: '2026-03-14' },
            expiryDate: { type: 'string', format: 'date', nullable: true },
            status: { type: 'string', enum: ['valid', 'revoked', 'expired'], default: 'valid' },
            instructorName: { type: 'string' },
            issuingAuthority: { type: 'string' },
            notes: { type: 'string' },
          },
        },
        CertificateVerificationResponse: {
          type: 'object',
          properties: {
            found: { type: 'boolean' },
            isValid: { type: 'boolean' },
            checkedCode: { type: 'string' },
            checkedAt: { type: 'string', format: 'date-time' },
            statusLabel: {
              type: 'string',
              enum: ['Valid Certificate', 'Expired Certificate', 'Revoked Certificate', 'Record Not Found'],
            },
            message: { type: 'string' },
            certificate: {
              type: 'object',
              nullable: true,
              properties: {
                certificateCode: { type: 'string' },
                recipientName: { type: 'string' },
                programTitle: { type: 'string' },
                issueDate: { type: 'string' },
                expiryDate: { type: 'string', nullable: true },
                status: { type: 'string' },
                effectiveStatus: { type: 'string' },
                instructorName: { type: 'string' },
                issuingAuthority: { type: 'string' },
              },
            },
          },
        },
      },
    },
    paths: {
      '/api/health': {
        get: {
          tags: ['Public'],
          summary: 'Health check',
          responses: {
            '200': { description: 'Application is healthy' },
          },
        },
      },
      '/api/public/overview': {
        get: {
          tags: ['Public'],
          summary: 'Fetch site settings, aggregate public counts, and sample verification IDs',
          responses: { '200': { description: 'Overview payload' } },
        },
      },
      '/api/public/about': {
        get: {
          tags: ['Public'],
          summary: 'Fetch About page content and published team members',
          responses: { '200': { description: 'About page and published team members' } },
        },
      },
      '/api/services': {
        get: {
          tags: ['Public'],
          summary: 'List all published advisory services',
          responses: { '200': { description: 'Array of published services' } },
        },
      },
      '/api/topics': {
        get: {
          tags: ['Public'],
          summary: 'List all published training topics',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' }, required: false },
            { name: 'level', in: 'query', schema: { type: 'string' }, required: false },
            { name: 'q', in: 'query', schema: { type: 'string' }, required: false },
          ],
          responses: { '200': { description: 'Array of published training topics' } },
        },
      },
      '/api/certificates/verify/{code}': {
        get: {
          tags: ['Public'],
          summary: 'Verify whether a certificate ID is valid, expired, revoked, or not found',
          parameters: [
            {
              name: 'code',
              in: 'path',
              required: true,
              schema: { type: 'string', example: 'CERT-2026-001' },
              description: 'Alphanumeric certificate identifier (4–40 characters)',
            },
          ],
          responses: {
            '200': {
              description: 'Verification outcome (omits private PII)',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CertificateVerificationResponse' },
                },
              },
            },
            '400': { description: 'Invalid certificate ID format' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/api/admin/auth/status': {
        get: {
          tags: ['Auth'],
          summary: 'Check administrator authentication mode and active Bearer session',
          responses: { '200': { description: 'Auth status object' } },
        },
      },
      '/api/admin/auth/setup': {
        post: {
          tags: ['Auth'],
          summary: 'One-time first-run administrator registration (locks once claimed)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    password: { type: 'string', minLength: 8 },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Admin account claimed and Bearer token issued' },
            '409': { description: 'Administrator account already configured' },
          },
        },
      },
      '/api/admin/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate administrator credentials and issue a Bearer token',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['password'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    password: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Authenticated session token' },
            '401': { description: 'Invalid credentials' },
            '429': { description: 'Too many login attempts' },
          },
        },
      },
      '/api/admin/auth/logout': {
        post: {
          tags: ['Auth'],
          security: [{ BearerAuth: [] }],
          summary: 'Revoke active Bearer session token',
          responses: { '200': { description: 'Signed out' } },
        },
      },
      '/api/admin/dashboard': {
        get: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Retrieve admin counts, recent verification logs, and latest backup metadata',
          responses: { '200': { description: 'Dashboard summary' }, '401': { description: 'Unauthorized' } },
        },
      },
      '/api/admin/services': {
        get: {
          tags: ['Admin Services'],
          security: [{ BearerAuth: [] }],
          summary: 'List all services (published and drafts)',
          responses: { '200': { description: 'Array of services' } },
        },
        post: {
          tags: ['Admin Services'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a new service',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ServiceInput' } } },
          },
          responses: { '201': { description: 'Created service' }, '400': { description: 'Validation error' } },
        },
      },
      '/api/admin/services/{id}': {
        put: {
          tags: ['Admin Services'],
          security: [{ BearerAuth: [] }],
          summary: 'Update an existing service',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ServiceInput' } } },
          },
          responses: { '200': { description: 'Updated service' }, '404': { description: 'Not found' } },
        },
        delete: {
          tags: ['Admin Services'],
          security: [{ BearerAuth: [] }],
          summary: 'Delete a service',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Deleted' }, '404': { description: 'Not found' } },
        },
      },
      '/api/admin/topics': {
        get: {
          tags: ['Admin Training'],
          security: [{ BearerAuth: [] }],
          summary: 'List all training topics (published and drafts)',
          responses: { '200': { description: 'Array of training topics' } },
        },
        post: {
          tags: ['Admin Training'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a new training topic',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TrainingTopicInput' } } },
          },
          responses: { '201': { description: 'Created training topic' }, '409': { description: 'Duplicate course code' } },
        },
      },
      '/api/admin/topics/{id}': {
        put: {
          tags: ['Admin Training'],
          security: [{ BearerAuth: [] }],
          summary: 'Update a training topic',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TrainingTopicInput' } } },
          },
          responses: { '200': { description: 'Updated training topic' } },
        },
        delete: {
          tags: ['Admin Training'],
          security: [{ BearerAuth: [] }],
          summary: 'Delete a training topic',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Deleted' } },
        },
      },
      '/api/admin/certificates': {
        get: {
          tags: ['Admin Certificates'],
          security: [{ BearerAuth: [] }],
          summary: 'List all certificates including recipient emails and notes',
          responses: { '200': { description: 'Array of certificates' } },
        },
        post: {
          tags: ['Admin Certificates'],
          security: [{ BearerAuth: [] }],
          summary: 'Issue a new verifiable certificate',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CertificateInput' } } },
          },
          responses: { '201': { description: 'Created certificate' }, '409': { description: 'Duplicate certificate ID' } },
        },
      },
      '/api/admin/certificates/{id}': {
        put: {
          tags: ['Admin Certificates'],
          security: [{ BearerAuth: [] }],
          summary: 'Update certificate record or status (valid / revoked / expired)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CertificateInput' } } },
          },
          responses: { '200': { description: 'Updated certificate' } },
        },
        delete: {
          tags: ['Admin Certificates'],
          security: [{ BearerAuth: [] }],
          summary: 'Delete a certificate record',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Deleted' } },
        },
      },
      '/api/admin/settings': {
        get: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Fetch editable site settings',
          responses: { '200': { description: 'Site settings object' } },
        },
        put: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Update site branding, logo, contact details, and issuing authority',
          responses: { '200': { description: 'Updated settings' } },
        },
      },
      '/api/admin/about': {
        put: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Update About page heading, content, and cover image',
          responses: { '200': { description: 'Updated About page' } },
        },
      },
      '/api/admin/about/team': {
        get: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'List all About page team members, including drafts',
          responses: { '200': { description: 'Array of team members' } },
        },
        post: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Create an About page team member',
          responses: { '201': { description: 'Created team member' } },
        },
      },
      '/api/admin/about/team/{id}': {
        put: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Update a team member',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Updated team member' } },
        },
        delete: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Delete a team member',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Deleted team member' } },
        },
      },
      '/api/admin/backups': {
        get: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'List available timestamped backup snapshots',
          responses: { '200': { description: 'Array of backup metadata' } },
        },
        post: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a new point-in-time JSON backup snapshot of all SQL tables',
          responses: { '201': { description: 'Created backup metadata' } },
        },
      },
      '/api/admin/backups/{filename}': {
        get: {
          tags: ['Admin Operations'],
          security: [{ BearerAuth: [] }],
          summary: 'Download a specific verified backup snapshot file',
          parameters: [{ name: 'filename', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'JSON backup attachment' }, '404': { description: 'Not found' } },
        },
      },
    },
  };
}

/**
 * Self-contained HTML documentation page served at /api/docs so API consumers
 * can browse Swagger / OpenAPI specifications even outside the SPA.
 */
export function renderSwaggerHtml(): string {
  const spec = buildOpenApiSpec('/');
  const rows = Object.entries(spec.paths)
    .flatMap(([routePath, methods]) =>
      Object.entries(methods as Record<string, { summary?: string; tags?: string[]; security?: unknown[] }>).map(
        ([method, op]) => `
        <tr>
          <td class="method">${method.toUpperCase()}</td>
          <td class="path"><code>${routePath}</code></td>
          <td>${(op.tags || []).join(', ')}</td>
          <td>${op.security ? 'Bearer Token' : 'Public'}</td>
          <td>${op.summary || ''}</td>
        </tr>`
      )
    )
    .join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>OpenAPI / Swagger Reference — Renesh Computer</title>
    <style>
      body { font-family: Georgia, serif; background: #F8F7F4; color: #1A1A19; max-width: 1080px; margin: 0 auto; padding: 40px 24px; line-height: 1.6; }
      h1 { font-size: 2rem; margin: 0 0 8px; }
      p { font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #57534E; }
      a { color: #1B365D; }
      table { width: 100%; border-collapse: collapse; margin-top: 24px; background: #FFFFFF; border: 1px solid #DDD9D0; font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 14px; }
      th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid #DDD9D0; vertical-align: top; }
      th { background: #F1EFEA; font-weight: 600; }
      .method { font-family: ui-monospace, monospace; font-weight: 600; color: #1B365D; }
      .path code { font-family: ui-monospace, monospace; font-size: 13px; }
    </style>
  </head>
  <body>
    <h1>${spec.info.title}</h1>
    <p>OpenAPI ${spec.openapi} · Version ${spec.info.version} · <a href="/api/openapi.json">Download OpenAPI JSON</a> · <a href="/">Return to Website</a></p>
    <p>${spec.info.description}</p>
    <table>
      <thead>
        <tr>
          <th>Method</th>
          <th>Endpoint</th>
          <th>Group</th>
          <th>Access</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </body>
</html>`;
}
