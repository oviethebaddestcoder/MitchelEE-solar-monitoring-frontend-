import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun, LogOut, LayoutDashboard, MapPin, AlertTriangle,
  Users, FileText, X, CheckCircle, Activity,
  Zap, RefreshCw, Menu, Clock, Eye,
  TrendingUp, Cpu, UserCheck, Plus, Bell, Search, Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { alertsService } from '../../services/alerts.service';
import { sitesService } from '../../services/sites.service';
import { engineersService } from '../../services/engineers.service';
import PendingInvitations from '../../components/PendingInvitations';
import { useAuthStore } from '../../stores/authStore';
import type { Alert, Site, Engineer, Assignment } from '../../types';
import { reportsService } from '../../services/reports.service';
import InviteEngineerModal from '../../components/InviteEngineerModal';

// ─── Types 
type ActiveView = 'overview' | 'sites' | 'alerts' | 'engineers' | 'reports';
interface SiteMetrics { power_output?: number; efficiency?: number; temperature?: number; [key: string]: unknown }
interface SiteInverter { id: string; serial_number?: string; status?: string; [key: string]: unknown }
interface Report { id: string; created_at: string; description?: string; engineer?: { full_name?: string }; [key: string]: unknown }

// ─── Sidebar Nav Items 
const NAV_ITEMS = [
  { id: 'overview',  label: 'Overview',   icon: LayoutDashboard },
  { id: 'sites',     label: 'Sites',      icon: MapPin },
  { id: 'alerts',    label: 'Alerts',     icon: AlertTriangle },
  { id: 'engineers', label: 'Engineers',  icon: Users },
  { id: 'reports',   label: 'Reports',    icon: FileText },
] as const;

// ─── Stat Card
function StatCard({ label, value, icon: Icon, accent, sub }: {
  label: string; value: number | string; icon: React.ElementType;
  accent: string; sub?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-200 p-6 group hover:border-gray-300 hover:shadow-md transition-all duration-300">
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br ${accent} to-transparent`} />
      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2">{label}</p>
          <p className="text-4xl font-black text-gray-900 tabular-nums">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${accent}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

// ─── Status Badge
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    online:      'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning:     'bg-amber-50   text-amber-700   border-amber-200',
    offline:     'bg-red-50     text-red-700     border-red-200',
    pending:     'bg-gray-100   text-gray-600    border-gray-200',
    in_progress: 'bg-blue-50    text-blue-700    border-blue-200',
    resolved:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide border ${styles[status] ?? styles.pending}`}>
      {status.replace('_', ' ').toUpperCase()}
    </span>
  );
}

// ─── Sidebar 
function Sidebar({ active, setActive, user, onLogout, alertCount, collapsed, setCollapsed }: {
  active: ActiveView; setActive: (v: ActiveView) => void;
  user: { fullName?: string; email?: string } | null;
  onLogout: () => void; alertCount: number;
  collapsed: boolean; setCollapsed: (v: boolean) => void;
}) {
  return (
    <aside className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-sm">
          <Sun className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-gray-900 font-black text-sm tracking-tight leading-none">SOLAR</p>
            <p className="text-amber-500 font-black text-sm tracking-widest leading-none">MONITOR</p>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="ml-auto text-gray-400 hover:text-gray-700 transition-colors">
          <Menu className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => setActive(id as ActiveView)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative
                ${isActive
                  ? 'bg-amber-50 text-amber-600 border border-amber-200'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50 border border-transparent'}`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-amber-500' : ''}`} />
              {!collapsed && <span>{label}</span>}
              {id === 'alerts' && alertCount > 0 && (
                <span className={`${collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'} w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center`}>
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-100">
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-50 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center flex-shrink-0 border border-amber-200">
            <span className="text-amber-600 text-xs font-black">{user?.fullName?.[0] ?? 'A'}</span>
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden min-w-0">
              <p className="text-gray-800 text-xs font-semibold truncate">{user?.fullName ?? 'Admin'}</p>
              <p className="text-gray-400 text-[10px] truncate">{user?.email}</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={onLogout} className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
        {collapsed && (
          <button onClick={onLogout} className="w-full mt-2 flex justify-center py-2 text-gray-400 hover:text-red-500 transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
}


// OVERVIEW VIEW

function OverviewView({ sites, alerts, engineers }: { sites: Site[]; alerts: Alert[]; engineers: Engineer[] }) {
  const stats = {
    totalSites:     sites.length,
    onlineSites:    sites.filter(s => s.status === 'online').length,
    critAlerts:     alerts.filter(a => !a.acknowledged).length,
    totalEngineers: engineers.length,
  };
  const systemHealth = stats.totalSites > 0
    ? Math.round((stats.onlineSites / stats.totalSites) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Sites"   value={stats.totalSites}     icon={MapPin}        accent="from-blue-400/20"    sub={`${stats.onlineSites} online`} />
        <StatCard label="System Health" value={`${systemHealth}%`}   icon={Activity}      accent="from-emerald-400/20" sub="uptime this period" />
        <StatCard label="Active Alerts" value={stats.critAlerts}      icon={AlertTriangle} accent="from-red-400/20"     sub="require attention" />
        <StatCard label="Engineers"     value={stats.totalEngineers}  icon={Users}         accent="from-purple-400/20"  sub="field technicians" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h3 className="text-gray-800 font-bold text-sm tracking-wide">CRITICAL ALERTS</h3>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="divide-y divide-gray-50">
            {alerts.filter(a => !a.acknowledged).slice(0, 5).length === 0 ? (
              <div className="py-12 text-center">
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">All clear — no active alerts</p>
              </div>
            ) : alerts.filter(a => !a.acknowledged).slice(0, 5).map(alert => (
              <div key={alert.id} className="px-6 py-4 flex items-start gap-3 hover:bg-gray-50 transition-colors">
                <div className="w-2 h-2 rounded-full bg-red-400 mt-2 flex-shrink-0 animate-pulse" />
                <div className="flex-1 min-w-0">
                  <p className="text-gray-800 text-sm font-semibold truncate">{alert.sites?.name ?? 'Unknown Site'}</p>
                  <p className="text-gray-400 text-xs mt-0.5 line-clamp-2">{alert.message}</p>
                </div>
                <p className="text-gray-400 text-xs flex-shrink-0">{new Date(alert.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h3 className="text-gray-800 font-bold text-sm tracking-wide">SITES HEALTH</h3>
            <MapPin className="w-4 h-4 text-amber-500" />
          </div>
          <div className="divide-y divide-gray-50">
            {sites.slice(0, 6).map(site => (
              <div key={site.id} className="px-6 py-3.5 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                  site.status === 'online' ? 'bg-emerald-400' : site.status === 'warning' ? 'bg-amber-400 animate-pulse' : 'bg-red-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-gray-800 text-sm font-medium truncate">{site.name}</p>
                  <p className="text-gray-400 text-xs truncate">{site.location}</p>
                </div>
                <StatusBadge status={site.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


// SITES VIEW

function SitesView() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Site | null>(null);
  const [metrics, setMetrics] = useState<SiteMetrics | null>(null);
  const [inverters, setInverters] = useState<SiteInverter[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    sitesService.getAllSites().then(setSites).catch(() => toast.error('Failed to load sites')).finally(() => setLoading(false));
  }, []);

  const openDetail = async (site: Site) => {
    setSelected(site);
    setDetailLoading(true);
    try {
      const [m, inv] = await Promise.all([sitesService.getSiteMetrics(site.id), sitesService.getSiteInverters(site.id)]);
      setMetrics(m);
      setInverters(Array.isArray(inv) ? inv : []);
    } catch { toast.error('Failed to load site details'); }
    finally { setDetailLoading(false); }
  };

  const filtered = sites.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.location?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingSpinner label="Loading sites..." />;

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search sites..."
          className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-11 pr-4 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all shadow-sm" />
      </div>

      <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Site', 'Location', 'Status', 'Capacity', 'Actions'].map(h => (
                  <th key={h} className={`px-6 py-4 text-[11px] font-bold text-gray-400 tracking-widest uppercase ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(site => (
                <tr key={site.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${site.status === 'online' ? 'bg-emerald-400' : site.status === 'warning' ? 'bg-amber-400 animate-pulse' : 'bg-red-400'}`} />
                      <span className="text-gray-800 font-semibold text-sm">{site.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-sm">{site.location}</td>
                  <td className="px-6 py-4"><StatusBadge status={site.status} /></td>
                  <td className="px-6 py-4 text-gray-500 text-sm font-mono">{site.capacity_kw ?? '—'} kW</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openDetail(site)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-amber-50 hover:text-amber-600 text-gray-500 text-xs font-semibold transition-all border border-gray-200 hover:border-amber-200">
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="py-16 text-center text-gray-400">No sites found</div>}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative ml-auto w-full max-w-xl bg-white border-l border-gray-200 flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <p className="text-xs text-gray-400 tracking-widest uppercase mb-1">Site Detail</p>
                <h2 className="text-gray-900 font-black text-lg">{selected.name}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50">
              {detailLoading ? <LoadingSpinner label="Loading details..." /> : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Location', value: selected.location },
                      { label: 'Status', value: <StatusBadge status={selected.status} /> },
                      { label: 'Capacity', value: `${selected.capacity_kw ?? '—'} kW` },
                      { label: 'Install Date', value: selected.installation_date ? new Date(selected.installation_date).toLocaleDateString() : '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">{label}</p>
                        <div className="text-gray-800 text-sm font-semibold">{value}</div>
                      </div>
                    ))}
                  </div>
                  {metrics && (
                    <div>
                      <p className="text-xs text-gray-400 tracking-widest uppercase mb-3 flex items-center gap-2"><TrendingUp className="w-3.5 h-3.5" /> Live Metrics</p>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Output', value: `${metrics.power_output ?? '—'} kW`, icon: Zap },
                          { label: 'Efficiency', value: `${metrics.efficiency ?? '—'}%`, icon: Activity },
                          { label: 'Temperature', value: `${metrics.temperature ?? '—'}°C`, icon: TrendingUp },
                        ].map(({ label, value, icon: Icon }) => (
                          <div key={label} className="bg-white rounded-xl p-4 text-center border border-gray-100 shadow-sm">
                            <Icon className="w-4 h-4 text-amber-500 mx-auto mb-2" />
                            <p className="text-gray-900 font-black text-lg font-mono">{value}</p>
                            <p className="text-gray-400 text-[10px] uppercase tracking-wide">{label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {inverters.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-400 tracking-widest uppercase mb-3 flex items-center gap-2"><Cpu className="w-3.5 h-3.5" /> Inverters ({inverters.length})</p>
                      <div className="space-y-2">
                        {inverters.map((inv, i) => (
                          <div key={inv.id ?? i} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-3">
                              <Cpu className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-700 text-sm font-mono">{inv.serial_number ?? `INV-${i + 1}`}</span>
                            </div>
                            <StatusBadge status={inv.status ?? 'online'} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ALERTS VIEW

function AlertsView() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'acknowledged'>('all');

  const load = useCallback(async () => {
    try { const data = await alertsService.getCriticalAlerts(); setAlerts(data); }
    catch { toast.error('Failed to load alerts'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const acknowledge = async (id: string) => {
    try { await alertsService.acknowledgeAlert(id); toast.success('Alert acknowledged'); load(); }
    catch { toast.error('Failed to acknowledge'); }
  };

  const filtered = alerts.filter(a => {
    if (filter === 'active') return !a.acknowledged;
    if (filter === 'acknowledged') return a.acknowledged;
    return true;
  });

  if (loading) return <LoadingSpinner label="Loading alerts..." />;

  return (
    <div className="space-y-6">
      <div className="flex gap-2 items-center">
        {(['all', 'active', 'acknowledged'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide uppercase transition-all ${filter === f ? 'bg-amber-50 text-amber-600 border border-amber-200 shadow-sm' : 'text-gray-400 hover:text-gray-700 border border-transparent hover:bg-gray-100'}`}>
            {f} {f === 'active' ? `(${alerts.filter(a => !a.acknowledged).length})` : ''}
          </button>
        ))}
        <button onClick={load} className="ml-auto text-gray-400 hover:text-gray-700 p-2 rounded-lg hover:bg-gray-100"><RefreshCw className="w-4 h-4" /></button>
      </div>
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-gray-200 py-16 text-center shadow-sm">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <p className="text-gray-400">No alerts in this category</p>
          </div>
        ) : filtered.map(alert => (
          <div key={alert.id} className={`rounded-2xl bg-white border transition-all duration-300 overflow-hidden shadow-sm ${alert.acknowledged ? 'border-gray-100 opacity-60' : 'border-red-200 shadow-red-50'}`}>
            <div className="flex items-start gap-4 p-5">
              <div className={`mt-0.5 w-3 h-3 rounded-full flex-shrink-0 ${alert.acknowledged ? 'bg-gray-300' : 'bg-red-500 animate-pulse'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap mb-1">
                  <span className="text-gray-800 font-bold text-sm">{alert.sites?.name ?? 'Unknown Site'}</span>
                  {!alert.acknowledged && <span className="text-[10px] font-black bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full">ACTIVE</span>}
                </div>
                <p className="text-gray-500 text-sm">{alert.message}</p>
                <p className="text-gray-400 text-xs mt-2 flex items-center gap-1.5"><Clock className="w-3 h-3" />{new Date(alert.created_at).toLocaleString()}</p>
              </div>
              {!alert.acknowledged && (
                <button onClick={() => acknowledge(alert.id)}
                  className="flex-shrink-0 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-all border border-emerald-200">
                  Acknowledge
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function EngineersView() {
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssign, setShowAssign] = useState(false);
  const [form, setForm] = useState({ engineerId: '', siteId: '', alertId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showPendingInvites, setShowPendingInvites] = useState(false);
 
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [engineersData, sitesData, alertsData] = await Promise.all([
        engineersService.getAllEngineers(),
        sitesService.getAllSites(),
        alertsService.getCriticalAlerts(),
      ]);
      setEngineers(engineersData);
      setSites(sitesData);
      setAlerts(alertsData.filter((a: Alert) => !a.acknowledged));
    } catch (error) {
      toast.error('Failed to load engineers data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);
 
  useEffect(() => { load(); }, [load]);
 
  // Helper: extract display name from whatever shape the API returns
  const getEngineerName = (eng: Engineer): string =>
    eng.profile?.full_name
    ?? (eng as any).full_name
    ?? (eng as any).name
    ?? eng.email
    ?? 'Unknown';
 
  const getEngineerInitial = (eng: Engineer): string =>
    getEngineerName(eng)[0]?.toUpperCase() ?? 'E';
 
  const handleAssign = async () => {
    if (!form.engineerId || !form.siteId) {
      toast.error('Select engineer and site');
      return;
    }
    setSubmitting(true);
    try {
      await engineersService.assignEngineer(
        form.engineerId,
        form.siteId,
        form.alertId || undefined,
      );
      toast.success('Engineer assigned successfully!');
      setShowAssign(false);
      setForm({ engineerId: '', siteId: '', alertId: '' });
    } catch (error) {
      toast.error('Assignment failed');
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };
 
  // Derived selected values for preview display
  const selectedEngineer = engineers.find(e => e.id === form.engineerId);
  const selectedSite = sites.find(s => s.id === form.siteId);
 
  if (loading) return <LoadingSpinner label="Loading engineers..." />;
 
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-gray-800 font-bold text-lg">Engineers</h3>
          <p className="text-gray-400 text-sm">{engineers.length} field technicians</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-bold border border-emerald-200 transition-all shadow-sm">
            <Mail className="w-4 h-4" /> Invite Engineer
          </button>
          <button onClick={() => setShowPendingInvites(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-sm font-bold border border-amber-200 transition-all shadow-sm">
            <Clock className="w-4 h-4" /> Pending Invites
          </button>
          <button onClick={() => setShowAssign(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-bold border border-blue-200 transition-all shadow-sm">
            <Plus className="w-4 h-4" /> Assign Engineer
          </button>
        </div>
      </div>
 
      {/* Engineers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {engineers.length === 0 ? (
          <div className="col-span-full rounded-2xl bg-white border border-gray-200 py-16 text-center shadow-sm">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400">No engineers found</p>
          </div>
        ) : engineers.map(eng => (
          <div key={eng.id} className="rounded-2xl bg-white border border-gray-200 p-5 hover:border-gray-300 hover:shadow-md transition-all shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center border border-purple-200">
                <span className="text-purple-600 font-black text-lg">{getEngineerInitial(eng)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-gray-800 font-bold text-sm truncate">{getEngineerName(eng)}</p>
                <p className="text-gray-400 text-xs truncate">{eng.email}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-gray-400"><UserCheck className="w-3.5 h-3.5" /> Field Engineer</span>
              <span className="text-gray-400">{eng.profile?.phone ?? (eng as any).phone ?? '—'}</span>
            </div>
          </div>
        ))}
      </div>
 
      {/* ── Assign Modal ── */}
      {showAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAssign(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
 
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center">
                  <UserCheck className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-gray-900 font-black text-base">Assign Engineer</h3>
                  <p className="text-gray-400 text-xs">Link an engineer to a site or alert</p>
                </div>
              </div>
              <button onClick={() => setShowAssign(false)}
                className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>
 
            <div className="p-6 space-y-5">
 
              {/* Engineer picker */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Engineer <span className="text-red-400">*</span>
                </label>
                {/* Custom styled select with avatar preview */}
                <div className="relative">
                  <select
                    value={form.engineerId}
                    onChange={e => setForm(f => ({ ...f, engineerId: e.target.value }))}
                    className="w-full appearance-none bg-white border-2 border-gray-200 rounded-xl py-3 pl-4 pr-10 text-gray-800 text-sm font-medium focus:outline-none focus:border-blue-400 focus:ring-3 focus:ring-blue-100 transition-all cursor-pointer"
                  >
                    <option value="">— Select an engineer —</option>
                    {engineers.map(e => (
                      <option key={e.id} value={e.id}>
                        {getEngineerName(e)}{e.email ? ` (${e.email})` : ''}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {/* Preview strip when selected */}
                {selectedEngineer && (
                  <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded-lg">
                    <div className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 text-xs font-black flex-shrink-0">
                      {getEngineerInitial(selectedEngineer)}
                    </div>
                    <span className="text-blue-700 text-xs font-semibold">{getEngineerName(selectedEngineer)}</span>
                    <span className="text-blue-400 text-xs ml-auto">{selectedEngineer.email}</span>
                  </div>
                )}
              </div>
 
              {/* Site picker */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Site <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.siteId}
                    onChange={e => setForm(f => ({ ...f, siteId: e.target.value }))}
                    className="w-full appearance-none bg-white border-2 border-gray-200 rounded-xl py-3 pl-4 pr-10 text-gray-800 text-sm font-medium focus:outline-none focus:border-amber-400 focus:ring-3 focus:ring-amber-100 transition-all cursor-pointer"
                  >
                    <option value="">— Select a site —</option>
                    {sites.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}{s.location ? ` — ${s.location}` : ''}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {selectedSite && (
                  <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-100 rounded-lg">
                    <MapPin className="w-4 h-4 text-amber-500 flex-shrink-0" />
                    <span className="text-amber-700 text-xs font-semibold">{selectedSite.name}</span>
                    {selectedSite.location && <span className="text-amber-400 text-xs ml-auto">{selectedSite.location}</span>}
                  </div>
                )}
              </div>
 
              {/* Alert picker (optional) */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Linked Alert <span className="text-gray-300 font-normal normal-case">(optional)</span>
                </label>
                <div className="relative">
                  <select
                    value={form.alertId}
                    onChange={e => setForm(f => ({ ...f, alertId: e.target.value }))}
                    className="w-full appearance-none bg-white border-2 border-gray-200 rounded-xl py-3 pl-4 pr-10 text-gray-800 text-sm font-medium focus:outline-none focus:border-red-300 focus:ring-3 focus:ring-red-50 transition-all cursor-pointer"
                  >
                    <option value="">— No alert linked —</option>
                    {alerts.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.sites?.name ?? 'Unknown site'} — {a.message?.slice(0, 50) ?? ''}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {alerts.length === 0 && (
                  <p className="mt-1.5 text-xs text-gray-400 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3 text-emerald-400" /> No active alerts
                  </p>
                )}
              </div>
 
              {/* Divider */}
              <div className="border-t border-gray-100" />
 
              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowAssign(false)}
                  className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-sm transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssign}
                  disabled={submitting || !form.engineerId || !form.siteId}
                  className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold text-sm transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Assigning…
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      Confirm Assignment
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
 
      {/* Invite Modal */}
      {showInviteModal && (
        <InviteEngineerModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          onSuccess={() => { load(); toast.success('Engineer invited successfully'); }}
        />
      )}
 
      {/* Pending Invitations Drawer */}
      {showPendingInvites && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowPendingInvites(false)} />
          <div className="relative ml-auto w-full max-w-2xl bg-white border-l border-gray-200 h-full shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h3 className="text-gray-900 font-black text-lg">Pending Invitations</h3>
              <button onClick={() => setShowPendingInvites(false)} className="text-gray-400 hover:text-gray-700"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6"><PendingInvitations /></div>
          </div>
        </div>
      )}
    </div>
  );
}

// REPORTS VIEW

function ReportsView() {
  const [sites, setSites]                           = useState<Site[]>([]);
  const [assignments, setAssignments]               = useState<Assignment[]>([]);
  const [reports, setReports]                       = useState<Report[]>([]);
  const [mode, setMode]                             = useState<'site' | 'assignment'>('site');
  const [selectedSite, setSelectedSite]             = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState('');
  const [loading, setLoading]                       = useState(false);
  const [sitesLoading, setSitesLoading]             = useState(true);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);

  useEffect(() => {
    sitesService.getAllSites().then(setSites).catch(() => toast.error('Failed to load sites')).finally(() => setSitesLoading(false));
  }, []);

  useEffect(() => {
    if (mode !== 'assignment' || assignments.length) return;
    setAssignmentsLoading(true);
    engineersService.getMyAssignments().then(setAssignments).catch(() => toast.error('Failed to load assignments')).finally(() => setAssignmentsLoading(false));
  }, [mode]);

  const fetchBySite = async (siteId: string) => {
    setSelectedSite(siteId); setReports([]);
    if (!siteId) return;
    setLoading(true);
    try { const data = await reportsService.getReportsBySite(siteId); setReports(data); }
    catch { toast.error('Failed to load reports'); }
    finally { setLoading(false); }
  };

  const fetchByAssignment = async (assignmentId: string) => {
    setSelectedAssignment(assignmentId); setReports([]);
    if (!assignmentId) return;
    setLoading(true);
    try { const data = await reportsService.getReportsByAssignment(assignmentId); setReports(data); }
    catch { toast.error('Failed to load reports'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {(['site', 'assignment'] as const).map(m => (
          <button key={m} onClick={() => { setMode(m); setReports([]); }}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide uppercase transition-all ${mode === m ? 'bg-amber-50 text-amber-600 border border-amber-200 shadow-sm' : 'text-gray-400 hover:text-gray-700 border border-transparent hover:bg-gray-100'}`}>
            By {m}
          </button>
        ))}
      </div>

      {mode === 'site' && (
        <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <p className="text-xs text-gray-400 tracking-widest uppercase">Select Site</p>
          </div>
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {sitesLoading ? <p className="text-gray-400 text-sm col-span-full py-4">Loading sites…</p>
              : sites.map(site => (
                <button key={site.id} onClick={() => fetchBySite(site.id)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all text-left truncate border ${selectedSite === site.id ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-gray-50 text-gray-600 hover:text-gray-800 border-gray-100 hover:border-gray-200 hover:bg-white'}`}>
                  {site.name}
                </button>
              ))}
          </div>
        </div>
      )}

      {mode === 'assignment' && (
        <div className="rounded-2xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b">
            <p className="text-xs tracking-widest uppercase">Select Assignment</p>
          </div>
          <div className="p-4 space-y-2">
            {assignmentsLoading ? <p className="text-gray-400 text-sm py-4">Loading assignments…</p>
              : assignments.length === 0 ? <p className="text-gray-400 text-sm py-4">No assignments found</p>
              : assignments.map(a => (
                <button key={a.id} onClick={() => fetchByAssignment(a.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all border ${selectedAssignment === a.id ? 'bg-amber-50 border-amber-200' : 'bg-gray-50 border-gray-100 hover:border-gray-200 hover:bg-white'}`}>
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${a.status === 'pending' ? 'bg-amber-400' : a.status === 'in_progress' ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-800 text-sm font-semibold truncate">{a.sites?.name ?? 'Unknown Site'}</p>
                    <p className="text-gray-400 text-xs">{new Date(a.assigned_at).toLocaleDateString()}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </button>
              ))}
          </div>
        </div>
      )}

      {(selectedSite || selectedAssignment) && (
        <div className="space-y-3">
          {loading ? <LoadingSpinner label="Loading reports..." />
            : reports.length === 0 ? (
              <div className="rounded-2xl bg-white border border-gray-200 py-16 text-center shadow-sm">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-400">No reports found</p>
              </div>
            ) : reports.map((report: any) => (
              <div key={report.id} className="rounded-2xl bg-white border border-gray-200 p-5 hover:border-gray-300 hover:shadow-md transition-all shadow-sm">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-500" />
                    <span className="text-gray-800 font-bold text-sm">{report.engineer_assignments?.sites?.name ?? 'Unknown Site'}</span>
                  </div>
                  <span className="text-gray-400 text-xs flex items-center gap-1 flex-shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(report.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-3">{report.report}</p>
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <p className="text-gray-400 text-xs">by {report.profiles?.full_name ?? 'Unknown Engineer'}</p>
                  {report.engineer_assignments?.status && <StatusBadge status={report.engineer_assignments.status} />}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}


// ─── Helpers

function LoadingSpinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-10 h-10 rounded-full border-2 border-amber-200 border-t-amber-500 animate-spin" />
      <p className="text-gray-400 text-sm">{label}</p>
    </div>
  );
}


// ROOT COMPONENT

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [sites, setSites] = useState<Site[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [engineers, setEngineers] = useState<Engineer[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(true);

  useEffect(() => {
    Promise.all([sitesService.getAllSites(), alertsService.getCriticalAlerts(), engineersService.getAllEngineers()])
      .then(([s, a, e]) => { setSites(s); setAlerts(a); setEngineers(e); })
      .catch(() => toast.error('Failed to load overview'))
      .finally(() => setOverviewLoading(false));
  }, []);

  const handleLogout = () => { clearAuth(); navigate('/'); toast.success('Logged out'); };

  const VIEW_TITLES: Record<ActiveView, string> = {
    overview: 'Overview', sites: 'Sites', alerts: 'Alerts', engineers: 'Engineers', reports: 'Reports',
  };

  const sidebarProps = {
    active: activeView, setActive: setActiveView, user, onLogout: handleLogout,
    alertCount: alerts.filter(a => !a.acknowledged).length, collapsed, setCollapsed,
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap');
        * { font-family: 'Space Grotesk', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #f9fafb; }
        ::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }
      `}</style>

      <div className="hidden lg:block"><Sidebar {...sidebarProps} /></div>

      {mobileSidebar && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setMobileSidebar(false)} />
          <div className="relative w-64"><Sidebar {...sidebarProps} collapsed={false} setCollapsed={() => {}} /></div>
        </div>
      )}

      <main className={`transition-all duration-300 min-h-screen ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-4 sm:px-8 py-4 flex items-center gap-4 shadow-sm">
          <button onClick={() => setMobileSidebar(true)} className="lg:hidden text-gray-400 hover:text-gray-700"><Menu className="w-5 h-5" /></button>
          <div>
            <h1 className="text-gray-900 font-black text-lg">{VIEW_TITLES[activeView]}</h1>
            <p className="text-gray-400 text-xs hidden sm:block">Solar Inverter Monitoring Platform</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => setActiveView('alerts')}
              className="relative p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 transition-all border border-gray-200">
              <Bell className="w-4 h-4" />
              {alerts.filter(a => !a.acknowledged).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                  {alerts.filter(a => !a.acknowledged).length}
                </span>
              )}
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 border border-gray-200">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center border border-amber-200">
                <span className="text-amber-600 text-[10px] font-black">{user?.fullName?.[0] ?? 'A'}</span>
              </div>
              <span className="text-gray-700 text-xs font-semibold">{user?.fullName ?? 'Admin'}</span>
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-8">
          {activeView === 'overview' && (overviewLoading ? <LoadingSpinner label="Loading overview..." /> : <OverviewView sites={sites} alerts={alerts} engineers={engineers} />)}
          {activeView === 'sites'     && <SitesView />}
          {activeView === 'alerts'    && <AlertsView />}
          {activeView === 'engineers' && <EngineersView />}
          {activeView === 'reports'   && <ReportsView />}
        </div>
      </main>
    </div>
  );
}