'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FolderKanban,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

interface ProjectRow {
  id: string;
  name: string;
  location: string;
  building_type: string;
  status: string;
  budget_inr: number;
  spent_inr: number;
  progress_percent: number;
  built_up_area_sqft: number;
  floors: number;
  start_date: string;
  target_end_date: string;
  description: string;
  risk?: {
    riskScore: number;
    riskLevel: string;
    costPerformanceIndex: number;
    scheduleRiskFlags: string[];
  };
}

interface ProjectDetail {
  project: ProjectRow;
  tasks: Array<{
    id: string;
    title: string;
    phase: string;
    status: string;
    priority: string;
    assignee_name: string;
    due_date: string;
    is_milestone: number;
  }>;
  expenses: Array<{
    id: string;
    category: string;
    description: string;
    amount_inr: number;
    vendor_name: string;
    expense_date: string;
  }>;
  activities: Array<{
    id: string;
    activity_date: string;
    summary: string;
    weather: string;
    workforce_count: number;
  }>;
  members: Array<{
    id: string;
    member_name: string;
    member_email: string;
    project_role: string;
  }>;
}

export default function ProjectsPage() {
  const { authenticated, addToast } = useBuildWise();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [activeTab, setActiveTab] = useState<'tasks' | 'expenses' | 'logs' | 'team'>('tasks');
  const [showCreate, setShowCreate] = useState(false);

  const [newProj, setNewProj] = useState({
    name: '',
    location: 'Kochi',
    buildingType: 'RESIDENTIAL_VILLA',
    budgetInr: 6500000,
    builtUpAreaSqft: 2400,
    floors: 2,
    startDate: '2026-12-15',
    targetEndDate: '2027-10-15',
    description: '',
  });

  const [newTask, setNewTask] = useState({ title: '', phase: 'Execution', priority: 'MEDIUM', assigneeName: '', dueDate: '2027-01-15', isMilestone: false });
  const [newExpense, setNewExpense] = useState({ category: 'Cement & Concrete', description: '', amountInr: '', vendorName: '', expenseDate: '2026-12-14' });
  const [newLog, setNewLog] = useState({ summary: '', weather: 'Clear', workforceCount: 12 });
  const [newMember, setNewMember] = useState({ memberName: '', memberEmail: '', projectRole: 'Site Engineer' });

  async function loadProjects(keepSelection = true) {
    if (!authenticated) return;
    const res = await fetch('/api/projects');
    if (res.ok) {
      const d = await res.json();
      setProjects(d.projects || []);
      const nextId = keepSelection && selectedId ? selectedId : d.projects?.[0]?.id || null;
      setSelectedId(nextId);
    }
  }

  async function loadDetail(id: string) {
    const res = await fetch(`/api/projects/${id}`);
    if (res.ok) {
      setDetail(await res.json());
    }
  }

  useEffect(() => {
    loadProjects(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  useEffect(() => {
    if (selectedId && authenticated) {
      loadDetail(selectedId);
    } else {
      setDetail(null);
    }
  }, [selectedId, authenticated]);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProj),
    });
    const d = await res.json();
    if (!res.ok) {
      addToast({ title: 'Create Failed', message: d.error, variant: 'error' });
      return;
    }
    addToast({ title: 'Project Created', message: d.project.name, variant: 'success' });
    setShowCreate(false);
    setNewProj({ ...newProj, name: '', description: '' });
    await loadProjects(false);
    setSelectedId(d.project.id);
  }

  async function handleDeleteProject(id: string) {
    if (!confirm('Delete this project and all linked tasks/expenses?')) return;
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (res.ok) {
      addToast({ title: 'Project Deleted', variant: 'info' });
      setSelectedId(null);
      loadProjects(false);
    }
  }

  async function updateProgress(progressPercent: number, status?: string) {
    if (!selectedId) return;
    await fetch(`/api/projects/${selectedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressPercent, ...(status ? { status } : {}) }),
    });
    loadProjects(true);
    loadDetail(selectedId);
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newTask, projectId: selectedId }),
    });
    if (res.ok) {
      setNewTask({ ...newTask, title: '' });
      loadDetail(selectedId);
      loadProjects(true);
    }
  }

  async function toggleTaskStatus(taskId: string, current: string) {
    const next = current === 'DONE' ? 'TODO' : 'DONE';
    await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: taskId, status: next }),
    });
    if (selectedId) loadDetail(selectedId);
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newExpense, amountInr: Number(newExpense.amountInr), projectId: selectedId }),
    });
    if (res.ok) {
      setNewExpense({ ...newExpense, description: '', amountInr: '' });
      loadDetail(selectedId);
      loadProjects(true);
      addToast({ title: 'Expense Recorded', variant: 'success' });
    }
  }

  async function addActivityLog(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const res = await fetch('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newLog, projectId: selectedId }),
    });
    if (res.ok) {
      setNewLog({ ...newLog, summary: '' });
      loadDetail(selectedId);
      addToast({ title: 'Daily Site Log Added', variant: 'success' });
    }
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const res = await fetch(`/api/projects/${selectedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'addMember', ...newMember }),
    });
    if (res.ok) {
      setNewMember({ memberName: '', memberEmail: '', projectRole: 'Site Engineer' });
      loadDetail(selectedId);
    }
  }

  return (
    <AppShell
      title="Construction Project Management"
      subtitle="Portfolio execution, milestones, expenses, daily site logs, and CPI risk detection"
      backgroundClass="bw-ambient-graphite bw-grid-pattern"
    >
      {!authenticated ? (
        <div className="bw-card p-8 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-[#E32636] mx-auto" />
          <h2 className="text-lg font-bold text-white">Sign in to manage private construction projects</h2>
          <p className="text-xs text-[#A5A5A5]">
            Use One-Click Demo Engineer Login in the top banner or sign in to create and track projects.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white">Active Portfolio ({projects.length} Projects)</h2>
            <button onClick={() => setShowCreate((v) => !v)} className="bw-btn-primary px-4 py-2 text-xs flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> New Project
            </button>
          </div>

          {showCreate && (
            <form onSubmit={handleCreateProject} className="bw-card p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">Create Construction Project</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  required
                  value={newProj.name}
                  onChange={(e) => setNewProj({ ...newProj, name: e.target.value })}
                  placeholder="Project Name"
                  className="bw-input text-xs"
                />
                <input
                  required
                  value={newProj.location}
                  onChange={(e) => setNewProj({ ...newProj, location: e.target.value })}
                  placeholder="Location (e.g. Kochi)"
                  className="bw-input text-xs"
                />
                <select
                  value={newProj.buildingType}
                  onChange={(e) => setNewProj({ ...newProj, buildingType: e.target.value })}
                  className="bw-input text-xs"
                >
                  <option value="RESIDENTIAL_VILLA">Residential Villa</option>
                  <option value="APARTMENT_MIDRISE">Apartment Mid-Rise</option>
                  <option value="COMMERCIAL_OFFICE">Commercial Office</option>
                  <option value="WAREHOUSE_INDUSTRIAL">Industrial / Warehouse</option>
                </select>
                <input
                  type="number"
                  min="10000"
                  value={newProj.budgetInr}
                  onChange={(e) => setNewProj({ ...newProj, budgetInr: Number(e.target.value) })}
                  placeholder="Approved Budget (INR)"
                  className="bw-input text-xs"
                />
              </div>
              <div className="grid sm:grid-cols-4 gap-3">
                <input
                  type="number"
                  value={newProj.builtUpAreaSqft}
                  onChange={(e) => setNewProj({ ...newProj, builtUpAreaSqft: Number(e.target.value) })}
                  placeholder="Built-up sq.ft"
                  className="bw-input text-xs"
                />
                <input
                  type="number"
                  value={newProj.floors}
                  onChange={(e) => setNewProj({ ...newProj, floors: Number(e.target.value) })}
                  placeholder="Floors"
                  className="bw-input text-xs"
                />
                <input
                  type="date"
                  value={newProj.startDate}
                  onChange={(e) => setNewProj({ ...newProj, startDate: e.target.value })}
                  className="bw-input text-xs"
                />
                <input
                  type="date"
                  value={newProj.targetEndDate}
                  onChange={(e) => setNewProj({ ...newProj, targetEndDate: e.target.value })}
                  className="bw-input text-xs"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bw-btn-primary px-4 py-2 text-xs">
                  Create Project
                </button>
                <button type="button" onClick={() => setShowCreate(false)} className="bw-btn-secondary px-4 py-2 text-xs">
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Project Cards List */}
            <div className="lg:col-span-4 space-y-3">
              {projects.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`bw-card p-4 cursor-pointer transition-colors ${
                    selectedId === p.id ? 'border-[#E32636]' : 'hover:border-white/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{p.name}</h3>
                      <p className="text-[11px] text-[#A5A5A5]">
                        {p.location} • {p.floors} Floors • {p.built_up_area_sqft.toLocaleString()} sq.ft
                      </p>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#E32636]/20 text-[#FF8C94] font-semibold">
                      {p.status}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="flex justify-between text-[11px] text-[#A5A5A5]">
                      <span>Progress: {p.progress_percent}%</span>
                      <span>
                        ₹{(p.spent_inr / 100000).toFixed(1)}L / ₹{(p.budget_inr / 100000).toFixed(1)}L
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#101114] overflow-hidden">
                      <div className="h-full bg-[#E32636]" style={{ width: `${p.progress_percent}%` }} />
                    </div>
                  </div>
                  {p.risk && (
                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className="text-[#A5A5A5]">CPI: {p.risk.costPerformanceIndex}</span>
                      <span className={p.risk.riskLevel === 'LOW' ? 'text-emerald-400' : 'text-amber-300'}>
                        {p.risk.riskLevel} Risk
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Project Detail Workspace */}
            <div className="lg:col-span-8 space-y-5">
              {detail ? (
                <>
                  <div className="bw-card p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold text-white">{detail.project.name}</h2>
                        <p className="text-xs text-[#A5A5A5] mt-0.5">{detail.project.description || detail.project.location}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteProject(detail.project.id)}
                        className="p-2 rounded border border-[#303238] text-[#A5A5A5] hover:text-[#E32636]"
                        aria-label="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                        <span className="text-[#A5A5A5]">Progress Control</span>
                        <div className="flex items-center gap-2 mt-1">
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={detail.project.progress_percent}
                            onChange={(e) => updateProgress(Number(e.target.value))}
                            className="flex-1 accent-[#E32636]"
                          />
                          <span className="font-bold text-white">{detail.project.progress_percent}%</span>
                        </div>
                      </div>
                      <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                        <span className="text-[#A5A5A5]">Timeline</span>
                        <p className="font-semibold text-white mt-1 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#E32636]" />
                          {detail.project.start_date || 'N/A'} → {detail.project.target_end_date || 'TBD'}
                        </p>
                      </div>
                      <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                        <span className="text-[#A5A5A5]">Status</span>
                        <select
                          value={detail.project.status}
                          onChange={(e) => updateProgress(detail.project.progress_percent, e.target.value)}
                          className="bw-input mt-1 py-1 text-xs"
                        >
                          <option value="PLANNING">PLANNING</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="ON_HOLD">ON_HOLD</option>
                          <option value="COMPLETED">COMPLETED</option>
                        </select>
                      </div>
                    </div>

                    {projects.find((x) => x.id === detail.project.id)?.risk && (
                      <div className="p-3 rounded bg-[#101114] border border-[#303238] text-xs flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#E32636] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-white">AI Risk Diagnostic:</span>{' '}
                          <span className="text-[#D4D4D8]">
                            {projects.find((x) => x.id === detail.project.id)?.risk?.scheduleRiskFlags[0]}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tabs */}
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'tasks', label: `Tasks & Milestones (${detail.tasks.length})` },
                      { id: 'expenses', label: `Expenses (${detail.expenses.length})` },
                      { id: 'logs', label: `Daily Logs (${detail.activities.length})` },
                      { id: 'team', label: `Team (${detail.members.length})` },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as typeof activeTab)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-md border ${
                          activeTab === t.id
                            ? 'bg-[#E32636] border-[#E32636] text-white'
                            : 'bg-[#191A1E] border-[#303238] text-[#A5A5A5] hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {activeTab === 'tasks' && (
                    <div className="bw-card p-5 space-y-4">
                      <form onSubmit={addTask} className="grid sm:grid-cols-5 gap-2">
                        <input
                          required
                          value={newTask.title}
                          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                          placeholder="New task or milestone..."
                          className="bw-input text-xs sm:col-span-2"
                        />
                        <input
                          value={newTask.assigneeName}
                          onChange={(e) => setNewTask({ ...newTask, assigneeName: e.target.value })}
                          placeholder="Assignee"
                          className="bw-input text-xs"
                        />
                        <input
                          type="date"
                          value={newTask.dueDate}
                          onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                          className="bw-input text-xs"
                        />
                        <button type="submit" className="bw-btn-primary py-2 text-xs">
                          Add Task
                        </button>
                      </form>
                      <div className="space-y-2">
                        {detail.tasks.map((t) => (
                          <div key={t.id} className="p-3 rounded bg-[#101114] border border-[#303238] flex items-center justify-between gap-3 text-xs">
                            <button
                              onClick={() => toggleTaskStatus(t.id, t.status)}
                              className="flex items-center gap-2.5 text-left flex-1"
                            >
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${t.status === 'DONE' ? 'text-emerald-400' : 'text-[#A5A5A5]'}`}
                              />
                              <div>
                                <p className={`font-semibold ${t.status === 'DONE' ? 'line-through text-[#A5A5A5]' : 'text-white'}`}>
                                  {t.title}
                                </p>
                                <p className="text-[11px] text-[#A5A5A5]">
                                  {t.phase} • {t.assignee_name || 'Unassigned'} • Due {t.due_date || 'TBD'}
                                </p>
                              </div>
                            </button>
                            <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-[#D4D4D8]">{t.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'expenses' && (
                    <div className="bw-card p-5 space-y-4">
                      <form onSubmit={addExpense} className="grid sm:grid-cols-5 gap-2">
                        <input
                          required
                          value={newExpense.description}
                          onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                          placeholder="Expense description"
                          className="bw-input text-xs sm:col-span-2"
                        />
                        <input
                          required
                          type="number"
                          min="1"
                          value={newExpense.amountInr}
                          onChange={(e) => setNewExpense({ ...newExpense, amountInr: e.target.value })}
                          placeholder="Amount (INR)"
                          className="bw-input text-xs"
                        />
                        <input
                          value={newExpense.vendorName}
                          onChange={(e) => setNewExpense({ ...newExpense, vendorName: e.target.value })}
                          placeholder="Vendor"
                          className="bw-input text-xs"
                        />
                        <button type="submit" className="bw-btn-primary py-2 text-xs">
                          Log Expense
                        </button>
                      </form>
                      <div className="space-y-2">
                        {detail.expenses.map((ex) => (
                          <div key={ex.id} className="p-3 rounded bg-[#101114] border border-[#303238] flex items-center justify-between text-xs">
                            <div>
                              <p className="font-semibold text-white">{ex.description}</p>
                              <p className="text-[11px] text-[#A5A5A5]">
                                {ex.category} • {ex.vendor_name} • {ex.expense_date}
                              </p>
                            </div>
                            <span className="font-bold text-[#FF8C94]">₹{ex.amount_inr.toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'logs' && (
                    <div className="bw-card p-5 space-y-4">
                      <form onSubmit={addActivityLog} className="grid sm:grid-cols-4 gap-2">
                        <input
                          required
                          value={newLog.summary}
                          onChange={(e) => setNewLog({ ...newLog, summary: e.target.value })}
                          placeholder="Daily site progress note..."
                          className="bw-input text-xs sm:col-span-2"
                        />
                        <input
                          type="number"
                          min="0"
                          value={newLog.workforceCount}
                          onChange={(e) => setNewLog({ ...newLog, workforceCount: Number(e.target.value) })}
                          placeholder="Crew count"
                          className="bw-input text-xs"
                        />
                        <button type="submit" className="bw-btn-primary py-2 text-xs">
                          Record Log
                        </button>
                      </form>
                      <div className="space-y-2">
                        {detail.activities.map((a) => (
                          <div key={a.id} className="p-3 rounded bg-[#101114] border border-[#303238] text-xs">
                            <div className="flex justify-between text-[#A5A5A5] mb-1">
                              <span>{a.activity_date}</span>
                              <span>{a.workforce_count} workers • {a.weather}</span>
                            </div>
                            <p className="text-white">{a.summary}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'team' && (
                    <div className="bw-card p-5 space-y-4">
                      <form onSubmit={addMember} className="grid sm:grid-cols-4 gap-2">
                        <input
                          required
                          value={newMember.memberName}
                          onChange={(e) => setNewMember({ ...newMember, memberName: e.target.value })}
                          placeholder="Member Name"
                          className="bw-input text-xs"
                        />
                        <input
                          required
                          type="email"
                          value={newMember.memberEmail}
                          onChange={(e) => setNewMember({ ...newMember, memberEmail: e.target.value })}
                          placeholder="Email"
                          className="bw-input text-xs"
                        />
                        <input
                          value={newMember.projectRole}
                          onChange={(e) => setNewMember({ ...newMember, projectRole: e.target.value })}
                          placeholder="Role"
                          className="bw-input text-xs"
                        />
                        <button type="submit" className="bw-btn-primary py-2 text-xs flex items-center justify-center gap-1">
                          <Users className="w-3.5 h-3.5" /> Assign
                        </button>
                      </form>
                      <div className="space-y-2">
                        {detail.members.length === 0 ? (
                          <p className="text-xs text-[#A5A5A5]">No additional team members assigned yet.</p>
                        ) : (
                          detail.members.map((m) => (
                            <div key={m.id} className="p-3 rounded bg-[#101114] border border-[#303238] flex justify-between text-xs">
                              <div>
                                <p className="font-semibold text-white">{m.member_name}</p>
                                <p className="text-[#A5A5A5]">{m.member_email}</p>
                              </div>
                              <span className="px-2 py-0.5 rounded bg-white/5 text-[#D4D4D8] h-fit">{m.project_role}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="bw-card p-8 text-center text-xs text-[#A5A5A5]">
                  Select a project from the portfolio or create a new project to view tasks, expenses, and site logs.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
