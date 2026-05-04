import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun, Zap, MapPin, Activity, AlertTriangle,
  Battery, Thermometer, Clock, RefreshCw, Wifi, WifiOff,
  X, BarChart3, Server, Shield, Search, ChevronDown,
  ArrowUpRight, Circle, ArrowLeft, Menu,
} from 'lucide-react';
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line,
} from 'recharts';
import toast from 'react-hot-toast';
import { publicService } from '../services/public.service';

// ── Types ──────────────────────────────────────────────────────────────────────
interface SiteMetric {
  power: number; voltage: number;
  battery: number | null; temperature: number | null; recorded_at: string;
}
interface Site {
  id: string; name: string; location: string; status: string;
  last_online_at?: string | null; growatt_site_id: string;
  inverter_count: number; total_capacity: number;
  metrics: SiteMetric[];
  latest_metric: SiteMetric | null;
}
interface PublicOverview {
  summary: { totalSites: number; onlineSites: number; offlineSites: number; warningSites: number; currentPower: number; lastUpdated: string };
  sites: Site[];
  recentMetrics: { power?: number; recorded_at: string }[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function getTimeSince(dateString?: string | null) {
  if (!dateString) return 'Never';
  const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ── Status Cell ───────────────────────────────────────────────────────────────
function StatusCell({ status }: { status: string }) {
  const styles: Record<string, { dot: string; text: string; bg: string; border: string }> = {
    online:  { dot: '#16a34a', text: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
    warning: { dot: '#d97706', text: '#92400e', bg: '#fffbeb', border: '#fde68a' },
    offline: { dot: '#dc2626', text: '#991b1b', bg: '#fef2f2', border: '#fecaca' },
  };
  const s = styles[status] ?? styles.offline;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      background: s.bg, border: `1px solid ${s.border}`,
      fontSize: 11, fontWeight: 600, color: s.text,
      letterSpacing: '0.02em', whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: string }) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #f0f0ef',
      borderRadius: 10,
      padding: '16px 20px',
      flex: '1 1 140px',
      minWidth: 0,
      borderTop: accent ? `3px solid ${accent}` : '1px solid #f0f0ef',
    }}>
      <p style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.07em', color: '#a3a3a0', textTransform: 'uppercase', margin: '0 0 8px' }}>{label}</p>
      <p style={{ fontSize: 24, fontWeight: 700, color: '#0f0f0e', margin: 0, lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{value}</p>
      {sub && <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 5 }}>{sub}</p>}
    </div>
  );
}

// ── Mobile Site Card ──────────────────────────────────────────────────────────
function MobileSiteCard({ site, idx, onClick }: { site: Site; idx: number; onClick: () => void }) {
  const m = site.latest_metric ?? site.metrics[site.metrics.length - 1];
  return (
    <div
      onClick={onClick}
      style={{ background: '#fff', border: '1px solid #f0f0ef', borderRadius: 10, padding: '14px 16px', cursor: 'pointer' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: '#0f0f0e', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {idx + 1}. {site.name}
          </p>
          <p style={{ fontSize: 11, color: '#9ca3af', margin: '3px 0 0', display: 'flex', alignItems: 'center', gap: 3 }}>
            <MapPin style={{ width: 10, height: 10, flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{site.location}</span>
          </p>
        </div>
        <StatusCell status={site.status} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {[
          { label: 'Power', value: `${(m?.power ?? 0).toLocaleString()} W` },
          { label: 'Voltage', value: `${m?.voltage ?? 0} V` },
          { label: 'Capacity', value: `${((site.total_capacity ?? 0) / 1000).toFixed(1)} kW` },
        ].map(({ label, value }) => (
          <div key={label} style={{ background: '#fafaf9', border: '1px solid #f0f0ef', borderRadius: 6, padding: '8px 10px' }}>
            <p style={{ fontSize: 9, color: '#a3a3a0', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</p>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#0f0f0e', margin: 0, fontVariantNumeric: 'tabular-nums' }}>{value}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, color: '#a3a3a0' }}>Last online: {getTimeSince(site.last_online_at)}</span>
        <span style={{ fontSize: 11, fontWeight: 600, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 3 }}>
          Details <ArrowUpRight style={{ width: 11, height: 11 }} />
        </span>
      </div>
    </div>
  );
}

// ── Chart Tooltip ─────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#fff', border: '1px solid #f0f0ef', borderRadius: 8, padding: '8px 14px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
      <p style={{ fontSize: 11, color: '#a3a3a0', margin: '0 0 2px' }}>{label}</p>
      <p style={{ fontSize: 14, fontWeight: 700, color: '#0f0f0e', margin: 0 }}>{payload[0].value.toLocaleString()} W</p>
    </div>
  );
}

// ── MAIN ───────────────────────────────────────────────────────────────────────
export default function PublicDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<PublicOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 30000);
    return () => clearInterval(id);
  }, []);

  const fetchData = async (manual = false) => {
    try {
      if (manual) setRefreshing(true);
      setError(null);
      const overview = await publicService.getPublicOverview();
      setData(overview);
      if (manual) toast.success('Synced');
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Failed to load data';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filteredSites = data?.sites.filter(s => {
    const matchSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.growatt_site_id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchSearch && matchStatus;
  }) ?? [];

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#fafaf9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <style>{FONT_STYLE}</style>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '2px solid #f0f0ef', borderTopColor: '#f59e0b', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <p style={{ fontSize: 14, fontWeight: 500, color: '#6b7280', margin: 0 }}>Loading monitoring data…</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div style={{ minHeight: '100vh', background: '#fafaf9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <style>{FONT_STYLE}</style>
        <div style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 12, padding: 36, maxWidth: 420, width: '100%', textAlign: 'center' }}>
          <AlertTriangle style={{ width: 28, height: 28, color: '#ef4444', margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f0f0e', margin: '0 0 6px' }}>Connection Error</h2>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>{error}</p>
          <button onClick={() => fetchData(true)} disabled={refreshing} style={{ padding: '9px 20px', background: '#0f0f0e', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            {refreshing ? 'Retrying…' : 'Retry'}
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const powerData = data.recentMetrics
    .filter((_, i) => i % 8 === 0)
    .map(m => ({ time: new Date(m.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), power: m.power ?? 0 }))
    .slice(-24);

  const pieData = [
    { name: 'Online',  value: data.summary.onlineSites,  color: '#16a34a' },
    { name: 'Warning', value: data.summary.warningSites, color: '#f59e0b' },
    { name: 'Offline', value: data.summary.offlineSites, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const systemHealth = data.summary.totalSites > 0
    ? Math.round((data.summary.onlineSites / data.summary.totalSites) * 100) : 0;

  const selectedMetrics = selectedSite?.metrics.slice(-24).map(m => ({
    time: new Date(m.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    power: m.power ?? 0,
    voltage: m.voltage ?? 0,
  })) ?? [];

  return (
    <div style={{ minHeight: '100vh', background: '#fafaf9', fontFamily: "'IBM Plex Sans', sans-serif" }}>
      <style>{FONT_STYLE}</style>

      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <header style={{
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid #f0f0ef',
        position: 'sticky', top: 0, zIndex: 20,
      }}>
        <div style={{
          maxWidth: 1400, margin: '0 auto',
          padding: isMobile ? '0 16px' : '0 28px',
          height: isMobile ? 52 : 58,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>

          {/* Left: back + title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <button
              onClick={() => navigate('/')}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: 32, height: 32,
                background: '#fafaf9', border: '1px solid #e8e8e6',
                borderRadius: 8, cursor: 'pointer', flexShrink: 0,
                color: '#6b7280',
              }}
            >
              <ArrowLeft style={{ width: 14, height: 14 }} />
            </button>

            <div style={{ width: 1, height: 18, background: '#e8e8e6', flexShrink: 0 }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              {/* Sun icon badge */}
              <div style={{
                width: 30, height: 30, background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <Sun style={{ width: 14, height: 14, color: '#d97706' }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: isMobile ? 12 : 13, fontWeight: 700, color: '#0f0f0e', margin: 0, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {isMobile ? 'NTBLCP Solar' : 'NTBLCP Medical Lab · Solar Power Monitoring'}
                </p>
                {!isMobile && (
                  <p style={{ fontSize: 10, color: '#a3a3a0', margin: 0, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Public Dashboard</p>
                )}
              </div>
            </div>
          </div>

          {/* Right: live pill + sync */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {/* Live indicator */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px',
              background: '#f0fdf4', border: '1px solid #bbf7d0',
              borderRadius: 20,
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: '#16a34a', display: 'inline-block',
                animation: 'livePulse 2s ease-in-out infinite',
              }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: '#15803d', letterSpacing: '0.04em' }}>
                {isMobile ? 'LIVE' : `LIVE · ${data.summary.totalSites} STATIONS`}
              </span>
            </div>

            {/* Sync button */}
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing}
              title="Sync data"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: 32, height: 32,
                background: '#fafaf9', border: '1px solid #e8e8e6',
                borderRadius: 8, cursor: 'pointer', color: '#6b7280',
              }}
            >
              <RefreshCw style={{ width: 13, height: 13, ...(refreshing ? { animation: 'spin 0.8s linear infinite' } : {}) }} />
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1400, margin: '0 auto', padding: isMobile ? '20px 16px 60px' : '28px 28px 60px' }}>

        {/* ── Stat Strip ──────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          <StatCard label="Current Power" value={`${(data.summary.currentPower / 1000).toFixed(1)} kW`} sub="Live output" accent="#f59e0b" />
          <StatCard label="System Health" value={`${systemHealth}%`} sub={`${data.summary.onlineSites} of ${data.summary.totalSites} online`} accent="#16a34a" />
          <StatCard label="Online" value={data.summary.onlineSites} sub="Active stations" accent="#16a34a" />
          <StatCard label="Alerts" value={data.summary.warningSites + data.summary.offlineSites} sub="Need attention" accent="#ef4444" />
        </div>

        {/* ── Charts Row ──────────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 280px', gap: 12, marginBottom: 16 }}>

          {/* Power chart */}
          <div style={{ background: '#fff', border: '1px solid #f0f0ef', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f8f8f7', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#0f0f0e', letterSpacing: '-0.01em' }}>Power Generation</span>
              <span style={{ fontSize: 11, color: '#a3a3a0' }}>Last 24 hours</span>
            </div>
            <div style={{ padding: '16px 12px 12px' }}>
              {powerData.length > 0 ? (
                <ResponsiveContainer width="100%" height={isMobile ? 160 : 180}>
                  <AreaChart data={powerData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="powerGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.12} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f8f8f7" />
                    <XAxis dataKey="time" stroke="#f0f0ef" tick={{ fill: '#a3a3a0', fontSize: 10 }} tickLine={false} interval={isMobile ? 5 : 'preserveStartEnd'} />
                    <YAxis stroke="#f0f0ef" tick={{ fill: '#a3a3a0', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="power" stroke="#f59e0b" strokeWidth={1.5} fill="url(#powerGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d1d5db', fontSize: 13 }}>No data available</div>
              )}
            </div>
          </div>

          {/* Status distribution */}
          <div style={{ background: '#fff', border: '1px solid #f0f0ef', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f8f8f7' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#0f0f0e', letterSpacing: '-0.01em' }}>Station Status</span>
            </div>
            <div style={{ padding: '16px 18px' }}>
              {pieData.length > 0 ? (
                <>
                  <div style={{ display: isMobile ? 'flex' : 'block', alignItems: 'center', gap: isMobile ? 24 : 0 }}>
                    <ResponsiveContainer width={isMobile ? 130 : '100%'} height={isMobile ? 120 : 130}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={36} outerRadius={52} dataKey="value" strokeWidth={2} stroke="#fff">
                          {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: '#fff', border: '1px solid #f0f0ef', borderRadius: 8, fontSize: 12, boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: isMobile ? 0 : 12, flex: isMobile ? 1 : 'unset' }}>
                      {pieData.map((d, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ width: 8, height: 8, borderRadius: 2, background: d.color, display: 'inline-block', flexShrink: 0 }} />
                            <span style={{ fontSize: 12, color: '#6b7280' }}>{d.name}</span>
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#0f0f0e' }}>{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d1d5db', fontSize: 13 }}>No data</div>
              )}
            </div>
          </div>
        </div>

        {/* ── Station List ─────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #f0f0ef', borderRadius: 10, overflow: 'hidden' }}>

          {/* Toolbar */}
          <div style={{ padding: isMobile ? '14px 16px' : '16px 20px', borderBottom: '1px solid #f8f8f7' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#0f0f0e', letterSpacing: '-0.01em' }}>Monitoring Stations</span>
              <div style={{ position: 'relative' }}>
                <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, color: '#a3a3a0' }} />
                <input
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Search stations…"
                  style={{
                    paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7,
                    fontSize: 12, border: '1px solid #e8e8e6', borderRadius: 7,
                    width: isMobile ? 140 : 200, outline: 'none',
                    color: '#0f0f0e', background: '#fafaf9',
                  }}
                />
              </div>
            </div>

            {/* Status pills */}
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {[
                { key: 'all',     label: `All (${data.summary.totalSites})`,         color: '#6b7280', bg: '#f8f8f7', activeBg: '#f0f0ef', border: '#e8e8e6' },
                { key: 'online',  label: `Online (${data.summary.onlineSites})`,      color: '#15803d', bg: '#f0fdf4', activeBg: '#dcfce7', border: '#bbf7d0' },
                { key: 'warning', label: `Warning (${data.summary.warningSites})`,    color: '#92400e', bg: '#fffbeb', activeBg: '#fef3c7', border: '#fde68a' },
                { key: 'offline', label: `Offline (${data.summary.offlineSites})`,    color: '#991b1b', bg: '#fef2f2', activeBg: '#fee2e2', border: '#fecaca' },
              ].map(f => (
                <button key={f.key} onClick={() => setStatusFilter(f.key)} style={{
                  padding: '5px 12px', fontSize: 11,
                  fontWeight: statusFilter === f.key ? 700 : 500,
                  color: f.color,
                  background: statusFilter === f.key ? f.activeBg : 'transparent',
                  border: `1px solid ${statusFilter === f.key ? f.border : 'transparent'}`,
                  borderRadius: 20, cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile: cards / Desktop: table */}
          {isMobile ? (
            <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredSites.length === 0 ? (
                <div style={{ padding: '40px 16px', textAlign: 'center', color: '#a3a3a0', fontSize: 13 }}>No stations found</div>
              ) : filteredSites.map((site, idx) => (
                <MobileSiteCard key={site.id} site={site} idx={idx} onClick={() => setSelectedSite(site)} />
              ))}
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#fafaf9' }}>
                    {['#', 'Station Name', 'Location', 'Status', 'Power (W)', 'Voltage (V)', 'Capacity', 'Inverters', 'Last Online', ''].map(h => (
                      <th key={h} style={{ padding: '10px 18px', textAlign: 'left', fontSize: 10, fontWeight: 600, color: '#a3a3a0', letterSpacing: '0.06em', textTransform: 'uppercase', borderBottom: '1px solid #f0f0ef', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredSites.length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ padding: '48px 18px', textAlign: 'center', color: '#a3a3a0', fontSize: 13 }}>No stations found</td>
                    </tr>
                  ) : filteredSites.map((site, idx) => {
                    const m = site.latest_metric ?? site.metrics[site.metrics.length - 1];
                    return (
                      <tr
                        key={site.id}
                        style={{ borderBottom: '1px solid #f8f8f7', cursor: 'pointer', transition: 'background 0.1s' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#fafaf9')}
                        onMouseLeave={e => (e.currentTarget.style.background = '')}
                        onClick={() => setSelectedSite(site)}
                      >
                        <td style={{ padding: '13px 18px', color: '#a3a3a0', fontWeight: 500, fontSize: 12 }}>{idx + 1}</td>
                        <td style={{ padding: '13px 18px' }}>
                          <span style={{ fontWeight: 600, color: '#0f0f0e', display: 'block' }}>{site.name}</span>
                          <span style={{ fontSize: 11, color: '#a3a3a0', marginTop: 1, display: 'block' }}>{site.growatt_site_id}</span>
                        </td>
                        <td style={{ padding: '13px 18px', color: '#6b7280' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <MapPin style={{ width: 11, height: 11, color: '#a3a3a0', flexShrink: 0 }} />
                            {site.location}
                          </span>
                        </td>
                        <td style={{ padding: '13px 18px' }}><StatusCell status={site.status} /></td>
                        <td style={{ padding: '13px 18px', fontWeight: 700, color: '#0f0f0e', fontVariantNumeric: 'tabular-nums' }}>{(m?.power ?? 0).toLocaleString()}</td>
                        <td style={{ padding: '13px 18px', color: '#374151', fontVariantNumeric: 'tabular-nums' }}>{m?.voltage ?? 0}</td>
                        <td style={{ padding: '13px 18px', color: '#374151' }}>{((site.total_capacity ?? 0) / 1000).toFixed(1)} kW</td>
                        <td style={{ padding: '13px 18px', color: '#374151', textAlign: 'center' }}>{site.inverter_count ?? 0}</td>
                        <td style={{ padding: '13px 18px', color: '#a3a3a0', fontSize: 12 }}>{getTimeSince(site.last_online_at)}</td>
                        <td style={{ padding: '13px 18px' }}>
                          <button
                            onClick={e => { e.stopPropagation(); setSelectedSite(site); }}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '5px 12px', fontSize: 11, fontWeight: 600,
                              color: '#1d4ed8', background: '#eff6ff',
                              border: '1px solid #bfdbfe', borderRadius: 6, cursor: 'pointer',
                            }}
                          >
                            Details <ArrowUpRight style={{ width: 11, height: 11 }} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Table footer */}
          <div style={{ padding: '12px 18px', borderTop: '1px solid #f8f8f7', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#a3a3a0', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock style={{ width: 11, height: 11 }} />
              Synced: {new Date(data.summary.lastUpdated).toLocaleString()}
            </span>
            <span style={{ fontSize: 11, color: '#a3a3a0' }}>{filteredSites.length} of {data.summary.totalSites} stations</span>
          </div>
        </div>
      </main>

      {/* ── Site Detail Drawer ─────────────────────────────────────────────────── */}
      {selectedSite && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(2px)' }} onClick={() => setSelectedSite(null)} />
          <div style={{
            position: 'relative', marginLeft: 'auto',
            width: '100%', maxWidth: isMobile ? '100%' : 600,
            background: '#fff',
            borderLeft: isMobile ? 'none' : '1px solid #f0f0ef',
            display: 'flex', flexDirection: 'column', overflowY: 'auto',
            marginTop: isMobile ? 'auto' : 0,
            maxHeight: isMobile ? '90vh' : '100vh',
            borderRadius: isMobile ? '16px 16px 0 0' : 0,
          }}>

            {/* Drawer header */}
            <div style={{
              padding: isMobile ? '18px 18px 14px' : '18px 24px',
              borderBottom: '1px solid #f8f8f7',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexShrink: 0, position: 'sticky', top: 0, background: '#fff', zIndex: 5,
            }}>
              {isMobile && (
                <div style={{ position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)', width: 32, height: 3, background: '#e8e8e6', borderRadius: 2 }} />
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, background: '#fafaf9', border: '1px solid #f0f0ef', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Server style={{ width: 15, height: 15, color: '#6b7280' }} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#0f0f0e', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>{selectedSite.name}</p>
                  <p style={{ fontSize: 11, color: '#a3a3a0', margin: 0, display: 'flex', alignItems: 'center', gap: 3 }}>
                    <MapPin style={{ width: 10, height: 10, flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedSite.location}</span>
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedSite(null)} style={{ background: '#fafaf9', border: '1px solid #f0f0ef', borderRadius: 7, cursor: 'pointer', color: '#6b7280', padding: 6, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <X style={{ width: 15, height: 15 }} />
              </button>
            </div>

            <div style={{ padding: isMobile ? '18px 18px' : '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Status bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: '#fafaf9', borderRadius: 8, border: '1px solid #f0f0ef' }}>
                <StatusCell status={selectedSite.status} />
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: 10, color: '#a3a3a0', margin: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Last Online</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#0f0f0e', margin: 0 }}>{getTimeSince(selectedSite.last_online_at)}</p>
                </div>
              </div>

              {/* Info grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[
                  { label: 'Growatt ID', value: selectedSite.growatt_site_id },
                  { label: 'Inverters', value: selectedSite.inverter_count ?? 0 },
                  { label: 'Capacity', value: `${((selectedSite.total_capacity ?? 0) / 1000).toFixed(1)} kW` },
                ].map(({ label, value }) => (
                  <div key={label} style={{ background: '#fafaf9', border: '1px solid #f0f0ef', borderRadius: 8, padding: '10px 12px' }}>
                    <p style={{ fontSize: 10, color: '#a3a3a0', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</p>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#0f0f0e', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</p>
                  </div>
                ))}
              </div>

              {/* Live readings */}
              {(selectedSite.latest_metric || selectedSite.metrics.length > 0) ? (() => {
                const lm = selectedSite.latest_metric ?? selectedSite.metrics[selectedSite.metrics.length - 1];
                return (
                  <>
                    <div>
                      <p style={{ fontSize: 10, fontWeight: 600, color: '#a3a3a0', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 10px' }}>Live Readings</p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                        {[
                          { label: 'Power', value: `${lm?.power ?? 0}`, unit: 'W', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
                          { label: 'Voltage', value: `${lm?.voltage ?? 0}`, unit: 'V', color: '#0d766e', bg: '#f0fdfa', border: '#99f6e4' },
                          ...(lm?.battery !== null ? [{ label: 'Battery', value: `${lm?.battery ?? 0}`, unit: '%', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' }] : []),
                          ...(lm?.temperature !== null ? [{ label: 'Temp', value: `${lm?.temperature ?? 0}`, unit: '°C', color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' }] : []),
                        ].map(({ label, value, unit, color, bg, border }) => (
                          <div key={label} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 8, padding: '14px 16px', textAlign: 'center' }}>
                            <p style={{ fontSize: 10, color, margin: '0 0 4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                            <p style={{ fontSize: 22, fontWeight: 700, color: '#0f0f0e', margin: 0, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{value}</p>
                            <p style={{ fontSize: 11, color, margin: '2px 0 0', fontWeight: 500 }}>{unit}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Performance chart */}
                    {selectedMetrics.length > 2 && (
                      <div style={{ border: '1px solid #f0f0ef', borderRadius: 10, overflow: 'hidden' }}>
                        <div style={{ padding: '12px 18px', borderBottom: '1px solid #f8f8f7', fontSize: 12, fontWeight: 600, color: '#0f0f0e' }}>
                          24-Hour Performance
                        </div>
                        <div style={{ padding: '12px 8px 8px' }}>
                          <ResponsiveContainer width="100%" height={140}>
                            <AreaChart data={selectedMetrics} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                              <defs>
                                <linearGradient id="siteGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.12} />
                                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f8f8f7" />
                              <XAxis dataKey="time" stroke="#f0f0ef" tick={{ fill: '#a3a3a0', fontSize: 10 }} tickLine={false} interval={isMobile ? 5 : 'preserveStartEnd'} />
                              <YAxis stroke="#f0f0ef" tick={{ fill: '#a3a3a0', fontSize: 10 }} tickLine={false} axisLine={false} />
                              <Tooltip content={<ChartTooltip />} />
                              <Area type="monotone" dataKey="power" stroke="#16a34a" strokeWidth={1.5} fill="url(#siteGrad)" dot={false} />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    <p style={{ fontSize: 11, color: '#a3a3a0', display: 'flex', alignItems: 'center', gap: 4, margin: 0 }}>
                      <Clock style={{ width: 11, height: 11 }} />
                      Last reading: {lm?.recorded_at ? new Date(lm.recorded_at).toLocaleString() : 'Unknown'}
                    </p>
                  </>
                );
              })() : (
                <div style={{ padding: '40px 16px', textAlign: 'center', color: '#a3a3a0', border: '1px solid #f0f0ef', borderRadius: 8 }}>
                  <Clock style={{ width: 24, height: 24, margin: '0 auto 8px', display: 'block', color: '#d1d5db' }} />
                  <p style={{ margin: 0, fontSize: 13 }}>No metrics data available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const FONT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap');
  * { font-family: 'IBM Plex Sans', sans-serif; box-sizing: border-box; }
  @keyframes spin { to { transform: rotate(360deg) } }
  @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:.4 } }
  @keyframes livePulse { 0%,100% { opacity:1; transform: scale(1) } 50% { opacity:0.5; transform: scale(0.85) } }
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: #fafaf9; }
  ::-webkit-scrollbar-thumb { background: #e8e8e6; border-radius: 4px; }
  input::placeholder { color: #a3a3a0; }
  input:focus { border-color: #d1d5db !important; box-shadow: 0 0 0 3px rgba(0,0,0,0.04) !important; outline: none; }
`;