import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Check,
  Code2,
  FolderOpen,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Users,
  X
} from "lucide-react";
import { formatDateTime, formatRelativeTime, statusSlug } from "../data";
import { adminApi, getApiErrorMessage } from "../services/api";
import {
  ALL_LANGUAGES,
  languageBadges,
  languageNames,
  type AdminDashboardData,
  type AdminExecutionItem,
  type AdminUserDetails,
  type AdminUserItem,
  type ExecutionStatus,
  type Language,
  type Pagination,
  type UserProfile
} from "../types";

type Theme = "light" | "dark";

interface AdminDashboardProps {
  theme: Theme;
  toggleTheme: () => void;
  user: UserProfile;
  logout: () => void;
}

export function AdminDashboard({
  theme,
  toggleTheme,
  user,
  logout
}: AdminDashboardProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const path = useLocation().pathname;
  const active = path.includes("/users")
    ? "Users"
    : path.includes("/executions")
    ? "Executions"
    : "Overview";

  return (
    <div className="workspace-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <Link to="/admin" className="brand side-brand">
          <span className="brand-icon">
            <ShieldCheck size={19} />
          </span>
          <span>CodeSpace</span>
        </Link>
        <div className="side-caption">ADMIN CONSOLE</div>
        <nav className="side-nav">
          <NavLink
            to="/admin"
            end
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          >
            <LayoutDashboard />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/admin/users"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          >
            <Users />
            <span>Users</span>
          </NavLink>
          <NavLink
            to="/admin/executions"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          >
            <History />
            <span>Executions</span>
          </NavLink>
        </nav>

        <div className="side-bottom">
          <div className="side-caption">SWITCH VIEW</div>
          <Link to="/workspace" className="side-link">
            <Code2 />
            <span>User workspace</span>
          </Link>
          <div className="side-user">
            <div className="avatar">{(user.name[0] || "A").toUpperCase()}</div>
            <div className="user-meta">
              <b>{user.name}</b>
              <span>Administrator</span>
            </div>
            <button className="icon-btn" onClick={logout} title="Log out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        />
      )}

      <div className="workspace-main">
        <header className="workspace-top">
          <button
            className="icon-btn mobile-menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            <span>Admin</span>
            <span>/</span>
            <b>{active}</b>
          </div>
          <div className="top-actions">
            <span className="role-pill admin">Admin</span>
            <button
              className="icon-btn"
              onClick={toggleTheme}
              title="Toggle theme"
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <div className="top-avatar">{(user.name[0] || "A").toUpperCase()}</div>
          </div>
        </header>

        <div className="workspace-content">
          <Routes>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsersPage currentAdminId={user.id} />} />
            <Route path="executions" element={<AdminExecutionsPage />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function AdminLangIcon({ lang }: { lang: Language }) {
  return <span className={`lang-icon ${lang}`}>{languageBadges[lang] || lang}</span>;
}

function AdminOverview() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await adminApi.dashboard();
      setData(result);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load admin metrics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="empty-state large">
        <div className="spinner" /> Loading administrator metrics…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-stack">
        <div className="form-error">{error || "Could not load dashboard."}</div>
        <button className="btn btn-soft" onClick={load}>
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  const { stats } = data;
  const maxLangCount = Math.max(
    1,
    ...data.languageBreakdown.map((item) => item.count)
  );

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">01 / SYSTEM OVERVIEW</div>
          <h1>Admin dashboard</h1>
          <p>Monitor users, projects, and code execution activity across CodeSpace.</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {!data.executionService.configured && (
        <div className="info-banner">
          <Activity size={17} />
          <span>
            Judge0 code execution API is not configured yet. Set{" "}
            <code>JUDGE0_API_URL</code> (and <code>JUDGE0_API_KEY</code>) in{" "}
            <code>backend/.env</code> to enable live execution.
          </span>
        </div>
      )}

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total users</span>
            <span className="stat-icon">
              <Users />
            </span>
          </div>
          <strong>{stats.totalUsers}</strong>
          <small>
            {stats.activeUsers} active · {stats.newUsersLast7Days} new (7d)
          </small>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Projects & files</span>
            <span className="stat-icon">
              <FolderOpen />
            </span>
          </div>
          <strong>{stats.totalProjects}</strong>
          <small>{stats.totalCodeFiles} saved code files</small>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Executions</span>
            <span className="stat-icon">
              <Activity />
            </span>
          </div>
          <strong>{stats.totalExecutions}</strong>
          <small>
            {stats.executionsLast24h} in last 24h · {stats.successRate}% success
          </small>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent users</h2>
              <p>Latest accounts registered on the platform.</p>
            </div>
            <Link to="/admin/users" className="text-link">
              Manage users <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>USER</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th>JOINED</th>
                </tr>
              </thead>
              <tbody>
                {data.recentUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <div className="muted">{u.email}</div>
                    </td>
                    <td>
                      <span className={`role-pill ${u.role}`}>{u.role}</span>
                    </td>
                    <td>
                      <span
                        className={`status ${
                          u.isActive ? "" : "status-runtime-error"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{formatRelativeTime(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.recentUsers.length === 0 && (
              <div className="empty-state">No users found yet.</div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Language usage</h2>
              <p>Executions grouped by language.</p>
            </div>
          </div>
          {data.languageBreakdown.length === 0 ? (
            <div className="empty-state">No execution data yet.</div>
          ) : (
            <div className="breakdown-list">
              {data.languageBreakdown.map((item) => (
                <div className="breakdown-row" key={item.language}>
                  <span className="language-cell">
                    <AdminLangIcon lang={item.language} />
                    <b>{languageNames[item.language] || item.language}</b>
                  </span>
                  <div className="breakdown-bar-wrap">
                    <div
                      className="breakdown-bar"
                      style={{
                        width: `${Math.max(6, Math.round((item.count / maxLangCount) * 100))}%`
                      }}
                    />
                  </div>
                  <span className="muted">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent execution activity</h2>
            <p>Latest program runs submitted by users.</p>
          </div>
          <Link to="/admin/executions" className="text-link">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>USER</th>
                <th>PROJECT / FILE</th>
                <th>LANGUAGE</th>
                <th>STATUS</th>
                <th>TIME</th>
                <th>WHEN</th>
              </tr>
            </thead>
            <tbody>
              {data.recentExecutions.map((exec) => (
                <tr key={exec.id}>
                  <td>
                    <b>{exec.user?.name || "Unknown"}</b>
                    <div className="muted">{exec.user?.email || "—"}</div>
                  </td>
                  <td>{exec.projectName}</td>
                  <td>
                    <span className="language-cell">
                      <AdminLangIcon lang={exec.language} />
                      {languageNames[exec.language] || exec.language}
                    </span>
                  </td>
                  <td>
                    <span className={`status status-${statusSlug(exec.status)}`}>
                      {exec.status}
                    </span>
                  </td>
                  <td>{exec.time}</td>
                  <td>{formatRelativeTime(exec.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.recentExecutions.length === 0 && (
            <div className="empty-state">No executions recorded yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}

function AdminUsersPage({ currentAdminId }: { currentAdminId: string }) {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 20,
    pages: 1
  });
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"all" | "user" | "admin">("all");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUserDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.users({
        search: search.trim() || undefined,
        role: role === "all" ? undefined : role,
        status: status === "all" ? undefined : status,
        page,
        limit: 15
      });
      setUsers(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load users."));
    } finally {
      setLoading(false);
    }
  }, [search, role, status, page]);

  useEffect(() => {
    const timer = setTimeout(() => void loadUsers(), 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const openDetails = async (userId: string) => {
    setDetailsLoading(true);
    setError("");
    try {
      const details = await adminApi.userDetails(userId);
      setSelectedUser(details);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load user details."));
    } finally {
      setDetailsLoading(false);
    }
  };

  const toggleStatus = async (target: AdminUserItem) => {
    const action = target.isActive ? "deactivate" : "activate";
    if (!confirm(`Are you sure you want to ${action} ${target.email}?`)) return;
    setBusyId(target.id);
    setError("");
    try {
      const updated = await adminApi.updateUserStatus(target.id, !target.isActive);
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? { ...u, isActive: updated.isActive } : u))
      );
      if (selectedUser?.user.id === updated.id) {
        setSelectedUser({
          ...selectedUser,
          user: { ...selectedUser.user, isActive: updated.isActive }
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not update user status."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">02 / USER DIRECTORY</div>
          <h1>Registered users</h1>
          <p>Inspect user activity and manage account access.</p>
        </div>
        <button className="btn btn-ghost" onClick={loadUsers}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      <section className="panel">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email"
            />
          </div>
          <div className="filter-group">
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as "all" | "user" | "admin");
                setPage(1);
              }}
            >
              <option value="all">All roles</option>
              <option value="user">Users</option>
              <option value="admin">Admins</option>
            </select>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as "all" | "active" | "inactive");
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>USER</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>PROJECTS</th>
                <th>RUNS</th>
                <th>LAST LOGIN</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.name}</b>
                    <div className="muted">{u.email}</div>
                  </td>
                  <td>
                    <span className={`role-pill ${u.role}`}>{u.role}</span>
                  </td>
                  <td>
                    <span
                      className={`status ${
                        u.isActive ? "" : "status-runtime-error"
                      }`}
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{u.projectCount}</td>
                  <td>{u.executionCount}</td>
                  <td>{formatRelativeTime(u.lastLoginAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="mini-action"
                        onClick={() => void openDetails(u.id)}
                      >
                        Details
                      </button>
                      {u.id !== currentAdminId && (
                        <button
                          className={`mini-action ${u.isActive ? "danger" : ""}`}
                          disabled={busyId === u.id}
                          onClick={() => void toggleStatus(u)}
                        >
                          {busyId === u.id
                            ? "Saving…"
                            : u.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state">Loading users…</div>}
          {!loading && users.length === 0 && (
            <div className="empty-state">No users match your filters.</div>
          )}
        </div>

        {pagination.pages > 1 && (
          <div className="pagination-bar">
            <span className="muted">
              Page {pagination.page} of {pagination.pages} ({pagination.total} users)
            </span>
            <div className="row-actions">
              <button
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                className="btn btn-ghost btn-sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {(detailsLoading || selectedUser) && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setSelectedUser(null)}
        >
          <div
            className="modal-card modal-wide"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h2>User details</h2>
              <button
                className="icon-btn"
                onClick={() => setSelectedUser(null)}
              >
                <X size={18} />
              </button>
            </div>
            {detailsLoading && !selectedUser ? (
              <div className="empty-state">Loading details…</div>
            ) : (
              selectedUser && (
                <div className="detail-stack">
                  <div className="detail-grid">
                    <div>
                      <span className="muted">Name</span>
                      <div>
                        <b>{selectedUser.user.name}</b>
                      </div>
                    </div>
                    <div>
                      <span className="muted">Email</span>
                      <div>
                        <b>{selectedUser.user.email}</b>
                      </div>
                    </div>
                    <div>
                      <span className="muted">Role / Status</span>
                      <div className="inline-pills">
                        <span className={`role-pill ${selectedUser.user.role}`}>
                          {selectedUser.user.role}
                        </span>
                        <span
                          className={`status ${
                            selectedUser.user.isActive
                              ? ""
                              : "status-runtime-error"
                          }`}
                        >
                          {selectedUser.user.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="muted">Joined</span>
                      <div>{formatDateTime(selectedUser.user.createdAt)}</div>
                    </div>
                    <div>
                      <span className="muted">Last login</span>
                      <div>{formatDateTime(selectedUser.user.lastLoginAt)}</div>
                    </div>
                    <div>
                      <span className="muted">Activity</span>
                      <div>
                        {selectedUser.counts.projects} projects ·{" "}
                        {selectedUser.counts.codeFiles} files ·{" "}
                        {selectedUser.counts.executions} runs
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="eyebrow">RECENT PROJECTS</div>
                    {selectedUser.recentProjects.length === 0 ? (
                      <p className="muted">No projects created yet.</p>
                    ) : (
                      <div className="detail-list">
                        {selectedUser.recentProjects.map((p) => (
                          <div className="detail-list-item" key={p.id}>
                            <span className="language-cell">
                              <AdminLangIcon lang={p.language} />
                              <b>{p.name}</b>
                            </span>
                            <span className="muted">
                              {p.folder} · {formatRelativeTime(p.updatedAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="eyebrow">RECENT EXECUTIONS</div>
                    {selectedUser.recentExecutions.length === 0 ? (
                      <p className="muted">No executions yet.</p>
                    ) : (
                      <div className="detail-list">
                        {selectedUser.recentExecutions.map((e) => (
                          <div className="detail-list-item" key={e.id}>
                            <span className="language-cell">
                              <AdminLangIcon lang={e.language} />
                              <b>{e.projectName}</b>
                            </span>
                            <span className="inline-pills">
                              <span
                                className={`status status-${statusSlug(e.status)}`}
                              >
                                {e.status}
                              </span>
                              <span className="muted">{e.time}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
            <div className="modal-actions">
              <button
                className="btn btn-primary"
                onClick={() => setSelectedUser(null)}
              >
                <Check size={15} /> Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminExecutionsPage() {
  const [items, setItems] = useState<AdminExecutionItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 20,
    pages: 1
  });
  const [status, setStatus] = useState<"all" | ExecutionStatus>("all");
  const [language, setLanguage] = useState<"all" | Language>("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AdminExecutionItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.executions({
        status: status === "all" ? undefined : status,
        language: language === "all" ? undefined : language,
        page,
        limit: 20
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load executions."));
    } finally {
      setLoading(false);
    }
  }, [status, language, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">03 / EXECUTION MONITOR</div>
          <h1>Platform executions</h1>
          <p>Review execution statuses, errors, and resource metrics.</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      <section className="panel">
        <div className="toolbar">
          <div className="filter-group">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as "all" | ExecutionStatus);
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              <option value="Success">Success</option>
              <option value="Runtime error">Runtime error</option>
              <option value="Compilation error">Compilation error</option>
              <option value="Time Limit Exceeded">Time Limit Exceeded</option>
              <option value="System error">System error</option>
              <option value="Queued">Queued</option>
            </select>
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value as "all" | Language);
                setPage(1);
              }}
            >
              <option value="all">All languages</option>
              {ALL_LANGUAGES.map((l) => (
                <option value={l} key={l}>
                  {languageNames[l]}
                </option>
              ))}
            </select>
          </div>
          <span className="muted">{pagination.total} total executions</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>USER</th>
                <th>PROJECT / FILE</th>
                <th>LANGUAGE</th>
                <th>STATUS</th>
                <th>TIME</th>
                <th>MEMORY</th>
                <th>RUN AT</th>
                <th>DETAILS</th>
              </tr>
            </thead>
            <tbody>
              {items.map((exec) => (
                <tr key={exec.id}>
                  <td>
                    <b>{exec.user?.name || "Unknown"}</b>
                    <div className="muted">{exec.user?.email || "—"}</div>
                  </td>
                  <td>{exec.projectName}</td>
                  <td>
                    <span className="language-cell">
                      <AdminLangIcon lang={exec.language} />
                      {languageNames[exec.language] || exec.language}
                    </span>
                  </td>
                  <td>
                    <span className={`status status-${statusSlug(exec.status)}`}>
                      {exec.status}
                    </span>
                  </td>
                  <td>{exec.time}</td>
                  <td>{exec.memory}</td>
                  <td>{formatRelativeTime(exec.createdAt)}</td>
                  <td>
                    <button
                      className="mini-action"
                      onClick={() => setSelected(exec)}
                    >
                      Inspect ↗
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state">Loading executions…</div>}
          {!loading && items.length === 0 && (
            <div className="empty-state">No executions match your filters.</div>
          )}
        </div>

        {pagination.pages > 1 && (
          <div className="pagination-bar">
            <span className="muted">
              Page {pagination.page} of {pagination.pages}
            </span>
            <div className="row-actions">
              <button
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                className="btn btn-ghost btn-sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <div
            className="modal-card modal-wide"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h2>Execution details</h2>
              <button className="icon-btn" onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="detail-stack">
              <div className="detail-grid">
                <div>
                  <span className="muted">User</span>
                  <div>
                    <b>{selected.user?.name || "Unknown"}</b>{" "}
                    <span className="muted">{selected.user?.email}</span>
                  </div>
                </div>
                <div>
                  <span className="muted">Status</span>
                  <div>
                    <span
                      className={`status status-${statusSlug(selected.status)}`}
                    >
                      {selected.status}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="muted">Language</span>
                  <div>{selected.languageName || languageNames[selected.language]}</div>
                </div>
                <div>
                  <span className="muted">Time / Memory</span>
                  <div>
                    {selected.time} · {selected.memory}
                  </div>
                </div>
              </div>
              {selected.stdout && (
                <div>
                  <div className="eyebrow">STDOUT</div>
                  <pre className="detail-pre">{selected.stdout}</pre>
                </div>
              )}
              {(selected.compile_output || selected.stderr || selected.errorDetails) && (
                <div>
                  <div className="eyebrow">ERRORS / DIAGNOSTICS</div>
                  <pre className="detail-pre error-text">
                    {selected.compile_output ||
                      selected.stderr ||
                      selected.errorDetails}
                  </pre>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button
                className="btn btn-primary"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
