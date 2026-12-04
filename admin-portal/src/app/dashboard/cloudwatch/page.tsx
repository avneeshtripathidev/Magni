"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  HardDrive,
  Loader2,
  Mail,
  Network,
  RefreshCw,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  TerminalSquare,
  Zap,
} from 'lucide-react';
import { supabase } from '@database/connection/supabase-admin';
import { useToast } from '@/hooks/use-toast';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from '@/lib/utils';

interface MetricPoint {
  ts: string;
  value: number;
}

interface CloudWatchAlarm {
  name: string;
  description: string;
  state: string;
  reason: string;
  updatedAt: string;
  metricName: string;
  namespace: string;
  threshold: number;
  comparisonOperator: string;
}

interface CloudWatchSnapshot {
  generatedAt: string;
  region: string;
  instance: {
    instanceId: string;
    instanceType: string;
    architecture: string;
    publicIp: string;
    domain: string;
    ebsVolume: string;
    uptimeSeconds: number;
    estimatedMonthlyUsd: number;
  };
  current: {
    memPct: number;
    swapPct: number;
    diskPct: number;
    appHealthy: number;
    load1m: number;
    sslDaysLeft: number;
    count429: number;
    count5xx: number;
    cpuPct: number | null;
    cpuCredits: number | null;
    rateLimitMaxPerHour: number;
  };
  resources: {
    memoryMb: { total: number; used: number; available: number };
    swapMb: { total: number; used: number; free: number };
    disk: { size: string; used: string; avail: string; usedPct: number };
    containers: Array<{
      name: string;
      cpuPct: string;
      memUsage: string;
      memPct: string;
      netIo: string;
      health: string;
    }>;
  };
  alarmSummary: {
    total: number;
    ok: number;
    alarm: number;
    insufficientData: number;
  };
  alarms: CloudWatchAlarm[];
  series: {
    cpuPct: MetricPoint[];
    cpuCredits: MetricPoint[];
    memoryUsedPct: MetricPoint[];
    diskUsedPct: MetricPoint[];
    networkOutMb: MetricPoint[];
    rateLimit429Count: MetricPoint[];
    http5xxCount: MetricPoint[];
  };
  traffic24h: {
    total: number;
    s2xx: number;
    s3xx: number;
    s404: number;
    s429: number;
    s5xx: number;
  };
  topRateLimitedIps: Array<{ ip: string; hits: number }>;
  cloudwatchLogs: Array<{ ts: string | null; message: string }>;
}

interface CloudWatchApiResponse {
  ok: boolean;
  snapshotAvailable: boolean;
  snapshotError: string | null;
  snapshot: CloudWatchSnapshot | null;
  originProbe: {
    url: string;
    ok: boolean;
    statusCode: number;
    latencyMs: number;
    checkedAt: string;
    error?: string;
  };
}

function formatTimeShort(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return iso;
  }
}

function formatUptime(sec: number) {
  if (!Number.isFinite(sec) || sec <= 0) return '—';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m`;
}

export default function CloudWatchPage() {
  const { toast } = useToast();
  const [data, setData] = useState<CloudWatchApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefreshMs, setAutoRefreshMs] = useState(30000);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [lastEmailSent, setLastEmailSent] = useState<{ to: string; at: string } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: sessionData }) => {
      const email =
        sessionData?.session?.user?.email ||
        process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAIL ||
        '';
      if (email) setRecipientEmail((prev) => prev || email);
    }).catch(() => {});
  }, []);

  const handleSendEmailReport = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSendingEmail(true);
    try {
      const res = await fetch('/api/admin/cloudwatch/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientEmail: recipientEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to send CloudWatch email report');
      }
      setLastEmailSent({ to: json.sentTo, at: json.sentAt });
      toast({
        title: 'CloudWatch Details Sent to Mail',
        description: `Full AWS CloudWatch report emailed to ${json.sentTo}.`,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Email Delivery Failed',
        description: err?.message || 'Could not email CloudWatch report.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const loadTelemetry = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch('/api/admin/cloudwatch', { cache: 'no-store' });
      const json = await res.json();
      setData(json);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTelemetry(false);
  }, [loadTelemetry]);

  useEffect(() => {
    if (!autoRefreshMs) return;
    const id = setInterval(() => loadTelemetry(false), autoRefreshMs);
    return () => clearInterval(id);
  }, [autoRefreshMs, loadTelemetry]);

  const snap = data?.snapshot || null;
  const probe = data?.originProbe;

  const computeChartData = useMemo(() => {
    if (!snap) return [];
    const byTime = new Map<string, any>();
    const pushSeries = (pts: MetricPoint[] | undefined, key: string) => {
      for (const p of pts || []) {
        const label = formatTimeShort(p.ts);
        if (!byTime.has(label)) byTime.set(label, { time: label, rawTs: Date.parse(p.ts) });
        byTime.get(label)[key] = Number(p.value?.toFixed ? p.value.toFixed(2) : p.value);
      }
    };
    pushSeries(snap.series?.cpuPct, 'cpu');
    pushSeries(snap.series?.memoryUsedPct, 'memory');
    pushSeries(snap.series?.diskUsedPct, 'disk');
    return [...byTime.values()].sort((a, b) => a.rawTs - b.rawTs).slice(-36);
  }, [snap]);

  const trafficChartData = useMemo(() => {
    if (!snap) return [];
    const byTime = new Map<string, any>();
    const pushSeries = (pts: MetricPoint[] | undefined, key: string) => {
      for (const p of pts || []) {
        const label = formatTimeShort(p.ts);
        if (!byTime.has(label)) byTime.set(label, { time: label, rawTs: Date.parse(p.ts) });
        byTime.get(label)[key] = Number(p.value?.toFixed ? p.value.toFixed(2) : p.value);
      }
    };
    pushSeries(snap.series?.rateLimit429Count, 'rate429');
    pushSeries(snap.series?.http5xxCount, 'err5xx');
    pushSeries(snap.series?.networkOutMb, 'netOutMb');
    return [...byTime.values()].sort((a, b) => a.rawTs - b.rawTs).slice(-36);
  }, [snap]);

  const hasAlarm = (snap?.alarmSummary?.alarm || 0) > 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="luxe-card p-6 border-white/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div
            className={cn(
              'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border',
              hasAlarm
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : 'bg-emerald-50 text-emerald-600 border-emerald-200'
            )}
          >
            <Cloud size={24} strokeWidth={2.3} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-black text-slate-900 font-display tracking-tight">
                AWS CloudWatch Monitor
              </h1>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border',
                  hasAlarm
                    ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
                    : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                )}
              >
                {snap ? (hasAlarm ? `${snap.alarmSummary.alarm} Alarm Active` : `${snap.alarmSummary.ok}/${snap.alarmSummary.total} Alarms OK`) : 'Connecting'}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-1">
              {snap
                ? `${snap.instance.instanceId} · ${snap.instance.instanceType} (${snap.instance.architecture}) · ${snap.region} · ${snap.instance.domain}`
                : 'Live EC2 metrics, auto-recovery alarms, 50 req/hr rate limits (300/hr allowlist) & CloudWatch error logs'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={autoRefreshMs}
            onChange={(e) => setAutoRefreshMs(Number(e.target.value))}
            className="bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value={0}>Auto-Refresh: Off</option>
            <option value={30000}>Refresh: 30s</option>
            <option value={60000}>Refresh: 60s</option>
          </select>

          <button
            onClick={() => loadTelemetry(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition shadow-sm"
          >
            <RefreshCw size={14} className={cn(refreshing && 'animate-spin')} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Telemetry'}</span>
          </button>

          <Link
            href="/dashboard/analytics"
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
          >
            <span>Visitor Traffic</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      {/* On-Demand Email Delivery Bar */}
      <form
        onSubmit={handleSendEmailReport}
        className="luxe-card px-5 py-4 border-white/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/60 via-white to-emerald-50/40"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <Mail size={17} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900">Email Live CloudWatch Report</p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              {lastEmailSent
                ? `Last sent to ${lastEmailSent.to} at ${formatTimeShort(lastEmailSent.at)} IST`
                : 'Submit to send CPU, RAM, Disk, Alarms, 429/5xx traffic & error logs to your inbox.'}
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="Recipient email (defaults to admin email)"
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 min-w-[240px]"
          />
          <button
            type="submit"
            disabled={sendingEmail}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-black tracking-wide transition shadow-sm shrink-0"
          >
            {sendingEmail ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Send size={14} />
            )}
            <span>{sendingEmail ? 'Sending to Mail...' : 'Send CloudWatch to Mail'}</span>
          </button>
        </div>
      </form>

      {/* Origin Live Probe + Sync Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white/80 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Live Origin Ping</span>
            <p className="text-sm font-black text-slate-900 mt-0.5">
              {probe ? (probe.ok ? `HTTP ${probe.statusCode} · ${probe.latencyMs}ms` : `Down (${probe.statusCode || 'ERR'})`) : 'Checking...'}
            </p>
          </div>
          {probe?.ok ? <CheckCircle2 size={20} className="text-emerald-500" /> : <AlertTriangle size={20} className="text-amber-500" />}
        </div>

        <div className="bg-white/80 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">EC2 Uptime</span>
            <p className="text-sm font-black text-slate-900 mt-0.5">
              {snap ? formatUptime(snap.instance.uptimeSeconds) : '—'}
            </p>
          </div>
          <Clock size={20} className="text-indigo-500" />
        </div>

        <div className="bg-white/80 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Rate Limit Guard</span>
            <p className="text-sm font-black text-slate-900 mt-0.5">
              {snap ? `${snap.current.rateLimitMaxPerHour} req/hr per IP` : '30 req/hr per IP'}
            </p>
          </div>
          <ShieldCheck size={20} className="text-amber-500" />
        </div>

        <div className="bg-white/80 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Snapshot Synced</span>
            <p className="text-sm font-black text-slate-900 mt-0.5">
              {snap?.generatedAt ? `${formatTimeShort(snap.generatedAt)} IST (5m cron)` : 'Pending Sync'}
            </p>
          </div>
          <Server size={20} className="text-sky-500" />
        </div>
      </div>

      {!loading && !snap && (
        <div className="luxe-card p-8 border-amber-200 bg-amber-50/50 text-center space-y-2">
          <AlertTriangle size={28} className="text-amber-600 mx-auto" />
          <h3 className="font-black text-slate-900 text-base">Waiting for First EC2 CloudWatch Snapshot</h3>
          <p className="text-xs text-slate-600 max-w-xl mx-auto">
            {data?.snapshotError || 'EC2 pushes a fresh CloudWatch snapshot every 5 minutes via push_cloudwatch_metrics.mjs.'}
          </p>
        </div>
      )}

      {snap && (
        <>
          {/* 6 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white/80 border border-slate-200/70 rounded-[20px] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">CPU & Burstable Credits</span>
                <Cpu size={18} className="text-indigo-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">
                  {snap.current.cpuPct !== null ? `${snap.current.cpuPct}%` : `${snap.current.load1m} load`}
                </span>
                <span className="text-xs font-bold text-slate-500">Load 1m: {snap.current.load1m}</span>
              </div>
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-2.5 py-1 inline-block">
                CPU Credit Balance: {snap.current.cpuCredits ?? '—'}
              </p>
            </div>

            <div className="bg-white/80 border border-slate-200/70 rounded-[20px] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Memory & Swap</span>
                <Activity size={18} className="text-amber-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{snap.current.memPct}%</span>
                <span className="text-xs font-bold text-slate-500">
                  {snap.resources.memoryMb.used} / {snap.resources.memoryMb.total} MiB
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-600">
                Swap used: {snap.current.swapPct}% ({snap.resources.swapMb.used} / {snap.resources.swapMb.total} MiB)
              </p>
            </div>

            <div className="bg-white/80 border border-slate-200/70 rounded-[20px] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">EBS Storage & SSL</span>
                <HardDrive size={18} className="text-sky-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{snap.resources.disk.usedPct}%</span>
                <span className="text-xs font-bold text-slate-500">
                  {snap.resources.disk.used} / {snap.resources.disk.size} ({snap.resources.disk.avail} free)
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-600">
                SSL valid: <span className="text-emerald-700 font-bold">{snap.current.sslDaysLeft} days left</span>
              </p>
            </div>

            <div className="bg-white/80 border border-slate-200/70 rounded-[20px] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">24h Requests & 429 Limits</span>
                <Network size={18} className="text-emerald-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{snap.traffic24h.total.toLocaleString()}</span>
                <span className="text-xs font-bold text-slate-500">2xx: {snap.traffic24h.s2xx.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                  429 Blocked: {snap.traffic24h.s429}
                </span>
                <span className={cn('px-2 py-0.5 rounded border', snap.traffic24h.s5xx > 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-600 border-slate-200')}>
                  5xx: {snap.traffic24h.s5xx}
                </span>
              </div>
            </div>

            <div className="bg-white/80 border border-slate-200/70 rounded-[20px] p-5 space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Docker Containers & Estimated Cost</span>
                <Server size={18} className="text-slate-700" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {snap.resources.containers.map((c) => (
                  <div key={c.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">
                        CPU {c.cpuPct} · RAM {c.memUsage} · Net {c.netIo}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0',
                        c.health === 'healthy'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      )}
                    >
                      {c.health}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive CloudWatch Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="luxe-card p-6 border-white/40">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-black text-slate-900 text-base">CPU, Memory & Disk Trend (6h CloudWatch)</h3>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">5-minute CloudWatch datapoints (IST)</p>
                </div>
                <Zap size={18} className="text-indigo-500" />
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={computeChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} unit="%" />
                    <Tooltip />
                    <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.14} strokeWidth={2} />
                    <Area type="monotone" dataKey="memory" name="RAM %" stroke="#d97706" fill="#d97706" fillOpacity={0.1} strokeWidth={2} />
                    <Area type="monotone" dataKey="disk" name="Disk %" stroke="#0284c7" fill="#0284c7" fillOpacity={0.08} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="luxe-card p-6 border-white/40">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-black text-slate-900 text-base">Rate Limits (429), 5xx Errors & Network Out</h3>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">5-minute CloudWatch datapoints (IST)</p>
                </div>
                <ShieldAlert size={18} className="text-amber-500" />
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trafficChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="rate429" name="429 Blocked" stroke="#d97706" fill="#d97706" fillOpacity={0.16} strokeWidth={2} />
                    <Area type="monotone" dataKey="err5xx" name="HTTP 5xx" stroke="#e11d48" fill="#e11d48" fillOpacity={0.16} strokeWidth={2} />
                    <Area type="monotone" dataKey="netOutMb" name="Net Out (MB)" stroke="#059669" fill="#059669" fillOpacity={0.1} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* All 8 CloudWatch Alarms */}
          <div className="luxe-card p-6 border-white/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-slate-900 text-base">AWS CloudWatch Alarms & Auto-Recovery Rules</h3>
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Includes automatic EC2 hardware recovery & OS instance reboot triggers
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500">Est. EC2 Baseline: ${snap.instance.estimatedMonthlyUsd}/mo</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {snap.alarms.map((alarm) => {
                const isOk = alarm.state === 'OK';
                const isAlarm = alarm.state === 'ALARM';
                return (
                  <div
                    key={alarm.name}
                    className={cn(
                      'p-4 rounded-xl border transition-all',
                      isAlarm
                        ? 'bg-rose-50/70 border-rose-200'
                        : isOk
                        ? 'bg-white border-slate-200/80'
                        : 'bg-amber-50/50 border-amber-200'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">{alarm.name}</p>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">{alarm.description}</p>
                      </div>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border shrink-0',
                          isOk
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isAlarm
                            ? 'bg-rose-100 text-rose-700 border-rose-300'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        )}
                      >
                        {alarm.state}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-2 line-clamp-2" title={alarm.reason}>
                      {alarm.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CloudWatch Error Logs + Top 429 IPs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="luxe-card p-6 border-white/40 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-black text-slate-900 text-base">CloudWatch Nginx Error Stream</h3>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    /magnevents/ec2/nginx-errors
                  </p>
                </div>
                <TerminalSquare size={18} className="text-slate-600" />
              </div>

              <div className="bg-slate-950 text-slate-200 rounded-xl p-4 font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto space-y-1.5">
                {snap.cloudwatchLogs.length === 0 ? (
                  <p className="text-emerald-400">No recent errors logged in CloudWatch stream.</p>
                ) : (
                  snap.cloudwatchLogs.map((entry, idx) => (
                    <div key={idx} className="border-b border-slate-800/80 pb-1 last:border-0 break-all">
                      {entry.ts && <span className="text-sky-400 mr-2">[{formatTimeShort(entry.ts)}]</span>}
                      <span>{entry.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="luxe-card p-6 border-white/40">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-black text-slate-900 text-base">Top Rate-Limited IPs (24h)</h3>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Blocked above {snap.current.rateLimitMaxPerHour} req/hr
                  </p>
                </div>
                <ShieldAlert size={18} className="text-amber-500" />
              </div>

              {snap.topRateLimitedIps.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No IPs throttled in the trailing 24 hours.</p>
              ) : (
                <div className="space-y-2">
                  {snap.topRateLimitedIps.map((row) => (
                    <div
                      key={row.ip}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                    >
                      <span className="font-mono font-bold text-slate-800 truncate">{row.ip}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-black border border-amber-200">
                        {row.hits} × 429
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
