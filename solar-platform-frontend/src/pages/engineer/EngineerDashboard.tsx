import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun, LogOut, ClipboardList, FileText, Menu, X,
  CheckCircle2, AlertCircle, Clock, MapPin, ChevronRight,
  Plus, RefreshCw, Bell, Send, Eye, ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { engineersService } from '../../services/engineers.service';

import { useAuthStore } from '../../stores/authStore';
import type { Assignment } from '../../types';
import { reportsService } from '../../services/reports.service';

// ─── Types ───────────────────────────────────────────────────────────────────
type ActiveView = 'assignments' | 'reports';
interface Report { id: string; created_at: string; description?: string; findings?: string; [key: string]: unknown }

// ─── Nav ─────────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'assignments', label: 'My Assignments', icon: ClipboardList },
  { id: 'reports',     label: 'Reports',        icon: FileText },
] as const;

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending:     'bg-amber-50  text-amber-700  border-amber-200',
    in_progress: 'bg-blue-50   text-blue-700   border-blue-200',
    resolved:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  const labels: Record<string, string> = {
    pending: 'Pending', in_progress: 'In Progress', resolved: 'Resolved',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide border ${styles[status] ?? styles.pending}`}>
      {labels[status] ?? status.replace('_', ' ').toUpperCase()}
    </span>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ active, setActive, user, onLogout, pendingCount, collapsed, setCollapsed }: {
  active: ActiveView; setActive: (v: ActiveView) => void;
  user: { fullName?: string; email?: string } | null;
  onLogout: () => void; pendingCount: number;
  collapsed: boolean; setCollapsed: (v: boolean) => void;
}) {
  return (
    <aside className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-sm">
          <Sun className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-gray-900 font-black text-sm tracking-tight leading-none">SOLAR</p>
            <p className="text-blue-500 font-black text-sm tracking-widest leading-none">FIELD</p>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="ml-auto text-gray-400 hover:text-gray-700 transition-colors">
          <Menu className="w-4 h-4" />
        </button>
      </div>

      {/* Engineer badge */}
      {!collapsed && (
        <div className="mx-3 mt-3 px-3 py-2.5 rounded-xl bg-blue-50 border border-blue-100">
          <p className="text-blue-600 text-[10px] font-bold tracking-widest uppercase">Field Engineer</p>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 mt-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => setActive(id as ActiveView)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 relative
                ${isActive
                  ? 'bg-blue-50 text-blue-600 border border-blue-200'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50 border border-transparent'}`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-blue-500' : ''}`} />
              {!collapsed && <span>{label}</span>}
              {id === 'assignments' && pendingCount > 0 && !collapsed && (
                <span className="ml-auto w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
              {id === 'assignments' && pendingCount > 0 && collapsed && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-gray-100">
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-50 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center flex-shrink-0 border border-blue-200">
            <span className="text-blue-600 text-xs font-black">{user?.fullName?.[0] ?? 'E'}</span>
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden min-w-0">
              <p className="text-gray-800 text-xs font-semibold truncate">{user?.fullName ?? 'Engineer'}</p>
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

// ─── Loading ──────────────────────────────────────────────────────────────────
function LoadingSpinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-10 h-10 rounded-full border-2 border-blue-200 border-t-blue-500 animate-spin" />
      <p className="text-gray-400 text-sm">{label}</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ASSIGNMENTS VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function AssignmentsView({ onViewReport }: { onViewReport: (assignmentId: string) => void }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'resolved'>('all');
  const [updating, setUpdating] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await engineersService.getMyAssignments();
      setAssignments(data);
    } catch { toast.error('Failed to load assignments'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      await engineersService.updateAssignmentStatus(id, status);
      toast.success(`Task marked as ${status.replace('_', ' ')}`);
      load();
    } catch { toast.error('Failed to update status'); }
    finally { setUpdating(null); }
  };

  const filtered = assignments.filter(a => filter === 'all' || a.status === filter);

  const stats = {
    total:      assignments.length,
    pending:    assignments.filter(a => a.status === 'pending').length,
    inProgress: assignments.filter(a => a.status === 'in_progress').length,
    resolved:   assignments.filter(a => a.status === 'resolved').length,
  };

  if (loading) return <LoadingSpinner label="Loading assignments..." />;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total',       value: stats.total,      color: 'text-gray-900',    bg: 'bg-white',      border: 'border-gray-200' },
          { label: 'Pending',     value: stats.pending,    color: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-100' },
          { label: 'In Progress', value: stats.inProgress, color: 'text-blue-600',    bg: 'bg-blue-50',    border: 'border-blue-100' },
          { label: 'Resolved',    value: stats.resolved,   color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
        ].map(({ label, value, color, bg, border }) => (
          <div key={label} className={`rounded-2xl ${bg} border ${border} p-4 shadow-sm`}>
            <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">{label}</p>
            <p className={`text-3xl font-black tabular-nums ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filter + Refresh */}
      <div className="flex items-center gap-2 flex-wrap">
        {(['all', 'pending', 'in_progress', 'resolved'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide uppercase transition-all ${
              filter === f
                ? 'bg-blue-50 text-blue-600 border border-blue-200 shadow-sm'
                : 'text-gray-400 hover:text-gray-700 border border-transparent hover:bg-gray-100'
            }`}
          >
            {f.replace('_', ' ')}
          </button>
        ))}
        <button onClick={load} className="ml-auto p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Assignment Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-gray-200 py-16 text-center shadow-sm">
            <ClipboardList className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400">No assignments in this category</p>
          </div>
        ) : filtered.map(assignment => {
          const isOpen = expanded === assignment.id;
          return (
            <div
              key={assignment.id}
              className={`rounded-2xl bg-white border transition-all duration-300 overflow-hidden shadow-sm ${
                assignment.status === 'pending'     ? 'border-amber-200' :
                assignment.status === 'in_progress' ? 'border-blue-200'  : 'border-gray-200'
              }`}
            >
              {/* Card Header */}
              <div
                className="flex items-start gap-4 p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setExpanded(isOpen ? null : assignment.id)}
              >
                {/* Status icon */}
                <div className={`mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  assignment.status === 'pending'     ? 'bg-amber-50'  :
                  assignment.status === 'in_progress' ? 'bg-blue-50'   : 'bg-emerald-50'
                }`}>
                  {assignment.status === 'pending'     && <Clock className="w-5 h-5 text-amber-500" />}
                  {assignment.status === 'in_progress' && <AlertCircle className="w-5 h-5 text-blue-500" />}
                  {assignment.status === 'resolved'    && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-800 font-bold text-sm">{assignment.sites?.name ?? 'Unknown Site'}</span>
                    </div>
                    <StatusBadge status={assignment.status} />
                  </div>
                  {assignment.alerts && (
                    <p className="text-gray-400 text-xs line-clamp-1 mt-0.5">{assignment.alerts.message}</p>
                  )}
                  <p className="text-gray-400 text-xs mt-1">
                    Assigned {new Date(assignment.assigned_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>

                <ChevronRight className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
              </div>

              {/* Expanded */}
              {isOpen && (
                <div className="px-5 pb-5 pt-0 border-t border-gray-100 mt-0 bg-gray-50">
                  <div className="pt-4 space-y-4">
                    {/* Alert details */}
                    {assignment.alerts && (
                      <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                        <p className="text-xs text-gray-400 tracking-widest uppercase mb-2">Alert Details</p>
                        <p className="text-gray-700 text-sm">{assignment.alerts.message}</p>
                        {assignment.alerts.severity && (
                          <p className="text-gray-400 text-xs mt-2">Severity: {assignment.alerts.severity}</p>
                        )}
                      </div>
                    )}

                    {/* Site info */}
                    {assignment.sites && (
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'Site',     value: assignment.sites.name },
                          { label: 'Location', value: assignment.sites.location ?? '—' },
                          { label: 'Status',   value: assignment.sites.status ?? '—' },
                          { label: 'Capacity', value: assignment.sites.capacity_kw ? `${assignment.sites.capacity_kw} kW` : '—' },
                        ].map(({ label, value }) => (
                          <div key={label} className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm">
                            <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-0.5">{label}</p>
                            <p className="text-gray-800 text-xs font-semibold">{value}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {assignment.status === 'pending' && (
                        <button
                          onClick={() => updateStatus(assignment.id, 'in_progress')}
                          disabled={updating === assignment.id}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-bold border border-blue-200 transition-all disabled:opacity-50 shadow-sm"
                        >
                          <ArrowRight className="w-4 h-4" />
                          {updating === assignment.id ? 'Updating…' : 'Start Task'}
                        </button>
                      )}
                      {assignment.status === 'in_progress' && (
                        <button
                          onClick={() => updateStatus(assignment.id, 'resolved')}
                          disabled={updating === assignment.id}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-bold border border-emerald-200 transition-all disabled:opacity-50 shadow-sm"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {updating === assignment.id ? 'Updating…' : 'Mark Resolved'}
                        </button>
                      )}
                      <button
                        onClick={() => onViewReport(assignment.id)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 text-sm font-bold border border-gray-200 transition-all shadow-sm"
                      >
                        <Eye className="w-4 h-4" /> View Reports
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}


// REPORTS VIEW

function ReportsView({ initialAssignmentId }: { initialAssignmentId?: string }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<string>(initialAssignmentId ?? '');
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [assignLoading, setAssignLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ description: '', findings: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    engineersService.getMyAssignments()
      .then(setAssignments)
      .catch(() => toast.error('Failed to load assignments'))
      .finally(() => setAssignLoading(false));
  }, []);

  const loadReports = useCallback(async (assignmentId: string) => {
    if (!assignmentId) return;
    setLoading(true);
    setSelectedAssignment(assignmentId);
    try {
      const data = await reportsService.getReportsByAssignment(assignmentId);
      setReports(Array.isArray(data) ? data : []);
    } catch { toast.error('Failed to load reports'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (initialAssignmentId) loadReports(initialAssignmentId);
  }, [initialAssignmentId, loadReports]);

  const createReport = async () => {
    if (!selectedAssignment) return toast.error('Select an assignment first');
    if (!form.description) return toast.error('Add a description');
    setSubmitting(true);
    try {
      await reportsService.createReport({ assignmentId: selectedAssignment, ...form });
      toast.success('Report submitted!');
      setShowCreate(false);
      setForm({ description: '', findings: '' });
      loadReports(selectedAssignment);
    } catch { toast.error('Failed to submit report'); }
    finally { setSubmitting(false); }
  };

  const selectedAssignmentData = assignments.find(a => a.id === selectedAssignment);

  return (
    <div className="space-y-6">
      {/* Assignment Selector */}
      <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <p className="text-xs text-gray-400 tracking-widest uppercase">Select Assignment</p>
          {selectedAssignment && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-bold border border-blue-200 transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> New Report
            </button>
          )}
        </div>
        <div className="p-4">
          {assignLoading ? (
            <p className="text-gray-400 text-sm">Loading…</p>
          ) : assignments.length === 0 ? (
            <p className="text-gray-400 text-sm">No assignments found</p>
          ) : (
            <div className="space-y-2">
              {assignments.map(a => (
                <button
                  key={a.id}
                  onClick={() => loadReports(a.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all border ${
                    selectedAssignment === a.id
                      ? 'bg-blue-50 border-blue-200'
                      : 'bg-gray-50 border-gray-100 hover:border-gray-200 hover:bg-white'
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    a.status === 'pending'     ? 'bg-amber-400'  :
                    a.status === 'in_progress' ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${selectedAssignment === a.id ? 'text-blue-700' : 'text-gray-700'}`}>
                      {a.sites?.name ?? 'Unknown Site'}
                    </p>
                    {a.alerts && (
                      <p className="text-gray-400 text-xs truncate">{a.alerts.message}</p>
                    )}
                  </div>
                  <StatusBadge status={a.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reports List */}
      {selectedAssignment && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h3 className="text-gray-800 font-bold text-sm">
              Reports for {selectedAssignmentData?.sites?.name ?? 'Assignment'}
            </h3>
            {!loading && <span className="text-gray-400 text-xs">({reports.length})</span>}
          </div>

          {loading ? (
            <LoadingSpinner label="Loading reports..." />
          ) : reports.length === 0 ? (
            <div className="rounded-2xl bg-white border border-gray-200 py-12 text-center shadow-sm">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-400 text-sm mb-4">No reports yet for this assignment</p>
              <button
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm font-bold border border-blue-200 transition-all"
              >
                <Plus className="w-4 h-4" /> Create First Report
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map(report => (
                <div key={report.id} className="rounded-2xl bg-white border border-gray-200 p-5 hover:border-gray-300 hover:shadow-md transition-all shadow-sm">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-500" />
                      <span className="text-gray-800 font-bold text-sm">Report #{report.id.slice(0, 8)}</span>
                    </div>
                    <span className="text-gray-400 text-xs flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(report.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  {report.description && (
                    <div className="mb-3">
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">Description</p>
                      <p className="text-gray-700 text-sm">{report.description}</p>
                    </div>
                  )}
                  {report.findings && (
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">Findings</p>
                      <p className="text-gray-600 text-sm">{report.findings}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Report Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
          <div className="relative w-full max-w-lg bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h3 className="text-gray-900 font-black">New Report</h3>
                <p className="text-gray-400 text-xs mt-0.5">{selectedAssignmentData?.sites?.name ?? 'Assignment'}</p>
              </div>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 bg-gray-50">
              <div>
                <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2">Description *</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={3}
                  placeholder="Describe the work performed..."
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 resize-none transition-all"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 tracking-widest uppercase block mb-2">Findings & Observations</label>
                <textarea
                  value={form.findings}
                  onChange={e => setForm(f => ({ ...f, findings: e.target.value }))}
                  rows={4}
                  placeholder="Document any issues found, measurements taken, or observations..."
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 resize-none transition-all"
                />
              </div>
              <button
                onClick={createReport}
                disabled={submitting || !form.description}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting…' : 'Submit Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ROOT COMPONENT

export default function EngineerDashboard() {
  const navigate = useNavigate();
  const { user, clearAuth } = useAuthStore();
  const [activeView, setActiveView] = useState<ActiveView>('assignments');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [reportAssignmentId, setReportAssignmentId] = useState<string | undefined>();

  useEffect(() => {
    engineersService.getMyAssignments().then(setAssignments).catch(() => {});
  }, []);

  const handleLogout = () => { clearAuth(); navigate('/'); toast.success('Logged out'); };

  const handleViewReport = (assignmentId: string) => {
    setReportAssignmentId(assignmentId);
    setActiveView('reports');
  };

  const pendingCount = assignments.filter(a => a.status === 'pending').length;

  const VIEW_TITLES: Record<ActiveView, string> = {
    assignments: 'My Assignments',
    reports: 'Reports',
  };

  const sidebarProps = {
    active: activeView, setActive: setActiveView,
    user, onLogout: handleLogout,
    pendingCount, collapsed, setCollapsed,
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap');
        * { font-family: 'DM Sans', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #f9fafb; }
        ::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }
      `}</style>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar {...sidebarProps} />
      </div>

      {/* Mobile Sidebar */}
      {mobileSidebar && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setMobileSidebar(false)} />
          <div className="relative w-64">
            <Sidebar {...sidebarProps} collapsed={false} setCollapsed={() => {}} />
          </div>
        </div>
      )}

      {/* Main */}
      <main className={`transition-all duration-300 min-h-screen ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'}`}>
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-4 sm:px-8 py-4 flex items-center gap-4 shadow-sm">
          <button onClick={() => setMobileSidebar(true)} className="lg:hidden text-gray-400 hover:text-gray-700 transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-gray-900 font-black text-lg">{VIEW_TITLES[activeView]}</h1>
            <p className="text-gray-400 text-xs hidden sm:block">
              Welcome back, {user?.fullName ?? 'Engineer'}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {pendingCount > 0 && (
              <button
                onClick={() => setActiveView('assignments')}
                className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold shadow-sm"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{pendingCount} pending</span>
                <span className="sm:hidden">{pendingCount}</span>
              </button>
            )}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 border border-gray-200">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center border border-blue-200">
                <span className="text-blue-600 text-[10px] font-black">{user?.fullName?.[0] ?? 'E'}</span>
              </div>
              <span className="text-gray-700 text-xs font-semibold">{user?.fullName ?? 'Engineer'}</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 sm:p-8">
          {activeView === 'assignments' && <AssignmentsView onViewReport={handleViewReport} />}
          {activeView === 'reports'     && <ReportsView initialAssignmentId={reportAssignmentId} />}
        </div>
      </main>
    </div>
  );
}