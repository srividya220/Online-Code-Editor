import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams
} from "react-router-dom";
import Editor, { type OnMount } from "@monaco-editor/react";
import {
  Activity,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Code2,
  FileCode2,
  Folder,
  FolderOpen,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  X,
  Zap
} from "lucide-react";
import { AdminDashboard } from "./components/AdminDashboard";
import { formatDateTime, formatRelativeTime, statusSlug } from "./data";
import {
  authApi,
  codeFileApi,
  executionApi,
  getApiErrorMessage,
  getStoredToken,
  projectApi,
  setStoredToken,
  setUnauthorizedHandler,
  userApi
} from "./services/api";
import {
  ALL_LANGUAGES,
  extensions,
  languageBadges,
  languageNames,
  starterCode
} from "./types";
import type {
  CodeFile,
  Language,
  Project,
  RunRecord,
  SupportedLanguageInfo,
  UserProfile
} from "./types";

type Theme = "light" | "dark";

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleAccounts {
  accounts: {
    id: {
    initialize: (config: {
      client_id: string;
      callback: (response: GoogleCredentialResponse) => void;
    }) => void;
      renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
      prompt: () => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleAccounts;
  }
}
const Icon = ({ children }: { children: ReactNode }) => (
  <span className="brand-icon">{children}</span>
);

function App() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem("codespace.theme") as Theme) || "light"
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [languages, setLanguages] = useState<SupportedLanguageInfo[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("codespace.theme", theme);
  }, [theme]);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setProjects([]);
    setRuns([]);
    setDataError("");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      navigate("/login", { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, navigate]);

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true);
    setDataError("");
    try {
      const [projRes, histRes, langRes] = await Promise.all([
        projectApi.list({ limit: 100 }),
        executionApi.history({ limit: 100 }),
        executionApi.languages().catch(() => [])
      ]);
      setProjects(projRes.items);
      setRuns(histRes.items);
      if (langRes.length > 0) setLanguages(langRes);
    } catch (err) {
      setDataError(getApiErrorMessage(err, "Failed to load workspace data."));
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setAuthReady(true);
        return;
      }
      try {
        const profile = await authApi.me();
        if (!active) return;
        setUser(profile);
        if (profile.preferences?.theme) {
          setTheme(profile.preferences.theme);
        }
        await loadWorkspaceData();
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setAuthReady(true);
      }
    }
    void restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession, loadWorkspaceData]);

  const handleAuthSuccess = async (token: string, profile: UserProfile) => {
    setStoredToken(token);
    setUser(profile);
    if (profile.preferences?.theme) {
      setTheme(profile.preferences.theme);
    }
    await loadWorkspaceData();
    if (profile.role === "admin") {
      navigate("/admin");
    } else {
      navigate("/workspace");
    }
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await authApi.logout();
      }
    } catch {
      // Stateless JWT logout still completes client-side.
    } finally {
      clearSession();
      navigate("/");
    }
  };

  const toggleTheme = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    if (user) {
      void userApi
        .updateProfile({ preferences: { theme: next } })
        .then((updated) => setUser(updated))
        .catch(() => {});
    }
  };

  const addProject = async (name: string, lang: Language, folder = "Personal") => {
    const created = await projectApi.create({
      name,
      language: lang,
      folder,
      code: starterCode[lang]
    });
    setProjects((prev) => [created, ...prev]);
    navigate(`/workspace/editor/${created.id}`);
  };

  const updateProjectInState = (p: Project) =>
    setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...p } : x)));

  const deleteProject = async (id: string) => {
    await projectApi.remove(id);
    setProjects((prev) => prev.filter((x) => x.id !== id));
  };

  const addRun = (r: RunRecord) =>
    setRuns((prev) => [r, ...prev.filter((item) => item.id !== r.id)].slice(0, 100));

  if (!authReady) {
    return (
      <div className="auth-screen">
        <div className="empty-state">
          <div className="spinner" /> Loading CodeSpace…
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Routes>
        <Route
          path="/"
          element={
            <Landing theme={theme} toggleTheme={toggleTheme} user={user} />
          }
        />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate
                to={user.role === "admin" ? "/admin" : "/workspace"}
                replace
              />
            ) : (
              <AuthPage mode="login" onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/workspace" replace />
            ) : (
              <AuthPage mode="register" onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/admin/*"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.role !== "admin" ? (
              <Navigate to="/workspace" replace />
            ) : (
              <AdminDashboard
                theme={theme}
                toggleTheme={toggleTheme}
                user={user}
                logout={logout}
              />
            )
          }
        />
        <Route
          path="/workspace/*"
          element={
            user ? (
              <Workspace
                theme={theme}
                toggleTheme={toggleTheme}
                user={user}
                onUserUpdated={setUser}
                logout={logout}
                projects={projects}
                runs={runs}
                languages={languages}
                dataLoading={dataLoading}
                dataError={dataError}
                refreshWorkspace={loadWorkspaceData}
                addProject={addProject}
                updateProject={updateProjectInState}
                deleteProject={deleteProject}
                addRun={addRun}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

function Landing({
  theme,
  toggleTheme,
  user
}: {
  theme: Theme;
  toggleTheme: () => void;
  user: UserProfile | null;
}) {
  return (
    <div className="landing">
      <header className="public-nav wrap">
        <Link to="/" className="brand">
          <Icon>
            <Code2 size={19} />
          </Icon>
          <span>CodeSpace</span>
        </Link>
        <nav>
          <a href="#features">Features</a>
          <a href="#languages">Languages</a>
          <a href="#templates">Templates</a>
        </nav>
        <div className="nav-actions">
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          {user ? (
            <Link
              className="btn btn-primary"
              to={user.role === "admin" ? "/admin" : "/workspace"}
            >
              {user.role === "admin" ? "Open admin" : "Open workspace"}{" "}
              <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link className="btn btn-ghost" to="/login">
                Login
              </Link>
              <Link className="btn btn-primary" to="/register">
                Get Started <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
      </header>
      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="pulse-dot" /> YOUR BROWSER-BASED IDE
            </div>
            <h1>
              Code. Run.
              <br />
              <em>Build.</em>
            </h1>
            <p className="hero-lead">
              A space for your next idea. Write, run, and manage your programs
              in a focused workspace that’s ready the moment you open your
              browser.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" to="/register">
                Get Started <ArrowRight size={17} />
              </Link>
              <Link className="btn btn-ghost btn-lg" to="/login">
                Login
              </Link>
            </div>
            <div className="hero-note">
              <Check size={15} /> No installs. No setup. Just code.
            </div>
          </div>
          <div className="hero-visual">
            <div className="editor-window">
              <div className="window-bar">
                <div className="traffic">
                  <i />
                  <i />
                  <i />
                </div>
                <span>data-playground.py</span>
                <span className="window-status">
                  <span /> Saved
                </span>
              </div>
              <div className="mock-code">
                <div>
                  <b>01</b>
                  <span className="code-purple">def</span>{" "}
                  <span className="code-blue">greet</span>(name):
                </div>
                <div>
                  <b>02</b> &nbsp;&nbsp;
                  <span className="code-purple">return</span>{" "}
                  <span className="code-green">{'f"Hello, ${name}!"'}</span>
                </div>
                <div>
                  <b>03</b>
                </div>
                <div>
                  <b>04</b> <span className="code-blue">print</span>(greet(
                  <span className="code-green">"developer"</span>))
                </div>
              </div>
              <div className="mock-terminal">
                <div>
                  <span>TERMINAL</span>
                  <span className="success-text">● RUN COMPLETE</span>
                </div>
                <p>
                  <span className="terminal-prompt">›</span> Hello, developer!
                </p>
              </div>
              <div className="float-chip">
                <Zap size={15} /> Ready when you are
              </div>
            </div>
          </div>
        </section>
        <section className="language-strip" id="languages">
          <div className="wrap">
            <span className="strip-label">SUPPORTED LANGUAGES</span>
            {ALL_LANGUAGES.map((l) => (
              <div className="lang-pill" key={l}>
                <span className={`lang-mark ${l}`}>{languageBadges[l]}</span>
                {languageNames[l]}
              </div>
            ))}
          </div>
        </section>
        <section className="features-section wrap" id="features">
          <div className="section-heading">
            <div className="eyebrow">02 / THE WORKSPACE</div>
            <h2>
              Everything you need
              <br />
              from first line to last run.
            </h2>
            <p>
              Everything you need for quick experiments and projects worth
              keeping.
            </p>
          </div>
          <div className="feature-grid">
            <Feature
              icon={<Code2 />}
              title="An editor built for focus"
              text="Syntax highlighting, completion, and formatting in light or dark mode."
            />
            <Feature
              icon={<Play />}
              title="Run code in seconds"
              text="Send custom input and read output or errors right below your code."
            />
            <Feature
              icon={<FolderOpen />}
              title="Pick up where you left off"
              text="Keep projects organized and revisit past runs when you need them."
            />
          </div>
        </section>
        <section className="cta-band" id="templates">
          <div className="wrap cta-inner">
            <div>
              <div className="eyebrow">YOUR NEXT IDEA STARTS HERE</div>
              <h2>
                Make room for
                <br />
                what you'll build.
              </h2>
            </div>
            <Link to="/register" className="btn btn-primary btn-lg">
              Create your workspace <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
      <footer className="public-footer wrap">
        <Link to="/" className="brand">
          <Icon>
            <Code2 size={18} />
          </Icon>
          <span>CodeSpace</span>
        </Link>
        <span>© 2026 CodeSpace. Built for curious minds.</span>
      </footer>
    </div>
  );
}

function Feature({
  icon,
  title,
  text
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <article className="feature-card">
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

function AuthPage({
  mode,
  onAuthSuccess
}: {
  mode: "login" | "register";
  onAuthSuccess: (token: string, user: UserProfile) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const register = mode === "register";

  const handleGoogleLogin = useCallback(
    async (credential: string) => {
      setError("");
      setSubmitting(true);
      try {
        const result = await authApi.googleLogin(credential);
        await onAuthSuccess(result.token, result.user);
      } catch (err) {
        setError(getApiErrorMessage(err, "Google sign-in failed. Please try again."));
      } finally {
        setSubmitting(false);
      }
    },
    [onAuthSuccess]
  );

  const googleLoginHandlerRef = useRef(handleGoogleLogin);

  useEffect(() => {
    googleLoginHandlerRef.current = handleGoogleLogin;
  }, [handleGoogleLogin]);

  useEffect(() => {
    let cancelled = false;
    let scriptElement: HTMLScriptElement | null = null;
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) return;

    const initializeGoogle = () => {
      if (cancelled || !window.google) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) {
            void googleLoginHandlerRef.current(response.credential);
          }
        }
      });

      setGoogleReady(true);
    };

    if (window.google) {
      initializeGoogle();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://accounts.google.com/gsi/client"]'
      );
      scriptElement = existingScript ?? document.createElement("script");
      scriptElement.addEventListener("load", initializeGoogle);
      if (!existingScript) {
        scriptElement.src = "https://accounts.google.com/gsi/client";
        scriptElement.async = true;
        scriptElement.defer = true;
        document.head.appendChild(scriptElement);
      }
    }

    return () => {
      cancelled = true;
      scriptElement?.removeEventListener("load", initializeGoogle);
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (register && name.trim().length < 2) {
      return setError("Please enter your full name (at least 2 characters).");
    }
    if (!email.includes("@")) {
      return setError("Enter a valid email address.");
    }
    if (password.length < 6) {
      return setError("Password must contain at least 6 characters.");
    }
    if (register && password !== confirm) {
      return setError("Passwords do not match.");
    }

    setSubmitting(true);
    try {
      const result = register
        ? await authApi.register({ name: name.trim(), email: email.trim(), password })
        : await authApi.login({ email: email.trim(), password });
      await onAuthSuccess(result.token, result.user);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          register ? "Could not create account." : "Invalid email or password."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-screen">
      <Link to="/" className="brand auth-brand">
        <Icon>
          <Code2 size={19} />
        </Icon>
        <span>CodeSpace</span>
      </Link>
      <div className="auth-card">
        <div className="auth-symbol">
          <Code2 size={23} />
        </div>
        <div className="eyebrow">{register ? "START BUILDING" : "WELCOME BACK"}</div>
        <h1>{register ? "Create your account" : "Log in to CodeSpace"}</h1>
        <p>
          {register
            ? "Set up your workspace and run your first program."
            : "Your projects, files, and recent runs are right where you left them."}
        </p>
        <button
          type="button"
          className="btn auth-google-btn"
          onClick={() => window.google?.accounts.id.prompt()}
          disabled={!googleReady || submitting}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
            width: "100%",
            minHeight: "50px",
            margin: "0 0 20px",
            padding: "12px 18px",
            border: "0",
            borderRadius: "11px",
            background: "linear-gradient(110deg, #6545e8 0%, #7657ed 100%)",
            color: "#ffffff",
            fontSize: "15px",
            fontWeight: 600,
            boxShadow: "0 8px 18px rgba(101, 69, 232, 0.18)",
            cursor: googleReady && !submitting ? "pointer" : "not-allowed",
            opacity: googleReady && !submitting ? 1 : 0.65,
            transition: "transform 160ms ease, box-shadow 160ms ease"
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.transform = "translateY(-1px)";
            event.currentTarget.style.boxShadow = "0 10px 22px rgba(101, 69, 232, 0.26)";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.transform = "translateY(0)";
            event.currentTarget.style.boxShadow = "0 8px 18px rgba(101, 69, 232, 0.18)";
          }}
        >
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.63 5.91c4.45-4.11 7.14-10.17 7.14-17.56Z" />
            <path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.98-6.19Z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.63-5.91c-2.12 1.42-4.84 2.26-8.27 2.26-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z" />
          </svg>
          Continue with Google
        </button>
        <form onSubmit={submit}>
          {register && (
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete={register ? "new-password" : "current-password"}
              required
            />
          </label>
          {register && (
            <label>
              Confirm password
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
              />
            </label>
          )}
          {!register && (
            <div className="form-between">
              <label className="check-label">
                <input type="checkbox" defaultChecked /> Keep me signed in
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
          )}
          {error && <div className="form-error">{error}</div>}
          <button
            className="btn btn-primary auth-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? register
                ? "Creating account…"
                : "Logging in…"
              : register
              ? "Create account"
              : "Log in"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
        <div className="auth-switch">
          {register ? "Already have an account?" : "New to CodeSpace?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Log in" : "Create an account"}
          </Link>
        </div>
      </div>
      <div className="auth-bottom">
        CODE SPACE / TERMINAL <span>•</span> BROWSER-BASED IDE / CODE ANYWHERE
      </div>
    </div>
  );
}

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <div className="auth-screen">
      <Link to="/" className="brand auth-brand">
        <Icon>
          <Code2 size={19} />
        </Icon>
        <span>CodeSpace</span>
      </Link>
      <div className="auth-card">
        <div className="auth-symbol">
          <CircleHelp size={23} />
        </div>
        <div className="eyebrow">ACCOUNT RECOVERY</div>
        <h1>Reset your password</h1>
        <p>
          Automated password reset emails are not enabled on this server yet.
          Contact your administrator if you need help accessing your account.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
        >
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <button className="btn btn-primary auth-submit">
            Check recovery options <ArrowRight size={16} />
          </button>
        </form>
        {submitted && (
          <div className="form-error">
            SMTP email delivery is not configured for {email}. Please reach out
            to a workspace administrator to reset access.
          </div>
        )}
        <div className="auth-switch">
          <Link to="/login">← Back to login</Link>
        </div>
      </div>
    </div>
  );
}

interface WorkspaceProps {
  theme: Theme;
  toggleTheme: () => void;
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  logout: () => void;
  projects: Project[];
  runs: RunRecord[];
  languages: SupportedLanguageInfo[];
  dataLoading: boolean;
  dataError: string;
  refreshWorkspace: () => Promise<void>;
  addProject: (name: string, lang: Language, folder?: string) => Promise<void>;
  updateProject: (p: Project) => void;
  deleteProject: (id: string) => Promise<void>;
  addRun: (r: RunRecord) => void;
}

function Workspace(props: WorkspaceProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const path = useLocation().pathname;
  const active = path.includes("/editor")
    ? "Editor"
    : path.includes("/projects")
    ? "Projects"
    : path.includes("/templates")
    ? "Templates"
    : path.includes("/history")
    ? "Execution history"
    : path.includes("/settings")
    ? "Settings"
    : "Overview";

  return (
    <div className="workspace-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <Link to="/workspace" className="brand side-brand">
          <Icon>
            <Code2 size={19} />
          </Icon>
          <span>CodeSpace</span>
        </Link>
        <div className="side-caption">WORKSPACE</div>
        <nav className="side-nav">
          <SideLink
            to="/workspace"
            icon={<LayoutDashboard />}
            label="Overview"
            exact
          />
          <SideLink to="/workspace/projects" icon={<Folder />} label="Projects" />
          <SideLink
            to="/workspace/templates"
            icon={<FileCode2 />}
            label="Templates"
          />
          <SideLink
            to="/workspace/history"
            icon={<History />}
            label="Execution history"
          />
          {props.user.role === "admin" && (
            <SideLink
              to="/admin"
              icon={<ShieldCheck />}
              label="Admin console"
            />
          )}
        </nav>
        <div className="side-bottom">
          <div className="side-caption">PREFERENCES</div>
          <SideLink
            to="/workspace/settings"
            icon={<Settings />}
            label="Settings"
          />
          <div className="side-user">
            <div className="avatar">
              {(props.user.name[0] || props.user.email[0] || "U").toUpperCase()}
            </div>
            <div className="user-meta">
              <b>{props.user.name}</b>
              <span>{props.user.role === "admin" ? "Admin" : "Developer"}</span>
            </div>
            <button className="icon-btn" onClick={props.logout} title="Log out">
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
            <span>Workspace</span>
            <span>/</span>
            <b>{active}</b>
          </div>
          <div className="top-actions">
            <button className="icon-btn" title="Help">
              <CircleHelp size={17} />
            </button>
            <button className="icon-btn" title="Notifications">
              <Bell size={17} />
            </button>
            <button
              className="icon-btn"
              onClick={props.toggleTheme}
              title="Toggle theme"
            >
              {props.theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <div className="top-avatar">
              {(props.user.name[0] || props.user.email[0] || "U").toUpperCase()}
            </div>
          </div>
        </header>
        <div className="workspace-content">
          {props.dataError && (
            <div className="form-error" style={{ marginBottom: 16 }}>
              {props.dataError}{" "}
              <button
                className="mini-action"
                onClick={() => void props.refreshWorkspace()}
              >
                Retry
              </button>
            </div>
          )}
          <Routes>
            <Route index element={<Dashboard {...props} />} />
            <Route path="projects" element={<ProjectsPage {...props} />} />
            <Route
              path="templates"
              element={<TemplatesPage addProject={props.addProject} />}
            />
            <Route path="history" element={<HistoryPage runs={props.runs} />} />
            <Route
              path="settings"
              element={
                <SettingsPage
                  theme={props.theme}
                  toggleTheme={props.toggleTheme}
                  user={props.user}
                  onUserUpdated={props.onUserUpdated}
                />
              }
            />
            <Route path="editor/:projectId" element={<EditorPage {...props} />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function SideLink({
  to,
  icon,
  label,
  exact
}: {
  to: string;
  icon: ReactNode;
  label: string;
  exact?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={exact}
      className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}

function Dashboard({
  user,
  projects,
  runs,
  dataLoading,
  addProject
}: WorkspaceProps) {
  const [showNew, setShowNew] = useState(false);
  const successful = runs.filter((r) => r.status === "Success").length;

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">01 / WORKSPACE OVERVIEW</div>
          <h1>Welcome back, {user.name.split(" ")[0]}.</h1>
          <p>Pick up a recent project or start with a fresh workspace.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>
          <Plus size={16} /> New project
        </button>
      </div>
      <div className="stat-grid">
        <Stat
          icon={<FolderOpen />}
          label="Projects"
          value={String(projects.length).padStart(2, "0")}
          foot="Saved in your workspace"
        />
        <Stat
          icon={<Activity />}
          label="Code runs"
          value={String(runs.length).padStart(2, "0")}
          foot="Recorded executions"
        />
        <Stat
          icon={<Check />}
          label="Successful"
          value={String(successful).padStart(2, "0")}
          foot="Successful runs"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent projects</h2>
              <p>Your work, right where you left it.</p>
            </div>
            <Link to="/workspace/projects" className="text-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="project-list">
            {dataLoading && projects.length === 0 ? (
              <div className="empty-state">Loading projects…</div>
            ) : projects.length ? (
              projects.slice(0, 4).map((p) => (
                <Link
                  to={`/workspace/editor/${p.id}`}
                  className="project-row"
                  key={p.id}
                >
                  <LangIcon lang={p.language} />
                  <div className="project-main">
                    <b>{p.name}</b>
                    <span>
                      {p.folder} · {languageNames[p.language]}
                    </span>
                  </div>
                  <span className="project-updated">
                    {formatRelativeTime(p.updatedAt)}
                  </span>
                  <ArrowRight size={15} />
                </Link>
              ))
            ) : (
              <div className="empty-state">
                You haven't created any projects yet. Select <b>New project</b>{" "}
                to get started.
              </div>
            )}
          </div>
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Start something new.</p>
            </div>
          </div>
          <button className="quick-action" onClick={() => setShowNew(true)}>
            <span className="quick-icon">
              <Plus />
            </span>
            <span>
              <b>Create a project</b>
              <small>Start with a blank workspace</small>
            </span>
            <ArrowRight size={15} />
          </button>
          <Link className="quick-action" to="/workspace/templates">
            <span className="quick-icon">
              <FileCode2 />
            </span>
            <span>
              <b>Browse templates</b>
              <small>Start from working code</small>
            </span>
            <ArrowRight size={15} />
          </Link>
          <Link className="quick-action" to="/workspace/editor/new">
            <span className="quick-icon">
              <Code2 />
            </span>
            <span>
              <b>Open editor</b>
              <small>Jump into the coding space</small>
            </span>
            <ArrowRight size={15} />
          </Link>
        </section>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent executions</h2>
            <p>Review past runs and their results.</p>
          </div>
          <Link to="/workspace/history" className="text-link">
            View history <ArrowRight size={14} />
          </Link>
        </div>
        <RunsTable runs={runs.slice(0, 4)} />
      </section>
      {showNew && (
        <NewProjectModal
          onClose={() => setShowNew(false)}
          onCreate={addProject}
          defaultLanguage={user.preferences?.preferredLanguage || "python"}
        />
      )}
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  foot
}: {
  icon: ReactNode;
  label: string;
  value: string;
  foot: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong>{value}</strong>
      <small>{foot}</small>
    </div>
  );
}

function LangIcon({ lang }: { lang: Language }) {
  return (
    <span className={`lang-icon ${lang}`}>
      {languageBadges[lang] || lang.toUpperCase()}
    </span>
  );
}

function ProjectsPage({
  projects,
  deleteProject,
  addProject,
  user
}: WorkspaceProps) {
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [actionError, setActionError] = useState("");
  const filtered = projects.filter((p) =>
    `${p.name} ${p.folder} ${languageNames[p.language]}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const handleDelete = async (p: Project) => {
    if (!confirm(`Delete ${p.name}? This will also remove all files in the project.`)) {
      return;
    }
    setActionError("");
    try {
      await deleteProject(p.id);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Failed to delete project."));
    }
  };

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">02 / WORKSPACE LIBRARY</div>
          <h1>Projects</h1>
          <p>Find, organize, and manage the programs in your workspace.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>
          <Plus size={16} /> New project
        </button>
      </div>
      {actionError && <div className="form-error">{actionError}</div>}
      <section className="panel">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or filenames"
            />
          </div>
          <span className="muted">{filtered.length} projects</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>PROJECT</th>
                <th>LANGUAGE</th>
                <th>FOLDER</th>
                <th>FILES</th>
                <th>LAST MODIFIED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link
                      className="table-project"
                      to={`/workspace/editor/${p.id}`}
                    >
                      <FileCode2 size={17} />
                      <b>{p.name}</b>
                    </Link>
                  </td>
                  <td>
                    <span className="language-cell">
                      <LangIcon lang={p.language} />
                      {languageNames[p.language]}
                    </span>
                  </td>
                  <td>{p.folder}</td>
                  <td>{p.fileCount ?? 1}</td>
                  <td>{formatRelativeTime(p.updatedAt)}</td>
                  <td>
                    <div className="row-actions">
                      <Link
                        to={`/workspace/editor/${p.id}`}
                        className="mini-action"
                      >
                        Open
                      </Link>
                      <button
                        className="mini-action danger"
                        onClick={() => void handleDelete(p)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="empty-state">
              {projects.length === 0
                ? "You haven't saved any projects yet. Create your first project to see it here."
                : "No projects match your search."}
            </div>
          )}
        </div>
      </section>
      {modal && (
        <NewProjectModal
          onClose={() => setModal(false)}
          onCreate={addProject}
          defaultLanguage={user.preferences?.preferredLanguage || "python"}
        />
      )}
    </div>
  );
}

function NewProjectModal({
  onClose,
  onCreate,
  defaultLanguage = "python"
}: {
  onClose: () => void;
  onCreate: (n: string, l: Language, folder?: string) => Promise<void>;
  defaultLanguage?: Language;
}) {
  const [name, setName] = useState("Untitled project");
  const [folder, setFolder] = useState("Personal");
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Project name is required.");
    setSaving(true);
    setError("");
    try {
      await onCreate(name.trim(), lang, folder.trim() || "Personal");
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create project."));
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal-card"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-head">
          <h2>Create a project</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <label>
          Project name
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label>
          Folder
          <input
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="Personal"
          />
        </label>
        <label>
          Programming language
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Language)}
          >
            {ALL_LANGUAGES.map((v) => (
              <option value={v} key={v}>
                {languageNames[v]}
              </option>
            ))}
          </select>
        </label>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create project"} <ArrowRight size={15} />
          </button>
        </div>
      </form>
    </div>
  );
}

function TemplatesPage({
  addProject
}: {
  addProject: (n: string, l: Language, folder?: string) => Promise<void>;
}) {
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState("");
  const templates: [Language, string, string, string][] = [
    [
      "python",
      "Hello, Python",
      "A tiny starter that reads your name and prints a personalized greeting.",
      "Beginner"
    ],
    [
      "java",
      "Java starter",
      "A main class ready for your first run.",
      "Beginner"
    ],
    [
      "c",
      "Memory basics",
      "A minimal program using standard I/O.",
      "Practice"
    ],
    [
      "cpp",
      "Vector toolkit",
      "A lightweight console app with iostream.",
      "Algorithms"
    ],
    [
      "javascript",
      "JavaScript starter",
      "A simple script for a first console run.",
      "Web"
    ],
    [
      "typescript",
      "TypeScript starter",
      "Typed functions ready for strict compilation and execution.",
      "Typed"
    ]
  ];

  const useTemplate = async (title: string, lang: Language) => {
    setCreating(lang);
    setError("");
    try {
      await addProject(title, lang, "Templates");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create project from template."));
      setCreating(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">03 / STARTER LIBRARY</div>
          <h1>Code templates</h1>
          <p>Skip the setup. Start with working code in your language of choice.</p>
        </div>
      </div>
      {error && <div className="form-error">{error}</div>}
      <div className="template-grid">
        {templates.map(([lang, title, desc, tag]) => (
          <article className="template-card" key={lang}>
            <div className="template-card-top">
              <LangIcon lang={lang} />
              <span className="tag">{tag}</span>
            </div>
            <h3>{title}</h3>
            <p>{desc}</p>
            <div className="template-code">
              {starterCode[lang].split("\n").slice(0, 3).join("\n")}
            </div>
            <button
              className="btn btn-soft"
              disabled={creating === lang}
              onClick={() => void useTemplate(title, lang)}
            >
              {creating === lang ? "Creating…" : "Use template"}{" "}
              <ArrowRight size={15} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

function HistoryPage({ runs }: { runs: RunRecord[] }) {
  const [status, setStatus] = useState("All statuses");
  const [language, setLanguage] = useState("All languages");
  const filtered = runs.filter(
    (r) =>
      (status === "All statuses" || r.status === status) &&
      (language === "All languages" || r.language === language)
  );
  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">04 / RUN ACTIVITY</div>
          <h1>Execution history</h1>
          <p>Review past runs, inspect failures, and reopen a project to try again.</p>
        </div>
      </div>
      <section className="panel">
        <div className="toolbar">
          <div className="filter-group">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option>All statuses</option>
              <option>Success</option>
              <option>Runtime error</option>
              <option>Compilation error</option>
              <option>Time Limit Exceeded</option>
              <option>System error</option>
              <option>Queued</option>
            </select>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option>All languages</option>
              {ALL_LANGUAGES.map((v) => (
                <option value={v} key={v}>
                  {languageNames[v]}
                </option>
              ))}
            </select>
          </div>
          <span className="muted">Showing {filtered.length} runs</span>
        </div>
        <RunsTable runs={filtered} />
      </section>
    </div>
  );
}

function RunsTable({ runs }: { runs: RunRecord[] }) {
  const [selected, setSelected] = useState<RunRecord | null>(null);
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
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
            {runs.map((r) => (
              <tr key={r.id}>
                <td>
                  <b>{r.projectName}</b>
                </td>
                <td>
                  <span className="language-cell">
                    <LangIcon lang={r.language} />
                    {languageNames[r.language]}
                  </span>
                </td>
                <td>
                  <span className={`status status-${statusSlug(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>{r.time}</td>
                <td>{r.memory || "—"}</td>
                <td>{formatRelativeTime(r.createdAt)}</td>
                <td>
                  <button
                    className="mini-action"
                    onClick={() => setSelected(r)}
                  >
                    View ↗
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {runs.length === 0 && (
          <div className="empty-state">No execution records yet.</div>
        )}
      </div>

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
                  <span className="muted">Project / File</span>
                  <div>
                    <b>{selected.projectName}</b>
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
                  <div>
                    {selected.languageName || languageNames[selected.language]}
                  </div>
                </div>
                <div>
                  <span className="muted">Time / Memory</span>
                  <div>
                    {selected.time} · {selected.memory || "—"}
                  </div>
                </div>
                <div>
                  <span className="muted">Executed at</span>
                  <div>{formatDateTime(selected.createdAt)}</div>
                </div>
              </div>
              {selected.sourceCode && (
                <div>
                  <div className="eyebrow">SUBMITTED CODE</div>
                  <pre className="detail-pre">{selected.sourceCode}</pre>
                </div>
              )}
              {selected.stdin && (
                <div>
                  <div className="eyebrow">STDIN</div>
                  <pre className="detail-pre">{selected.stdin}</pre>
                </div>
              )}
              <div>
                <div className="eyebrow">OUTPUT</div>
                <pre className="detail-pre">
                  {selected.stdout || "No standard output."}
                </pre>
              </div>
              {(selected.compile_output ||
                selected.stderr ||
                selected.errorDetails) && (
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
    </>
  );
}

function SettingsPage({
  theme,
  toggleTheme,
  user,
  onUserUpdated
}: {
  theme: Theme;
  toggleTheme: () => void;
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}) {
  const [name, setName] = useState(user.name);
  const [auto, setAuto] = useState(user.preferences?.autocomplete ?? true);
  const [font, setFont] = useState(
    String(user.preferences?.editorFontSize ?? 14)
  );
  const [preferredLang, setPreferredLang] = useState<Language>(
    user.preferences?.preferredLanguage || "python"
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setName(user.name);
    setAuto(user.preferences?.autocomplete ?? true);
    setFont(String(user.preferences?.editorFontSize ?? 14));
    setPreferredLang(user.preferences?.preferredLanguage || "python");
  }, [user]);

  const saveProfile = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updated = await userApi.updateProfile({
        name: name.trim(),
        preferences: {
          theme,
          autocomplete: auto,
          editorFontSize: Number(font) || 14,
          preferredLanguage: preferredLang
        }
      });
      onUserUpdated(updated);
      setMessage("Profile and preferences saved to your account.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">WORKSPACE PREFERENCES</div>
          <h1>Settings</h1>
          <p>Manage your account profile and customize the editor experience.</p>
        </div>
        <button
          className="btn btn-primary"
          disabled={saving}
          onClick={() => void saveProfile()}
        >
          <Check size={15} /> {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      {message && <div className="form-success">{message}</div>}
      {error && <div className="form-error">{error}</div>}

      <section className="panel settings-panel">
        <div className="settings-row">
          <div>
            <b>Display name</b>
            <p>Shown across your workspace and profile.</p>
          </div>
          <input
            className="settings-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
          />
        </div>
        <div className="settings-row">
          <div>
            <b>Email address</b>
            <p>Account login email (role: {user.role}).</p>
          </div>
          <span className="muted">{user.email}</span>
        </div>
        <div className="settings-row">
          <div>
            <b>Default language</b>
            <p>Pre-selected language when creating a new project.</p>
          </div>
          <select
            value={preferredLang}
            onChange={(e) => setPreferredLang(e.target.value as Language)}
          >
            {ALL_LANGUAGES.map((l) => (
              <option value={l} key={l}>
                {languageNames[l]}
              </option>
            ))}
          </select>
        </div>
        <div className="settings-row">
          <div>
            <b>Appearance</b>
            <p>Choose a light or dark workspace.</p>
          </div>
          <button className="btn btn-soft" onClick={toggleTheme}>
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />} Switch
            to {theme === "light" ? "dark" : "light"}
          </button>
        </div>
        <div className="settings-row">
          <div>
            <b>Autocomplete</b>
            <p>Show code completion suggestions in the editor.</p>
          </div>
          <button
            className={`switch ${auto ? "on" : ""}`}
            onClick={() => setAuto((v) => !v)}
            aria-label="Toggle autocomplete"
          >
            <span />
          </button>
        </div>
        <div className="settings-row">
          <div>
            <b>Editor font size</b>
            <p>Set the code editor text size.</p>
          </div>
          <select value={font} onChange={(e) => setFont(e.target.value)}>
            <option value="12">12 px</option>
            <option value="13">13 px</option>
            <option value="14">14 px</option>
            <option value="15">15 px</option>
            <option value="16">16 px</option>
            <option value="18">18 px</option>
          </select>
        </div>
      </section>
    </div>
  );
}

function EditorPage(props: WorkspaceProps) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const isQuickEditor = projectId === "new";
  const initialProject = props.projects.find((p) => p.id === projectId) || null;

  const [project, setProject] = useState<Project | null>(initialProject);
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [loadingProject, setLoadingProject] = useState(!isQuickEditor);
  const [notFound, setNotFound] = useState(false);

  const [code, setCode] = useState(
    initialProject?.code ||
      starterCode[props.user.preferences?.preferredLanguage || "python"]
  );
  const [lang, setLang] = useState<Language>(
    initialProject?.language ||
      props.user.preferences?.preferredLanguage ||
      "python"
  );
  const [fileName, setFileName] = useState(initialProject?.name || "main");
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("Run your program to see output here.");
  const [errorOutput, setErrorOutput] = useState("");
  const [lastMeta, setLastMeta] = useState<{ time?: string; memory?: string }>(
    {}
  );
  const [runStatus, setRunStatus] = useState<
    "idle" | "running" | "success" | "error"
  >("idle");
  const [activeTab, setActiveTab] = useState<"output" | "input" | "errors">(
    "output"
  );
  const [auto, setAuto] = useState(
    props.user.preferences?.autocomplete ?? true
  );
  const fontSize = props.user.preferences?.editorFontSize ?? 14;

  const [showRename, setShowRename] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [newFileLang, setNewFileLang] = useState<Language>(lang);
  const [fileActionError, setFileActionError] = useState("");

  useEffect(() => {
    let active = true;
    if (isQuickEditor || !projectId) {
      setProject(null);
      setFiles([]);
      setActiveFileId(null);
      setLoadingProject(false);
      setNotFound(false);
      setIsDirty(false);
      return;
    }

    setLoadingProject(true);
    setNotFound(false);
    projectApi
      .getById(projectId)
      .then((loaded) => {
        if (!active) return;
        setProject(loaded);
        setFileName(loaded.name);
        const loadedFiles = loaded.files || [];
        setFiles(loadedFiles);
        const entry =
          loadedFiles.find((f) => f.isEntry) || loadedFiles[0] || null;
        if (entry) {
          setActiveFileId(entry.id);
          setCode(entry.content);
          setLang(entry.language);
        } else {
          setActiveFileId(null);
          setCode(loaded.code || starterCode[loaded.language]);
          setLang(loaded.language);
        }
        setIsDirty(false);
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoadingProject(false);
      });

    return () => {
      active = false;
    };
  }, [projectId, isQuickEditor]);

  const activeFile = files.find((f) => f.id === activeFileId) || null;
  const fileExt = extensions[lang];

  const getLanguageOptionLabel = (l: Language) => {
    const info = props.languages.find((item) => item.key === l);
    return info?.verified ? info.judge0Name : languageNames[l];
  };

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  const switchFile = (target: CodeFile) => {
    if (target.id === activeFileId) return;
    if (
      isDirty &&
      !confirm("You have unsaved changes. Switch files without saving?")
    ) {
      return;
    }
    setActiveFileId(target.id);
    setCode(target.content);
    setLang(target.language);
    setIsDirty(false);
  };

  const save = async () => {
    if (isQuickEditor) {
      // Save quick scratchpad as a new project
      setSaving(true);
      try {
        const created = await projectApi.create({
          name: fileName.trim() || "Scratchpad",
          language: lang,
          code
        });
        props.updateProject(created);
        setOutput("✓ Saved as a new project in your workspace.");
        setIsDirty(false);
        navigate(`/workspace/editor/${created.id}`, { replace: true });
      } catch (err) {
        setErrorOutput(getApiErrorMessage(err, "Failed to save project."));
        setActiveTab("errors");
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!project) return;
    setSaving(true);
    try {
      const updatedProject = await projectApi.update(project.id, {
        name: fileName.trim() || project.name,
        language: lang
      });
      setProject((prev) => (prev ? { ...prev, ...updatedProject } : prev));
      props.updateProject({
        ...updatedProject,
        code,
        fileCount: files.length || 1
      });

      if (activeFile) {
        const updatedFile = await codeFileApi.update(activeFile.id, {
          content: code,
          language: lang
        });
        setFiles((prev) =>
          prev.map((f) => (f.id === updatedFile.id ? updatedFile : f))
        );
      } else {
        const createdFile = await codeFileApi.create({
          projectId: project.id,
          name: `main.${fileExt}`,
          language: lang,
          content: code,
          isEntry: true
        });
        setFiles([createdFile]);
        setActiveFileId(createdFile.id);
      }

      setIsDirty(false);
      setOutput("✓ Changes saved to MongoDB.");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to save changes.");
      setErrorOutput(msg);
      setActiveTab("errors");
    } finally {
      setSaving(false);
    }
  };

  const handleRenameProject = async () => {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    setFileName(trimmed);
    setShowRename(false);
    if (project) {
      try {
        const updated = await projectApi.update(project.id, { name: trimmed });
        setProject((prev) => (prev ? { ...prev, ...updated } : prev));
        props.updateProject({ ...updated, code, fileCount: files.length });
      } catch (err) {
        setErrorOutput(getApiErrorMessage(err, "Failed to rename project."));
        setActiveTab("errors");
      }
    }
  };

  const handleCreateFile = async (e: FormEvent) => {
    e.preventDefault();
    if (!project) {
      setFileActionError("Save this workspace as a project first to add files.");
      return;
    }
    const cleanName = newFileName.trim();
    if (!cleanName) return setFileActionError("Enter a file name.");
    const finalName = cleanName.includes(".")
      ? cleanName
      : `${cleanName}.${extensions[newFileLang]}`;

    setFileActionError("");
    try {
      const created = await codeFileApi.create({
        projectId: project.id,
        name: finalName,
        language: newFileLang,
        content: starterCode[newFileLang]
      });
      setFiles((prev) => [...prev, created]);
      setActiveFileId(created.id);
      setCode(created.content);
      setLang(created.language);
      setIsDirty(false);
      setShowNewFile(false);
      setNewFileName("");
      props.updateProject({ ...project, fileCount: files.length + 1 });
    } catch (err) {
      setFileActionError(getApiErrorMessage(err, "Failed to create file."));
    }
  };

  const handleDeleteFile = async (target: CodeFile) => {
    if (files.length <= 1) {
      return alert("A project must contain at least one file.");
    }
    if (!confirm(`Delete ${target.name}?`)) return;
    try {
      await codeFileApi.remove(target.id);
      const remaining = files.filter((f) => f.id !== target.id);
      setFiles(remaining);
      if (activeFileId === target.id && remaining[0]) {
        setActiveFileId(remaining[0].id);
        setCode(remaining[0].content);
        setLang(remaining[0].language);
        setIsDirty(false);
      }
      if (project) {
        props.updateProject({ ...project, fileCount: remaining.length });
      }
    } catch (err) {
      setErrorOutput(getApiErrorMessage(err, "Failed to delete file."));
      setActiveTab("errors");
    }
  };

  const run = async () => {
    if (!code.trim()) {
      setRunStatus("error");
      setErrorOutput("Cannot execute empty code.");
      setActiveTab("errors");
      return;
    }

    setRunStatus("running");
    setActiveTab("output");
    setOutput("Submitting code to the execution service…");
    setErrorOutput("");
    setLastMeta({});
    try {
      const result = await executionApi.run({
        language: lang,
        code,
        stdin,
        projectId: project?.id || null,
        codeFileId: activeFile?.id || null,
        projectName: activeFile?.name || fileName
      });

      const failed = result.status !== "Success";
      const errText = [
        result.compile_output,
        result.stderr,
        failed && !result.compile_output && !result.stderr
          ? result.errorDetails || result.statusDescription
          : ""
      ]
        .filter((s) => s && s.trim().length > 0)
        .join("\n");

      setOutput(
        result.stdout ||
          (failed
            ? "Execution finished with errors. Check the Errors tab for details."
            : "Execution completed with no output.")
      );
      setErrorOutput(errText);
      setLastMeta({ time: result.time, memory: result.memory });
      setRunStatus(failed ? "error" : "success");
      if (failed && errText) setActiveTab("errors");
      props.addRun(result);
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Could not connect to the execution API. Verify backend/.env Judge0 configuration."
      );
      setOutput("");
      setErrorOutput(message);
      setRunStatus("error");
      setActiveTab("errors");
    }
  };

  const formatCode = () => {
    const editor = editorRef.current;
    if (editor) {
      const action = editor.getAction("editor.action.formatDocument");
      if (action) {
        void action.run();
        return;
      }
    }
    setOutput("Format Document shortcut: Shift + Alt + F");
  };

  const download = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile?.name || `${fileName}.${fileExt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setOutput("✓ Editor URL copied to clipboard.");
    } catch {
      alert("Copy this URL from your browser address bar.");
    }
  };

  const handleLanguageChange = (nextLang: Language) => {
    const isStarter = Object.values(starterCode).some(
      (s) => s.trim() === code.trim()
    );
    setLang(nextLang);
    if (!code.trim() || isStarter) {
      setCode(starterCode[nextLang]);
    }
    setIsDirty(true);
  };

  if (loadingProject) {
    return (
      <div className="empty-state large">
        <div className="spinner" /> Loading project…
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="empty-state large">
        <h2>Project not found</h2>
        <Link to="/workspace/projects" className="text-link">
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="editor-page">
      <div className="editor-toolbar">
        <div className="editor-project-title">
          <button
            className="icon-btn"
            onClick={() => navigate("/workspace/projects")}
          >
            <ArrowLeft size={17} />
          </button>
          <div>
            <div className="eyebrow">WORKSPACE / EDITOR</div>
            <button
              className="editable-title"
              onClick={() => {
                setRenameValue(fileName);
                setShowRename(true);
              }}
            >
              {fileName} <span>⌄</span>
            </button>
          </div>
        </div>
        <div className="editor-actions">
          <select
            className="language-select"
            value={lang}
            onChange={(e) => handleLanguageChange(e.target.value as Language)}
          >
            {ALL_LANGUAGES.map((v) => (
              <option key={v} value={v}>
                {getLanguageOptionLabel(v)}
              </option>
            ))}
          </select>
          <button className="btn btn-ghost btn-sm" onClick={formatCode}>
            <Sparkles size={14} /> Format
          </button>
          <button
            className={`btn btn-ghost btn-sm ${auto ? "selected" : ""}`}
            onClick={() => setAuto((v) => !v)}
          >
            Autocomplete {auto ? "on" : "off"}
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => void save()}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={download}>
            <ArrowDownToLine size={14} /> Download
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => void share()}>
            <Share2 size={14} /> Share
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => void run()}
            disabled={runStatus === "running"}
          >
            <Play size={14} fill="currentColor" />{" "}
            {runStatus === "running" ? "Running…" : "Run Code"}
          </button>
        </div>
      </div>

      <div className="editor-layout">
        <aside className="file-explorer">
          <div className="explorer-heading">
            EXPLORER <MoreHorizontal size={16} />
          </div>
          <div className="explorer-section">
            <ChevronDown size={14} /> {fileName.toUpperCase()}
          </div>
          {files.length > 0 ? (
            files.map((f) => (
              <div
                key={f.id}
                className={`explorer-file ${
                  f.id === activeFileId ? "active" : ""
                }`}
                onClick={() => switchFile(f)}
                role="button"
                tabIndex={0}
              >
                <FileCode2 size={15} />
                <span className="explorer-name">{f.name}</span>
                {files.length > 1 && (
                  <button
                    className="explorer-del"
                    title={`Delete ${f.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteFile(f);
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="explorer-file active">
              <FileCode2 size={15} />
              <span className="explorer-name">
                {fileName}.{fileExt}
              </span>
            </div>
          )}
          <button
            className="explorer-add"
            onClick={() => {
              setNewFileLang(lang);
              setFileActionError("");
              setShowNewFile(true);
            }}
          >
            <Plus size={14} /> New file
          </button>
        </aside>

        <div className="editor-center">
          <div className="editor-tabs">
            {files.length > 0 ? (
              files.map((f) => (
                <span
                  key={f.id}
                  className={f.id === activeFileId ? "active" : ""}
                  onClick={() => switchFile(f)}
                >
                  <FileCode2 size={14} />
                  {f.name}
                </span>
              ))
            ) : (
              <span className="active">
                <FileCode2 size={14} />
                {fileName}.{fileExt}
              </span>
            )}
            <span className={`editor-saved ${isDirty ? "unsaved" : ""}`}>
              {isDirty ? (
                <>● Unsaved</>
              ) : (
                <>
                  <Check size={13} /> Saved
                </>
              )}
            </span>
          </div>
          <div className="monaco-wrap">
            <Editor
              height="100%"
              language={lang}
              value={code}
              onMount={handleMount}
              onChange={(v) => {
                setCode(v || "");
                setIsDirty(true);
              }}
              theme={
                document.documentElement.dataset.theme === "dark"
                  ? "vs-dark"
                  : "light"
              }
              options={{
                fontSize,
                minimap: { enabled: false },
                wordWrap: "on",
                automaticLayout: true,
                tabSize: 4,
                scrollBeyondLastLine: false,
                readOnly: false,
                quickSuggestions: auto,
                suggestOnTriggerCharacters: auto,
                formatOnPaste: true,
                formatOnType: true,
                renderLineHighlight: "all",
                padding: { top: 16 }
              }}
            />
          </div>
          <div className="editor-status">
            <span>
              ● {runStatus === "running" ? "Running…" : "Ready"} ·{" "}
              {languageNames[lang]}
              {lastMeta.time && lastMeta.time !== "—"
                ? ` · ${lastMeta.time}`
                : ""}
              {lastMeta.memory && lastMeta.memory !== "—"
                ? ` · ${lastMeta.memory}`
                : ""}
            </span>
            <span>Spaces: 4 &nbsp; UTF-8 &nbsp; {languageNames[lang]}</span>
          </div>
        </div>
      </div>

      <section className="console-panel">
        <div className="console-top">
          <div className="console-tabs">
            <button
              className={activeTab === "output" ? "active" : ""}
              onClick={() => setActiveTab("output")}
            >
              Output
            </button>
            <button
              className={activeTab === "input" ? "active" : ""}
              onClick={() => setActiveTab("input")}
            >
              Custom input
            </button>
            <button
              className={activeTab === "errors" ? "active" : ""}
              onClick={() => setActiveTab("errors")}
            >
              Errors{errorOutput ? " •" : ""}
            </button>
          </div>
          <button
            className="mini-action"
            onClick={() => {
              setOutput("");
              setErrorOutput("");
            }}
          >
            Clear output
          </button>
        </div>
        {activeTab === "input" ? (
          <textarea
            className="stdin-input"
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="Enter program input here…"
          />
        ) : (
          <div className="console-output">
            <div className="console-label">
              {activeTab === "errors"
                ? "STDERR / COMPILATION ERRORS"
                : "STDOUT / RUN OUTPUT"}
              <span
                className={
                  runStatus === "success"
                    ? "success-text"
                    : runStatus === "error"
                    ? "error-text"
                    : ""
                }
              >
                {runStatus === "running"
                  ? "● RUNNING"
                  : runStatus === "success"
                  ? "✓ SUCCESS"
                  : runStatus === "error"
                  ? "● ERROR"
                  : ""}
              </span>
            </div>
            <pre className={activeTab === "errors" && errorOutput ? "error-text" : ""}>
              {activeTab === "errors"
                ? errorOutput || "No errors reported."
                : output}
            </pre>
          </div>
        )}
      </section>

      {showRename && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setShowRename(false)}
        >
          <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Rename project</h2>
              <button
                className="icon-btn"
                onClick={() => setShowRename(false)}
              >
                <X size={18} />
              </button>
            </div>
            <label>
              Name
              <input
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
              />
            </label>
            <div className="modal-actions">
              <button
                className="btn btn-ghost"
                onClick={() => setShowRename(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => void handleRenameProject()}
              >
                Save name
              </button>
            </div>
          </div>
        </div>
      )}

      {showNewFile && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setShowNewFile(false)}
        >
          <form
            className="modal-card"
            onMouseDown={(e) => e.stopPropagation()}
            onSubmit={handleCreateFile}
          >
            <div className="modal-head">
              <h2>Create new file</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowNewFile(false)}
              >
                <X size={18} />
              </button>
            </div>
            <label>
              File name
              <input
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder={`helper.${extensions[newFileLang]}`}
                required
              />
            </label>
            <label>
              Language
              <select
                value={newFileLang}
                onChange={(e) => setNewFileLang(e.target.value as Language)}
              >
                {ALL_LANGUAGES.map((l) => (
                  <option value={l} key={l}>
                    {languageNames[l]}
                  </option>
                ))}
              </select>
            </label>
            {fileActionError && (
              <div className="form-error">{fileActionError}</div>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowNewFile(false)}
              >
                Cancel
              </button>
              <button className="btn btn-primary" type="submit">
                Create file
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
