'use client';

import { useState, useEffect } from 'react';

export default function SeoCrawlerClient({
  initialAuthenticated = false,
  initialAudit = null,
  initialStates = [],
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [audit, setAudit] = useState(initialAudit);
  const [states, setStates] = useState(initialStates);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // City eligibility explorer state
  const [citySearch, setCitySearch] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState('all');
  const [cityPage, setCityPage] = useState(1);
  const [cityData, setCityData] = useState({ totalMatching: 0, totalPages: 1, items: [] });

  // Active diagnostic panel
  const [activeTab, setActiveTab] = useState('overview');

  async function fetchCities(pageOverride = cityPage) {
    try {
      const params = new URLSearchParams({
        mode: 'cities',
        search: citySearch,
        state: selectedState,
        eligibility: eligibilityFilter,
        page: String(pageOverride),
        pageSize: '20',
      });
      const res = await fetch(`/api/internal/seo-crawler?${params.toString()}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setCityData({
          totalMatching: data.totalMatching || 0,
          totalPages: data.totalPages || 1,
          items: data.items || [],
        });
      }
    } catch {
      // ignore transient UI network error
    }
  }

  useEffect(() => {
    if (authenticated) {
      fetchCities(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, selectedState, eligibilityFilter]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setBusyAction('login');
    try {
      const res = await fetch('/api/internal/seo-crawler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', secret: password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setAuthenticated(true);
        setAudit(data.audit || null);
        setStates(data.states || []);
        setPassword('');
        setStatusMessage('Authenticated successfully.');
      }
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleLogout() {
    setBusyAction('logout');
    await fetch('/api/internal/seo-crawler', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setAuthenticated(false);
    setAudit(null);
    setCityData({ totalMatching: 0, totalPages: 1, items: [] });
    setBusyAction('');
  }

  async function runAction(action) {
    setBusyAction(action);
    setStatusMessage('');
    try {
      const res = await fetch('/api/internal/seo-crawler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage(data.error || `Failed: ${action}`);
        return;
      }

      if (data.audit) {
        setAudit(data.audit);
      } else if (data.sitemap && audit) {
        setAudit({ ...audit, sitemap: data.sitemap });
      } else if (data.robots && audit) {
        setAudit({ ...audit, robots: data.robots });
      }

      if (action === 'export_report' && data.audit) {
        const blob = new Blob([JSON.stringify(data.audit, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `magnevents-seo-audit-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setStatusMessage('SEO audit JSON report exported.');
      } else if (action === 'generate_sitemap' && data.generation) {
        setStatusMessage(
          `Sitemaps regenerated (${data.generation.preservedUrls} preserved + ${data.generation.totalNewUrls} additive = ${data.generation.combinedTotalUrls} total URLs).`
        );
      } else {
        setStatusMessage(`Completed action: ${action.replace(/_/g, ' ')}`);
      }
    } catch {
      setStatusMessage('Server request failed.');
    } finally {
      setBusyAction('');
    }
  }

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-[#0a0a0d] text-white flex items-center justify-center px-4 py-16">
        <section className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-7 shadow-2xl">
          <div className="mb-5">
            <span className="inline-block rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-300">
              Restricted Internal Operations
            </span>
            <h1 className="mt-3 text-2xl font-bold text-white">SEO Crawler & Sitemap Admin</h1>
            <p className="mt-1 text-sm text-gray-400">
              Authenticate with administrator credentials to inspect 1,063 cities, AI crawler directives, and XML sitemaps.
            </p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="seo-admin-secret" className="block text-xs font-medium text-gray-300 mb-1.5">
                Administrator Secret Key
              </label>
              <input
                id="seo-admin-secret"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter SEO admin key"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
            {authError && (
              <p className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={busyAction === 'login'}
              className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50"
            >
              {busyAction === 'login' ? 'Verifying...' : 'Sign In to SEO Console'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  const ov = audit?.overview || {};
  const sitemapShards = audit?.sitemap?.filesChecked || [];
  const crawlerChecks = audit?.robots?.crawlerChecks || [];
  const diagnostics = audit?.diagnostics || {};

  const cards = [
    { label: 'Registered Cities', value: ov.totalRegisteredCities ?? 0 },
    { label: 'Eligible City Pages', value: ov.totalEligibleCityPages ?? 0 },
    { label: 'Indexed-Eligible URLs', value: ov.totalIndexedEligibleUrls ?? 0 },
    { label: 'Total Sitemap URLs', value: ov.totalGeneratedSitemapUrls ?? 0 },
    { label: 'Artist Pages', value: ov.totalArtistPages ?? 0 },
    { label: 'Category Pages', value: ov.totalCategoryPages ?? 0 },
    { label: 'Service Pages', value: ov.totalServicePages ?? 0 },
    { label: 'Location × Category', value: ov.totalLocationCategoryPages ?? 0 },
    { label: 'Robots.txt Status', value: ov.robotsValidationStatus || 'UNKNOWN' },
    { label: 'Sitemap Status', value: ov.sitemapValidationStatus || 'UNKNOWN' },
    { label: 'Missing Metadata', value: ov.missingMetadataCount ?? 0 },
    { label: 'Duplicate Canonicals', value: ov.duplicateCanonicalCount ?? 0 },
    { label: 'Noindex Thin Cities', value: ov.noindexPageCount ?? 0 },
    { label: 'Broken Internal Links', value: ov.brokenInternalLinkCount ?? 0 },
    { label: 'Invalid Sitemap URLs', value: ov.invalidSitemapUrlCount ?? 0 },
    { label: 'Duplicate City Slugs', value: ov.duplicateCitySlugsFound ?? 0 },
  ];

  return (
    <main className="min-h-screen bg-[#09090c] text-white px-4 sm:px-6 lg:px-8 py-10 max-w-7xl mx-auto">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6 mb-8">
        <div>
          <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-0.5 text-xs font-medium text-emerald-300">
            Authenticated Internal SEO Console (noindex)
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
            Magnevents Crawler, 1,063 Cities & XML Sitemap Control
          </h1>
          <p className="mt-1 text-xs text-gray-400">
            Last Sitemap Generation: {ov.lastSitemapGeneration || 'Not recorded'} · Last Audit: {ov.lastCrawlerAudit || 'Now'}
          </p>
        </div>
        <button
          onClick={handleLogout}
          disabled={Boolean(busyAction)}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-gray-200 hover:bg-white/10"
        >
          Sign Out
        </button>
      </header>

      {/* Action Controls */}
      <section aria-label="SEO Management Actions" className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-300 mb-3">
          Server-Side SEO & Sitemap Controls
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {[
            ['generate_sitemap', 'Generate Sitemap'],
            ['validate_sitemap', 'Validate Sitemap'],
            ['validate_robots', 'Validate Robots.txt'],
            ['run_crawler_audit', 'Run Crawler Audit'],
            ['check_canonicals', 'Check Canonical URLs'],
            ['detect_duplicates', 'Detect Duplicate Metadata'],
            ['identify_thin_content', 'Identify Thin Content'],
            ['identify_broken_links', 'Identify Broken Links'],
            ['export_report', 'Export JSON Audit Report'],
          ].map(([act, label]) => (
            <button
              key={act}
              onClick={() => runAction(act)}
              disabled={Boolean(busyAction)}
              className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
            >
              {busyAction === act ? 'Running...' : label}
            </button>
          ))}
        </div>
        {statusMessage && (
          <p className="mt-3 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
            {statusMessage}
          </p>
        )}
      </section>

      {/* Overview KPI Grid */}
      <section aria-label="Overview Statistics" className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs text-gray-400">{card.label}</div>
            <div className="mt-1 text-xl font-bold text-white">{String(card.value)}</div>
          </div>
        ))}
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3 mb-6">
        {[
          ['overview', 'XML Sitemaps & Shards'],
          ['crawlers', `Crawler Compatibility (${crawlerChecks.length})`],
          ['cities', 'City Indexing Eligibility (1,063)'],
          ['diagnostics', 'Diagnostics & Thin Content'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === id
                ? 'bg-white text-black'
                : 'bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 overflow-x-auto">
          <h3 className="text-base font-semibold mb-3">
            Sitemap Validation ({ov.preservedSitemapUrls ?? 0} preserved + {ov.additiveSitemapUrls ?? 0} additive URLs)
          </h3>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-gray-400">
                <th className="py-2 pr-4">File</th>
                <th className="py-2 pr-4">Group</th>
                <th className="py-2 pr-4">URLs</th>
                <th className="py-2 pr-4">Size</th>
                <th className="py-2 pr-4">Gzip</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {sitemapShards.map((shard) => (
                <tr key={shard.file} className="border-b border-white/5">
                  <td className="py-2 pr-4 font-mono text-amber-200">{shard.file}</td>
                  <td className="py-2 pr-4">{shard.category || shard.type}</td>
                  <td className="py-2 pr-4">{shard.urlCount}</td>
                  <td className="py-2 pr-4">{((shard.byteLength || 0) / 1024).toFixed(1)} KB</td>
                  <td className="py-2 pr-4">{shard.gzipAvailable ? '.xml.gz' : 'No'}</td>
                  <td className="py-2 pr-4">
                    <span className={shard.valid ? 'text-emerald-300' : 'text-red-400'}>
                      {shard.valid ? 'VALID' : 'ERROR'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {activeTab === 'crawlers' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 overflow-x-auto">
          <h3 className="text-base font-semibold mb-3">Search Engine & AI Crawler Robots Policy Verification</h3>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-gray-400">
                <th className="py-2 pr-4">User-Agent</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Purpose</th>
                <th className="py-2 pr-4">Policy</th>
                <th className="py-2 pr-4">Explicit Rule</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {crawlerChecks.map((c) => (
                <tr key={c.userAgent} className="border-b border-white/5">
                  <td className="py-2 pr-4 font-mono text-amber-200">{c.userAgent}</td>
                  <td className="py-2 pr-4">{c.category}</td>
                  <td className="py-2 pr-4">{c.purpose}</td>
                  <td className="py-2 pr-4">{c.expectedPolicy}</td>
                  <td className="py-2 pr-4">{c.hasExplicitRule ? 'Yes' : 'Wildcard'}</td>
                  <td className="py-2 pr-4">
                    <span className={c.policyAligned ? 'text-emerald-300' : 'text-red-400'}>
                      {c.policyAligned ? 'ALIGNED' : 'MISCONFIGURED'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {activeTab === 'cities' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <div className="flex flex-wrap gap-3 mb-4">
            <input
              type="search"
              placeholder="Search city or state..."
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
            <select
              value={selectedState}
              onChange={(e) => {
                setCityPage(1);
                setSelectedState(e.target.value);
              }}
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
            >
              <option value="">All States & UTs ({states.length})</option>
              {states.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name} ({s.cityCount})
                </option>
              ))}
            </select>
            <select
              value={eligibilityFilter}
              onChange={(e) => {
                setCityPage(1);
                setEligibilityFilter(e.target.value);
              }}
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
            >
              <option value="all">All 1,063 Cities</option>
              <option value="indexable">Indexable in Sitemap Only</option>
              <option value="noindex">Noindex Thin Pages Only</option>
            </select>
            <button
              onClick={() => {
                setCityPage(1);
                fetchCities(1);
              }}
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-black"
            >
              Filter ({cityData.totalMatching})
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400">
                  <th className="py-2 pr-4">City</th>
                  <th className="py-2 pr-4">State</th>
                  <th className="py-2 pr-4">Region</th>
                  <th className="py-2 pr-4">Verified Artists</th>
                  <th className="py-2 pr-4">Indexing</th>
                  <th className="py-2 pr-4">Canonical URL</th>
                </tr>
              </thead>
              <tbody>
                {cityData.items.map((item) => (
                  <tr key={item.slug} className="border-b border-white/5">
                    <td className="py-2 pr-4 font-semibold text-white">{item.name}</td>
                    <td className="py-2 pr-4">{item.state}</td>
                    <td className="py-2 pr-4">{item.region}</td>
                    <td className="py-2 pr-4">{item.servingArtistCount}</td>
                    <td className="py-2 pr-4">
                      <span className={item.indexingEligible ? 'text-emerald-300' : 'text-amber-300'}>
                        {item.indexingEligible ? 'INDEXABLE' : 'NOINDEX'}
                      </span>
                    </td>
                    <td className="py-2 pr-4 font-mono text-gray-300">/artists/{item.slug}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
            <span>
              Page {cityPage} of {cityData.totalPages} ({cityData.totalMatching} cities)
            </span>
            <div className="flex gap-2">
              <button
                disabled={cityPage <= 1}
                onClick={() => {
                  const p = cityPage - 1;
                  setCityPage(p);
                  fetchCities(p);
                }}
                className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                disabled={cityPage >= cityData.totalPages}
                onClick={() => {
                  const p = cityPage + 1;
                  setCityPage(p);
                  fetchCities(p);
                }}
                className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'diagnostics' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="text-sm font-semibold mb-2">
              Duplicate Canonicals ({ov.duplicateCanonicalCount ?? 0}) & Titles ({ov.duplicateTitleCount ?? 0})
            </h3>
            <p className="text-xs text-gray-400 mb-3">
              Zero duplicates across indexable canonical URLs and titles prevents keyword cannibalization.
            </p>
            <pre className="text-[11px] text-gray-300 bg-black/40 p-3 rounded-xl overflow-auto max-h-56">
              {JSON.stringify(
                {
                  duplicateCanonicals: diagnostics.duplicateCanonicals || [],
                  duplicateMetadataTitles: diagnostics.duplicateMetadataTitles || [],
                  missingMetadata: diagnostics.missingMetadata || [],
                  brokenInternalLinks: diagnostics.brokenInternalLinks || [],
                },
                null,
                2
              )}
            </pre>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="text-sm font-semibold mb-2">
              Quality-Gated Thin Cities Excluded from Sitemap ({ov.noindexPageCount ?? 0})
            </h3>
            <p className="text-xs text-gray-400 mb-3">
              These cities render gracefully with noindex, follow for visitors until verified local artist inventory crosses the indexing threshold.
            </p>
            <pre className="text-[11px] text-gray-300 bg-black/40 p-3 rounded-xl overflow-auto max-h-56">
              {JSON.stringify(diagnostics.thinContentSample || [], null, 2)}
            </pre>
          </div>
        </section>
      )}
    </main>
  );
}
