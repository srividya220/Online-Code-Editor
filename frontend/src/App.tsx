import { useEffect, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, Bell, Check, ChevronDown, CircleHelp,
  Clock3, Code2, Command, Copy, FileCode2, FilePlus2, Folder, FolderOpen, History,
  Home, LayoutDashboard, LogOut, Menu, Moon, MoreHorizontal, Play, Plus, Search,
  Settings, Share2, Sparkles, Sun, Trash2, X, Zap
} from "lucide-react";
import { createProject, getProjects, getRuns, saveProjects, saveRuns } from "./data";
import { executeCode } from "./services/api";
import { extensions, languageNames, starterCode } from "./types";
import type { Language, Project, RunRecord } from "./types";

type Theme = "light" | "dark";
const Icon = ({ children }: { children: ReactNode }) => <span className="brand-icon">{children}</span>;

function App() {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("codespace.theme") as Theme) || "light");
  const [user, setUser] = useState(() => localStorage.getItem("codespace.user") || "");
  const [projects, setProjects] = useState<Project[]>(getProjects);
  const [runs, setRuns] = useState<RunRecord[]>(getRuns);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("codespace.theme", theme); }, [theme]);
  useEffect(() => { saveProjects(projects); }, [projects]);
  useEffect(() => { saveRuns(runs); }, [runs]);
  const login = (email: string) => { setUser(email); localStorage.setItem("codespace.user", email); navigate("/workspace"); };
  const logout = () => { setUser(""); localStorage.removeItem("codespace.user"); navigate("/"); };
  const toggleTheme = () => setTheme(t => t === "light" ? "dark" : "light");
  const addProject = (name: string, lang: Language) => {
    const p = createProject(name, lang); setProjects(prev => [p, ...prev]); navigate(`/workspace/editor/${p.id}`);
  };
  const updateProject = (p: Project) => setProjects(prev => prev.map(x => x.id === p.id ? p : x));
  const deleteProject = (id: string) => setProjects(prev => prev.filter(x => x.id !== id));
  const addRun = (r: RunRecord) => setRuns(prev => [r, ...prev].slice(0, 100));
  const protectedPage = location.pathname.startsWith("/workspace");
  return <div className="app-shell">
    <Routes>
      <Route path="/" element={<Landing theme={theme} toggleTheme={toggleTheme} user={user} />} />
      <Route path="/login" element={<AuthPage mode="login" onLogin={login} />} />
      <Route path="/register" element={<AuthPage mode="register" onLogin={login} />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/workspace/*" element={user ? <Workspace theme={theme} toggleTheme={toggleTheme} user={user} logout={logout} projects={projects} runs={runs} addProject={addProject} updateProject={updateProject} deleteProject={deleteProject} addRun={addRun} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </div>;
}

function Landing({ theme, toggleTheme, user }: { theme: Theme; toggleTheme: () => void; user: string }) {
  return <div className="landing">
    <header className="public-nav wrap">
      <Link to="/" className="brand"><Icon><Code2 size={19}/></Icon><span>CodeSpace</span></Link>
      <nav><a href="#features">Features</a><a href="#languages">Languages</a><a href="#templates">Templates</a></nav>
      <div className="nav-actions">
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}</button>
        {user ? <Link className="btn btn-primary" to="/workspace">Open workspace <ArrowRight size={15}/></Link> : <><Link className="btn btn-ghost" to="/login">Login</Link><Link className="btn btn-primary" to="/register">Get Started <ArrowRight size={15}/></Link></>}
      </div>
    </header>
    <main>
      <section className="hero wrap">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot"/> YOUR BROWSER-BASED IDE</div>
          <h1>Code. Run.<br/><em>Build.</em></h1>
          <p className="hero-lead">A space for your next idea. Write, run, and manage your programs in a focused workspace that’s ready the moment you open your browser.</p>
          <div className="hero-actions"><Link className="btn btn-primary btn-lg" to="/register">Get Started <ArrowRight size={17}/></Link><Link className="btn btn-ghost btn-lg" to="/login">Login</Link></div>
          <div className="hero-note"><Check size={15}/> No installs. No setup. Just code.</div>
        </div>
        <div className="hero-visual">
          <div className="editor-window">
            <div className="window-bar"><div className="traffic"><i/><i/><i/></div><span>data-playground.py</span><span className="window-status"><span/> Saved</span></div>
            <div className="mock-code">
              <div><b>01</b><span className="code-purple">def</span> <span className="code-blue">greet</span>(name):</div>
              <div><b>02</b> &nbsp;&nbsp;<span className="code-purple">return</span> <span className="code-green">{'f"Hello, ${name}!"'}</span></div>
              <div><b>03</b></div>
              <div><b>04</b> <span className="code-blue">print</span>(greet(<span className="code-green">"developer"</span>))</div>
            </div>
            <div className="mock-terminal"><div><span>TERMINAL</span><span className="success-text">● RUN COMPLETE</span></div><p><span className="terminal-prompt">›</span> Hello, developer!</p></div>
            <div className="float-chip"><Zap size={15}/> Ready when you are</div>
          </div>
        </div>
      </section>
      <section className="language-strip" id="languages"><div className="wrap"><span className="strip-label">SUPPORTED LANGUAGES</span>{(["python","java","c","cpp","javascript"] as Language[]).map(l => <div className="lang-pill" key={l}><span className={`lang-mark ${l}`}>{l === "javascript" ? "JS" : l === "python" ? "Py" : l === "java" ? "Jv" : l.toUpperCase()}</span>{languageNames[l]}</div>)}</div></section>
      <section className="features-section wrap" id="features">
        <div className="section-heading"><div className="eyebrow">02 / THE WORKSPACE</div><h2>Everything you need<br/>from first line to last run.</h2><p>Everything you need for quick experiments and projects worth keeping.</p></div>
        <div className="feature-grid">
          <Feature icon={<Code2/>} title="An editor built for focus" text="Syntax highlighting, completion, and formatting in light or dark mode."/>
          <Feature icon={<Play/>} title="Run code in seconds" text="Send custom input and read output or errors right below your code."/>
          <Feature icon={<FolderOpen/>} title="Pick up where you left off" text="Keep projects organized and revisit past runs when you need them."/>
        </div>
      </section>
      <section className="cta-band"><div className="wrap cta-inner"><div><div className="eyebrow">YOUR NEXT IDEA STARTS HERE</div><h2>Make room for<br/>what you'll build.</h2></div><Link to="/register" className="btn btn-primary btn-lg">Create your workspace <ArrowRight size={17}/></Link></div></section>
    </main>
    <footer className="public-footer wrap"><Link to="/" className="brand"><Icon><Code2 size={18}/></Icon><span>CodeSpace</span></Link><span>© 2026 CodeSpace. Built for curious minds.</span></footer>
  </div>;
}
function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <article className="feature-card"><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{text}</p></article>;
}
function AuthPage({ mode, onLogin }: { mode: "login" | "register"; onLogin: (email: string) => void }) {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [error, setError] = useState("");
  const register = mode === "register";
  const submit = (e: FormEvent) => {
    e.preventDefault(); setError("");
    if (!email.includes("@")) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must contain at least 6 characters.");
    if (register && password !== confirm) return setError("Passwords do not match.");
    // Local demo sign-in only. Replace with your backend authentication endpoint.
    onLogin(email);
  };
  return <div className="auth-screen"><Link to="/" className="brand auth-brand"><Icon><Code2 size={19}/></Icon><span>CodeSpace</span></Link><div className="auth-card"><div className="auth-symbol"><Code2 size={23}/></div><div className="eyebrow">{register ? "START BUILDING" : "WELCOME BACK"}</div><h1>{register ? "Create your account" : "Log in to CodeSpace"}</h1><p>{register ? "Set up your workspace and run your first program." : "Your projects, files, and recent runs are right where you left them."}</p>
    <form onSubmit={submit}>{register && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" required/></label>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required/></label>{register && <label>Confirm password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Re-enter your password" required/></label>}{!register && <div className="form-between"><label className="check-label"><input type="checkbox"/> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>}{error && <div className="form-error">{error}</div>}<button className="btn btn-primary auth-submit" type="submit">{register ? "Create account" : "Log in"} <ArrowRight size={16}/></button></form>
    <div className="auth-switch">{register ? "Already have an account?" : "New to CodeSpace?"} <Link to={register ? "/login" : "/register"}>{register ? "Log in" : "Create an account"}</Link></div><div className="demo-note">Demo frontend: authentication is stored locally until the backend is connected.</div></div><div className="auth-bottom">CODE SPACE / TERMINAL <span>•</span> BROWSER-BASED IDE / CODE ANYWHERE</div></div>;
}
function ForgotPassword() { const [email,setEmail]=useState(""); const [sent,setSent]=useState(false); return <div className="auth-screen"><Link to="/" className="brand auth-brand"><Icon><Code2 size={19}/></Icon><span>CodeSpace</span></Link><div className="auth-card"><div className="auth-symbol"><CircleHelp size={23}/></div><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Reset your password</h1><p>Enter your email address. Password reset emails will be enabled when authentication is connected.</p><form onSubmit={e=>{e.preventDefault();setSent(true);}}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label><button className="btn btn-primary auth-submit">Continue <ArrowRight size={16}/></button></form>{sent && <div className="form-success">Request captured for {email}. Connect the backend to send a reset email.</div>}<div className="auth-switch"><Link to="/login">← Back to login</Link></div></div></div>; }

function Workspace(props: {
  theme: Theme; toggleTheme: () => void; user: string; logout: () => void;
  projects: Project[]; runs: RunRecord[]; addProject: (name: string, lang: Language) => void;
  updateProject: (p: Project) => void; deleteProject: (id: string) => void; addRun: (r: RunRecord) => void;
}) {
  const [mobileOpen,setMobileOpen]=useState(false);
  const path=useLocation().pathname;
  const active = path.includes("/editor") ? "Editor" : path.includes("/projects") ? "Projects" : path.includes("/templates") ? "Templates" : path.includes("/history") ? "Execution history" : path.includes("/settings") ? "Settings" : "Overview";
  return <div className="workspace-shell">
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}><Link to="/workspace" className="brand side-brand"><Icon><Code2 size={19}/></Icon><span>CodeSpace</span></Link><div className="side-caption">WORKSPACE</div><nav className="side-nav">
      <SideLink to="/workspace" icon={<LayoutDashboard/>} label="Overview" exact/>
      <SideLink to="/workspace/projects" icon={<Folder/>} label="Projects"/>
      <SideLink to="/workspace/templates" icon={<FileCode2/>} label="Templates"/>
      <SideLink to="/workspace/history" icon={<History/>} label="Execution history"/>
    </nav><div className="side-bottom"><div className="side-caption">PREFERENCES</div><SideLink to="/workspace/settings" icon={<Settings/>} label="Settings"/><div className="side-user"><div className="avatar">{(props.user[0]||"A").toUpperCase()}</div><div className="user-meta"><b>{props.user.split("@")[0]}</b><span>Developer</span></div><button className="icon-btn" onClick={props.logout} title="Log out"><LogOut size={16}/></button></div></div></aside>
    {mobileOpen && <button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
    <div className="workspace-main"><header className="workspace-top"><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(v=>!v)}><Menu size={19}/></button><div className="breadcrumbs"><span>Workspace</span><span>/</span><b>{active}</b></div><div className="top-actions"><button className="icon-btn" title="Help"><CircleHelp size={17}/></button><button className="icon-btn" title="Notifications"><Bell size={17}/></button><button className="icon-btn" onClick={props.toggleTheme} title="Toggle theme">{props.theme==="light"?<Moon size={17}/>:<Sun size={17}/>}</button><div className="top-avatar">{(props.user[0]||"A").toUpperCase()}</div></div></header>
      <div className="workspace-content"><Routes>
        <Route index element={<Dashboard {...props}/>}/>
        <Route path="projects" element={<ProjectsPage {...props}/>}/>
        <Route path="templates" element={<TemplatesPage addProject={props.addProject}/>}/>
        <Route path="history" element={<HistoryPage runs={props.runs}/>}/>
        <Route path="settings" element={<SettingsPage theme={props.theme} toggleTheme={props.toggleTheme}/>}/>
        <Route path="editor/:projectId" element={<EditorPage {...props}/>}/>
      </Routes></div>
    </div>
  </div>;
}
function SideLink({to,icon,label,exact}:{to:string;icon:ReactNode;label:string;exact?:boolean}) {
  return <NavLink to={to} end={exact} className={({isActive})=>`side-link ${isActive?"active":""}`}>{icon}<span>{label}</span></NavLink>;
}
function Dashboard({user,projects,runs,addProject}:{user:string;projects:Project[];runs:RunRecord[];addProject:(n:string,l:Language)=>void}) {
  const [showNew,setShowNew]=useState(false);
  const successful=runs.filter(r=>r.status==="Success").length;
  return <div className="page-stack"><div className="page-title-row"><div><div className="eyebrow">01 / WORKSPACE OVERVIEW</div><h1>Welcome back, {user.split("@")[0]}.</h1><p>Pick up a recent project or start with a fresh workspace.</p></div><button className="btn btn-primary" onClick={()=>setShowNew(true)}><Plus size={16}/> New project</button></div>
    <div className="stat-grid"><Stat icon={<FolderOpen/>} label="Projects" value={String(projects.length).padStart(2,"0")} foot="Saved in your workspace"/><Stat icon={<Activity/>} label="Code runs" value={String(runs.length).padStart(2,"0")} foot="Recorded executions"/><Stat icon={<Check/>} label="Successful" value={String(successful).padStart(2,"0")} foot="Successful runs"/></div>
    <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><h2>Recent projects</h2><p>Your work, right where you left it.</p></div><Link to="/workspace/projects" className="text-link">View all <ArrowRight size={14}/></Link></div><div className="project-list">{projects.length ? projects.slice(0,4).map(p=><Link to={`/workspace/editor/${p.id}`} className="project-row" key={p.id}><LangIcon lang={p.language}/><div className="project-main"><b>{p.name}</b><span>{p.folder} · {languageNames[p.language]}</span></div><span className="project-updated">{p.updatedAt}</span><ArrowRight size={15}/></Link>) : <div className="empty-state">You haven't created any projects yet. Select <b>New project</b> to get started.</div>}</div></section>
    <section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Start something new.</p></div></div><button className="quick-action" onClick={()=>setShowNew(true)}><span className="quick-icon"><Plus/></span><span><b>Create a project</b><small>Start with a blank workspace</small></span><ArrowRight size={15}/></button><Link className="quick-action" to="/workspace/templates"><span className="quick-icon"><FileCode2/></span><span><b>Browse templates</b><small>Start from working code</small></span><ArrowRight size={15}/></Link><Link className="quick-action" to="/workspace/editor/new"><span className="quick-icon"><Code2/></span><span><b>Open editor</b><small>Jump into the coding space</small></span><ArrowRight size={15}/></Link></section></div>
    <section className="panel"><div className="panel-heading"><div><h2>Recent executions</h2><p>Review past runs and their results.</p></div><Link to="/workspace/history" className="text-link">View history <ArrowRight size={14}/></Link></div><RunsTable runs={runs.slice(0,4)}/></section>
    {showNew&&<NewProjectModal onClose={()=>setShowNew(false)} onCreate={addProject}/>}
  </div>;
}
function Stat({icon,label,value,foot}:{icon:ReactNode;label:string;value:string;foot:string}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{foot}</small></div>; }
function LangIcon({lang}:{lang:Language}) { return <span className={`lang-icon ${lang}`}>{lang==="python"?"Py":lang==="javascript"?"JS":lang==="java"?"Jv":lang.toUpperCase()}</span>; }
function ProjectsPage({projects,deleteProject,addProject}:{projects:Project[];deleteProject:(id:string)=>void;addProject:(n:string,l:Language)=>void}) {
  const [query,setQuery]=useState(""); const [modal,setModal]=useState(false);
  const filtered=projects.filter(p=>`${p.name} ${p.folder} ${languageNames[p.language]}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="page-stack"><div className="page-title-row"><div><div className="eyebrow">02 / WORKSPACE LIBRARY</div><h1>Projects</h1><p>Find, organize, and manage the programs in your workspace.</p></div><button className="btn btn-primary" onClick={()=>setModal(true)}><Plus size={16}/> New project</button></div>
    <section className="panel"><div className="toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects or filenames"/></div><span className="muted">{filtered.length} projects</span></div><div className="table-wrap"><table><thead><tr><th>PROJECT</th><th>LANGUAGE</th><th>FOLDER</th><th>LAST MODIFIED</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><Link className="table-project" to={`/workspace/editor/${p.id}`}><FileCode2 size={17}/><b>{p.name}</b></Link></td><td><span className="language-cell"><LangIcon lang={p.language}/>{languageNames[p.language]}</span></td><td>{p.folder}</td><td>{p.updatedAt}</td><td><div className="row-actions"><Link to={`/workspace/editor/${p.id}`} className="mini-action">Open</Link><button className="mini-action danger" onClick={()=>{if(confirm(`Delete ${p.name}?`))deleteProject(p.id)}}>Delete</button></div></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty-state">{projects.length===0 ? "You haven't saved any projects yet. Create your first project to see it here." : "No projects match your search."}</div>}</div></section>{modal&&<NewProjectModal onClose={()=>setModal(false)} onCreate={addProject}/>}</div>;
}
function NewProjectModal({onClose,onCreate}:{onClose:()=>void;onCreate:(n:string,l:Language)=>void}) { const [name,setName]=useState("Untitled project"); const [lang,setLang]=useState<Language>("python"); return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal-card" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><h2>Create a project</h2><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><label>Project name<input autoFocus value={name} onChange={e=>setName(e.target.value)}/></label><label>Programming language<select value={lang} onChange={e=>setLang(e.target.value as Language)}>{Object.entries(languageNames).map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></label><div className="modal-actions"><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={()=>{if(name.trim())onCreate(name.trim(),lang);onClose();}}>Create project <ArrowRight size={15}/></button></div></div></div>; }
function TemplatesPage({addProject}:{addProject:(n:string,l:Language)=>void}) {
  const templates:[Language,string,string,string][]=[
    ["python","Hello, Python","A tiny starter that reads your name and prints a personalized greeting.","Beginner"],
    ["java","Java starter","A main class ready for your first run.","Beginner"],
    ["c","Memory basics","A minimal program using standard I/O.","Practice"],
    ["cpp","Vector toolkit","A lightweight console app with iostream.","Algorithms"],
    ["javascript","JavaScript starter","A simple script for a first console run.","Web"]
  ];
  return <div className="page-stack"><div className="page-title-row"><div><div className="eyebrow">03 / STARTER LIBRARY</div><h1>Code templates</h1><p>Skip the setup. Start with working code in your language of choice.</p></div></div><div className="template-grid">{templates.map(([lang,title,desc,tag])=><article className="template-card" key={lang}><div className="template-card-top"><LangIcon lang={lang}/><span className="tag">{tag}</span></div><h3>{title}</h3><p>{desc}</p><div className="template-code">{starterCode[lang].split("\n").slice(0,3).join("\n")}</div><button className="btn btn-soft" onClick={()=>addProject(title,lang)}>Use template <ArrowRight size={15}/></button></article>)}</div></div>;
}
function HistoryPage({runs}:{runs:RunRecord[]}) { const [status,setStatus]=useState("All statuses"); const [language,setLanguage]=useState("All languages"); const filtered=runs.filter(r=>(status==="All statuses"||r.status===status)&&(language==="All languages"||r.language===language)); return <div className="page-stack"><div className="page-title-row"><div><div className="eyebrow">04 / RUN ACTIVITY</div><h1>Execution history</h1><p>Review past runs, inspect failures, and reopen a project to try again.</p></div></div><section className="panel"><div className="toolbar"><div className="filter-group"><select value={status} onChange={e=>setStatus(e.target.value)}><option>All statuses</option><option>Success</option><option>Runtime error</option><option>Compilation error</option><option>Queued</option></select><select value={language} onChange={e=>setLanguage(e.target.value)}><option>All languages</option>{Object.entries(languageNames).map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></div><span className="muted">Showing {filtered.length} runs</span></div><RunsTable runs={filtered}/></section></div>; }
function RunsTable({runs}:{runs:RunRecord[]}) { return <div className="table-wrap"><table><thead><tr><th>PROJECT / FILE</th><th>LANGUAGE</th><th>STATUS</th><th>TIME</th><th>RUN AT</th><th>DETAILS</th></tr></thead><tbody>{runs.map(r=><tr key={r.id}><td><b>{r.projectName}</b></td><td><span className="language-cell"><LangIcon lang={r.language}/>{languageNames[r.language]}</span></td><td><span className={`status status-${r.status.toLowerCase().replace(" ","-")}`}>{r.status}</span></td><td>{r.time}</td><td>{r.createdAt}</td><td><button className="mini-action" title={r.output} onClick={()=>alert(r.output)}>View ↗</button></td></tr>)}</tbody></table>{runs.length===0&&<div className="empty-state">No execution records yet.</div>}</div>; }
function SettingsPage({theme,toggleTheme}:{theme:Theme;toggleTheme:()=>void}) { const [auto,setAuto]=useState(true); const [font,setFont]=useState("14"); return <div className="page-stack"><div className="page-title-row"><div><div className="eyebrow">WORKSPACE PREFERENCES</div><h1>Settings</h1><p>Adjust the workspace to suit the way you code.</p></div></div><section className="panel settings-panel"><div className="settings-row"><div><b>Appearance</b><p>Choose a light or dark workspace.</p></div><button className="btn btn-soft" onClick={toggleTheme}>{theme==="light"?<Moon size={16}/>:<Sun size={16}/>} Switch to {theme==="light"?"dark":"light"}</button></div><div className="settings-row"><div><b>Autocomplete</b><p>Show code completion suggestions in the editor.</p></div><button className={`switch ${auto?"on":""}`} onClick={()=>setAuto(v=>!v)} aria-label="Toggle autocomplete"><span/></button></div><div className="settings-row"><div><b>Editor font size</b><p>Set the code editor text size.</p></div><select value={font} onChange={e=>setFont(e.target.value)}><option value="12">12 px</option><option value="13">13 px</option><option value="14">14 px</option><option value="15">15 px</option><option value="16">16 px</option><option value="18">18 px</option></select></div></section><div className="info-banner"><CircleHelp size={18}/><span>These preferences are currently local to this browser. Account-level settings can be connected to the backend later.</span></div></div>; }

function EditorPage(props:{projects:Project[];updateProject:(p:Project)=>void;addRun:(r:RunRecord)=>void}) {
  const {projectId}=useParams(); const navigate=useNavigate();
  const project=props.projects.find(p=>p.id===projectId);
  const [code,setCode]=useState(project?.code||starterCode.python);
  const [lang,setLang]=useState<Language>(project?.language||"python");
  const [stdin,setStdin]=useState(""); const [output,setOutput]=useState("Run your program to see output here."); const [runStatus,setRunStatus]=useState<"idle"|"running"|"success"|"error">("idle"); const [activeTab,setActiveTab]=useState<"output"|"input"|"errors">("output"); const [auto,setAuto]=useState(true); const [fileName,setFileName]=useState(project?.name||"main"); const [showRename,setShowRename]=useState(false);
  useEffect(()=>{if(project){setCode(project.code);setLang(project.language);setFileName(project.name);}},[projectId]);
  const fileExt=extensions[lang];
  const save=()=>{if(project)props.updateProject({...project,name:fileName,language:lang,code,updatedAt:"Just now"});setOutput("✓ Changes saved to your workspace.");};
  const run=async()=>{setRunStatus("running");setActiveTab("output");setOutput("Submitting code to the execution service…");try{
    const result=await executeCode({language:lang,code,stdin});
    const text=result.stdout||result.stderr||result.compile_output||"Execution completed with no output.";
    const failed=Boolean(result.stderr||result.compile_output)||(result.status||"").toLowerCase().includes("error");
    setOutput(text);setRunStatus(failed?"error":"success");
    props.addRun({id:crypto.randomUUID(),projectName:fileName,language:lang,status:failed?(result.compile_output?"Compilation error":"Runtime error"):"Success",time:result.time||"—",output:text,createdAt:"Just now"});
  }catch(err){const message="Could not connect to the execution API. Start your teammate's backend and confirm the POST /api/executions/run endpoint. This frontend does not execute Python, Java, C or C++ locally.";setOutput(message);setRunStatus("error");setActiveTab("errors");}
  };
  const download=()=>{const blob=new Blob([code],{type:"text/plain"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${fileName}.${fileExt}`;a.click();URL.revokeObjectURL(url);};
  const share=async()=>{try{await navigator.clipboard.writeText(window.location.href);alert("Editor URL copied. The recipient needs access to this app and project.");}catch{alert("Copy this URL from your browser address bar.");}};
  if(!project && projectId!=="new") return <div className="empty-state large"><h2>Project not found</h2><Link to="/workspace/projects" className="text-link">Back to projects</Link></div>;
  return <div className="editor-page"><div className="editor-toolbar"><div className="editor-project-title"><button className="icon-btn" onClick={()=>navigate("/workspace/projects")}><ArrowLeft size={17}/></button><div><div className="eyebrow">WORKSPACE / EDITOR</div><button className="editable-title" onClick={()=>setShowRename(true)}>{fileName} <span>⌄</span></button></div></div><div className="editor-actions"><select className="language-select" value={lang} onChange={e=>{const l=e.target.value as Language;setLang(l);setCode(starterCode[l]);}}>{Object.entries(languageNames).map(([v,n])=><option key={v} value={v}>{n}{v==="python"?" 3.12":""}</option>)}</select><button className="btn btn-ghost btn-sm" onClick={()=>{const editor=document.querySelector(".monaco-editor");if(editor)editor.dispatchEvent(new KeyboardEvent("keydown",{key:"Shift",bubbles:true}));setOutput("Use the editor's Format Document command (Shift + Alt + F) to format your code.");}}><Sparkles size={14}/> Format</button><button className={`btn btn-ghost btn-sm ${auto?"selected":""}`} onClick={()=>setAuto(v=>!v)}>Autocomplete {auto?"on":"off"}</button><button className="btn btn-ghost btn-sm" onClick={save}>Save</button><button className="btn btn-ghost btn-sm" onClick={download}><ArrowDownToLine size={14}/> Download</button><button className="btn btn-ghost btn-sm" onClick={share}><Share2 size={14}/> Share</button><button className="btn btn-primary btn-sm" onClick={run} disabled={runStatus==="running"}><Play size={14} fill="currentColor"/> {runStatus==="running"?"Running…":"Run Code"}</button></div></div>
    <div className="editor-layout"><aside className="file-explorer"><div className="explorer-heading">EXPLORER <MoreHorizontal size={16}/></div><div className="explorer-section"><ChevronDown size={14}/> WORKSPACE</div><div className="explorer-file active"><FileCode2 size={15}/>{fileName}.{fileExt}<span>×</span></div><div className="explorer-file"><FileCode2 size={15}/>README.md</div><button className="explorer-add" onClick={()=>setOutput("Create additional files will be available after multi-file project support is connected.")}><Plus size={14}/> New file</button></aside>
      <div className="editor-center"><div className="editor-tabs"><span className="active"><FileCode2 size={14}/>{fileName}.{fileExt}<X size={13}/></span><span>README.md</span><span className="editor-saved"><Check size={13}/> Saved</span></div><div className="monaco-wrap"><Editor height="100%" language={lang==="cpp"?"cpp":lang==="c"?"c":lang==="javascript"?"javascript":lang} value={code} onChange={v=>setCode(v||"")} theme={document.documentElement.dataset.theme==="dark"?"vs-dark":"light"} options={{fontSize:14,minimap:{enabled:false},wordWrap:"on",automaticLayout:true,tabSize:4,scrollBeyondLastLine:false,readOnly:false,quickSuggestions:auto,suggestOnTriggerCharacters:auto,formatOnPaste:true,formatOnType:true,renderLineHighlight:"all",padding:{top:16}}}/></div><div className="editor-status"><span>● Ready · 0 errors · 0 warnings</span><span>Ln —, Col — &nbsp; Spaces: 4 &nbsp; UTF-8 &nbsp; {languageNames[lang]}</span></div></div>
    </div>
    <section className="console-panel"><div className="console-top"><div className="console-tabs"><button className={activeTab==="output"?"active":""} onClick={()=>setActiveTab("output")}>Output</button><button className={activeTab==="input"?"active":""} onClick={()=>setActiveTab("input")}>Custom input</button><button className={activeTab==="errors"?"active":""} onClick={()=>setActiveTab("errors")}>Errors</button></div><button className="mini-action" onClick={()=>setOutput("")}>Clear output</button></div>{activeTab==="input"?<textarea className="stdin-input" value={stdin} onChange={e=>setStdin(e.target.value)} placeholder="Enter program input here…"/>:<div className="console-output"><div className="console-label">{activeTab==="errors"?"STDERR / EXECUTION DETAILS":"STDOUT / RUN OUTPUT"} <span className={runStatus==="success"?"success-text":runStatus==="error"?"error-text":""}>{runStatus==="running"?"● RUNNING":runStatus==="success"?"✓ SUCCESS":runStatus==="error"?"● ERROR":""}</span></div><pre>{output}</pre></div>}</section>
    {showRename&&<div className="modal-backdrop" onMouseDown={()=>setShowRename(false)}><div className="modal-card" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><h2>Rename file / project</h2><button className="icon-btn" onClick={()=>setShowRename(false)}><X size={18}/></button></div><label>Name<input value={fileName} onChange={e=>setFileName(e.target.value)}/></label><div className="modal-actions"><button className="btn btn-primary" onClick={()=>{save();setShowRename(false);}}>Save name</button></div></div></div>}
  </div>;
}
export default App;
