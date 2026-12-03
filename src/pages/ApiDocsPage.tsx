/**
 * Interactive Swagger / OpenAPI 3.0.3 API Reference page rendered in the site's
 * classic zero-icon aesthetic, complete with live public endpoint testing.
 */
import { useEffect, useState } from 'react';
import { fetchOpenApiSpec } from '../client/api.ts';

interface OpenApiOperation {
  tags?: string[];
  summary?: string;
  security?: unknown[];
  parameters?: Array<{
    name: string;
    in: string;
    required?: boolean;
    description?: string;
    schema?: { type?: string; example?: string };
  }>;
  responses?: Record<string, { description?: string }>;
}

interface EndpointRow {
  method: string;
  path: string;
  tag: string;
  summary: string;
  requiresAuth: boolean;
  parameters: NonNullable<OpenApiOperation['parameters']>;
  responses: Array<{ code: string; description: string }>;
}

export function ApiDocsPage() {
  const [spec, setSpec] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [testCode, setTestCode] = useState('CERT-2026-001');
  const [testPath, setTestPath] = useState('/api/certificates/verify/CERT-2026-001');
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchOpenApiSpec()
      .then((data) => {
        if (active) setSpec(data);
      })
      .catch(() => {
        if (active) setError('Unable to load OpenAPI specification.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const endpoints: EndpointRow[] = [];
  if (spec && typeof spec.paths === 'object' && spec.paths) {
    for (const [routePath, methodsObj] of Object.entries(
      spec.paths as Record<string, Record<string, OpenApiOperation>>
    )) {
      for (const [method, op] of Object.entries(methodsObj)) {
        endpoints.push({
          method: method.toUpperCase(),
          path: routePath,
          tag: op.tags?.[0] || 'General',
          summary: op.summary || '',
          requiresAuth: Boolean(op.security && op.security.length > 0),
          parameters: op.parameters || [],
          responses: Object.entries(op.responses || {}).map(([code, val]) => ({
            code,
            description: val.description || '',
          })),
        });
      }
    }
  }

  const tags = ['All', ...Array.from(new Set(endpoints.map((e) => e.tag)))];
  const visibleEndpoints =
    selectedTag === 'All' ? endpoints : endpoints.filter((e) => e.tag === selectedTag);

  async function runTryRequest(urlToFetch: string) {
    setTesting(true);
    setTestPath(urlToFetch);
    try {
      const response = await fetch(urlToFetch, { headers: { Accept: 'application/json' } });
      setTestStatus(response.status);
      const data = await response.json();
      setTestOutput(JSON.stringify(data, null, 2));
    } catch {
      setTestStatus(500);
      setTestOutput(JSON.stringify({ error: 'Network error executing request' }, null, 2));
    } finally {
      setTesting(false);
    }
  }

  const info = (spec?.info as { title?: string; version?: string; description?: string } | undefined) || {};

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
      <div className="pb-8 border-b border-[#DDD9D0] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#57534E]">
            Swagger / OpenAPI {String(spec?.openapi || '3.0.3')} · Version {info.version || '1.0.0'}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-[#1A1A19]">
            API Documentation
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
            {info.description ||
              'Complete REST interface contract for public registry lookups and authenticated administration.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <a
            href="/api/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="min-h-[42px] inline-flex items-center px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap"
          >
            Download OpenAPI JSON
          </a>
          <a
            href="/api/docs"
            target="_blank"
            rel="noreferrer"
            className="min-h-[42px] inline-flex items-center px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] whitespace-nowrap"
          >
            Standalone HTML Spec
          </a>
        </div>
      </div>

      {/* Live Public Endpoint Tester */}
      <section className="mt-10 bg-white border border-[#DDD9D0] p-6">
        <h2 className="font-serif text-xl font-medium text-[#1A1A19]">
          Interactive Public Endpoint Tester
        </h2>
        <p className="mt-1 text-xs text-[#57534E]">
          Execute live GET calls directly against the server and inspect JSON responses.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runTryRequest('/api/health')}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-mono border border-[#DDD9D0] bg-[#F8F7F4] hover:border-[#1B365D] cursor-pointer"
          >
            GET /api/health
          </button>
          <button
            type="button"
            onClick={() => void runTryRequest('/api/services')}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-mono border border-[#DDD9D0] bg-[#F8F7F4] hover:border-[#1B365D] cursor-pointer"
          >
            GET /api/services
          </button>
          <button
            type="button"
            onClick={() => void runTryRequest('/api/topics')}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-mono border border-[#DDD9D0] bg-[#F8F7F4] hover:border-[#1B365D] cursor-pointer"
          >
            GET /api/topics
          </button>
          <div className="flex items-center gap-2">
            <label htmlFor="api-test-code" className="sr-only">
              Certificate ID to test
            </label>
            <input
              id="api-test-code"
              type="text"
              value={testCode}
              onChange={(e) => setTestCode(e.target.value)}
              className="min-h-[38px] w-40 px-3 py-1 font-mono text-xs uppercase bg-white border border-[#C5BFB3] focus:border-[#1B365D] focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                void runTryRequest(`/api/certificates/verify/${encodeURIComponent(testCode.trim())}`)
              }
              className="min-h-[38px] px-4 py-1.5 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
            >
              Test Verify
            </button>
          </div>
        </div>

        {(testing || testOutput !== null) && (
          <div className="mt-5 border border-[#DDD9D0] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#57534E] pb-2 mb-2 border-b border-[#DDD9D0]">
              <span>GET {testPath}</span>
              <span className="tabular-nums">
                {testing ? 'Loading...' : `HTTP ${testStatus ?? ''}`}
              </span>
            </div>
            <pre className="text-xs font-mono text-[#1A1A19] overflow-x-auto max-h-72 leading-relaxed">
              {testing ? 'Executing request...' : testOutput}
            </pre>
          </div>
        )}
      </section>

      {/* Endpoint Directory */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center gap-1.5 mb-6">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium border whitespace-nowrap cursor-pointer ${
                selectedTag === tag
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'bg-white text-[#1A1A19] border-[#DDD9D0] hover:border-[#1A1A19]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="border border-[#881337]/30 bg-[#FDF2F4] p-4 text-sm text-[#881337]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-[#DDD9D0] p-8 text-sm text-[#57534E]">
            Loading OpenAPI contract...
          </div>
        ) : (
          <div className="bg-white border border-[#DDD9D0] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDD9D0] bg-[#F1EFEA] text-xs font-semibold text-[#57534E]">
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Path</th>
                  <th className="py-3 px-4">Group</th>
                  <th className="py-3 px-4">Authentication</th>
                  <th className="py-3 px-4">Summary &amp; Responses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBE7DF] text-sm">
                {visibleEndpoints.map((ep) => (
                  <tr key={`${ep.method}-${ep.path}`} className="hover:bg-[#FAF9F6]">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#1B365D] whitespace-nowrap">
                      {ep.method}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#1A1A19] whitespace-nowrap">
                      {ep.path}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap">
                      {ep.tag}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      {ep.requiresAuth ? (
                        <span className="text-[#92400E] font-medium">Bearer Token</span>
                      ) : (
                        <span className="text-[#14532D] font-medium">Public</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#1A1A19] leading-relaxed">
                      <p>{ep.summary}</p>
                      {ep.responses.length > 0 && (
                        <p className="mt-1 font-mono text-[11px] text-[#57534E]">
                          {ep.responses.map((r) => `${r.code} ${r.description}`).join(' · ')}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
