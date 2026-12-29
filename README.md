# CodeSpace — Online Code Editor

A full-stack, browser-based Online Code Editor built with **React + TypeScript + Monaco Editor** on the frontend and **Node.js + Express + TypeScript + MongoDB Atlas + Judge0** on the backend.

Users can write, save, organize, and securely execute code in **Python, JavaScript, TypeScript, Java, C, and C++**, manage multi-file projects, and review their execution history. Administrators have a dedicated role-protected dashboard to monitor usage, inspect executions, and manage user accounts.

---

## Tech Stack

**Frontend (`frontend/`)**
- React 18, TypeScript, Vite 6
- Tailwind CSS v4 + custom design tokens (`styles.css`, light & dark themes)
- Monaco Editor (`@monaco-editor/react`)
- Axios (centralized client with JWT interceptors)
- React Router v6
- Lucide React icons

**Backend (`backend/`)**
- Node.js (>= 18), Express 4, TypeScript
- MongoDB Atlas & Mongoose ODM (database: `online_code_editor`)
- JWT authentication (`jsonwebtoken`) & password hashing (`bcryptjs`, 12 salt rounds)
- Request validation (`zod`), input sanitization, CORS, Helmet, and rate limiting (`express-rate-limit`)
- **Judge0 API** for sandboxed multi-language code execution (no local `eval()`, `Function()`, or `child_process` execution)

**Testing**
- Vitest, Supertest, `mongodb-memory-server`

---

## Folder Structure

```text
Online-Code-Editor/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── AdminDashboard.tsx   # Admin overview, user directory, execution monitor
│   │   ├── services/
│   │   │   └── api.ts               # Centralized Axios instance & typed API modules
│   │   ├── App.tsx                  # Routes, auth state, workspace, Monaco editor
│   │   ├── data.ts                  # Date/status formatting helpers
│   │   ├── main.tsx
│   │   ├── styles.css               # Existing theme + minimal additive styles
│   │   ├── types.ts                 # Shared frontend TypeScript types & starter code
│   │   └── vite-env.d.ts
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts          # Mongoose connection & health helper
│   │   │   ├── env.ts               # Environment loading & runtime validation
│   │   │   └── languages.ts         # Supported languages & Judge0 mapping
│   │   ├── controllers/             # Express route handlers
│   │   ├── middleware/              # auth, errorHandler, rateLimiter, sanitize, validate
│   │   ├── models/                  # User, Project, CodeFile, Execution schemas
│   │   ├── routes/                  # RESTful API routers
│   │   ├── scripts/
│   │   │   └── seedAdmin.ts         # Protected CLI script for admin provisioning
│   │   ├── services/                # auth, project, codeFile, execution, judge0, admin
│   │   ├── types/                   # Shared backend types & Express augmentation
│   │   ├── utils/                   # AppError, asyncHandler, jwt, response, truncate
│   │   ├── validators/              # Zod request validation schemas
│   │   ├── app.ts                   # Express app factory
│   │   └── server.ts                # Entry point & graceful shutdown
│   ├── tests/                       # Automated integration test suite
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 18` and **npm**
- **MongoDB Atlas** cluster (or a local MongoDB instance for development)
- **Judge0 API** access (either via [RapidAPI Judge0 CE](https://rapidapi.com/judge0-official/api/judge0-ce) or a self-hosted Judge0 instance)

---

## Setup & Installation

### 1. Clone and install dependencies

```bash
git clone https://github.com/srividya220/Online-Code-Editor.git
cd Online-Code-Editor

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure environment variables

**Backend** — copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
PORT=5000
NODE_ENV=development

# MongoDB Atlas connection string (database name defaults to online_code_editor)
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/online_code_editor?retryWrites=true&w=majority

# Generate a strong secret (32+ chars):
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=your_strong_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d

# Judge0 API (RapidAPI example)
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key

# Or self-hosted Judge0:
# JUDGE0_API_URL=http://localhost:2358
# JUDGE0_API_KEY=optional_auth_token

# Execution limits
JUDGE0_CPU_TIME_LIMIT=5
JUDGE0_WALL_TIME_LIMIT=10
JUDGE0_MEMORY_LIMIT_KB=128000
JUDGE0_REQUEST_TIMEOUT_MS=20000

# Allowed CORS origin(s) (comma-separated for multiple origins)
FRONTEND_URL=http://localhost:5173

# MongoDB TTL retention period for execution history
EXECUTION_RETENTION_DAYS=90

# Admin provisioning (used ONLY by `npm run seed:admin`)
ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=UseAStrongPassword123!
```

**Frontend** — copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

> **Security Note:** Never commit `.env` files. Both root and backend `.gitignore` exclude `.env`, `.env.local`, and `.env.*.local`.

### 3. Provision the Admin Account

Public registration **never** allows selecting the `admin` role. To create or update an administrator account securely, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (minimum 10 characters) in `backend/.env` and run:

```bash
cd backend
npm run seed:admin
```

---

## MongoDB Atlas Setup

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your development IP (and your hosting provider's IP range / `0.0.0.0/0` only if required by your PaaS).
4. Copy the connection URI from **Connect → Drivers** and set it as `MONGODB_URI` in `backend/.env`.
5. The backend explicitly connects to the database named `online_code_editor` and manages four collections:
   - `users` — unique lowercase email, bcrypt-hashed password, role (`user` | `admin`), `isActive`, preferences, `lastLoginAt`
   - `projects` — `owner`, `name`, `description`, `folder`, `language`
   - `codefiles` — `owner`, `project`, `name` (unique per project), `language`, `content`, `isEntry`
   - `executions` — `user`, optional `project`/`codeFile`, `language`, `judge0LanguageId`, truncated `sourceCode`/`stdin`/`stdout`/`stderr`/`compileOutput`, `status`, `executionTime`, `memoryKb`, plus TTL retention index

---

## Running Locally

Start both servers in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend app (http://localhost:5173)
cd frontend
npm run dev
```

Health check:

```text
GET http://localhost:5000/api/health
```

---

## API Endpoints

All endpoints return a consistent JSON envelope:

```json
{ "success": true, "message": "...", "data": {} }
```

### Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service, MongoDB, and Judge0 configuration status |

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `user` account (ignores any `role` field) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT + user profile |
| `POST` | `/api/auth/logout` | Auth | Stateless logout acknowledgement |
| `GET` | `/api/auth/me` | Auth | Retrieve current authenticated user |

### Users
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/profile` | Auth | Fetch current user profile and preferences |
| `PUT` | `/api/users/profile` | Auth | Update name and editor preferences |

### Projects
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | Auth | Create project and default entry code file |
| `GET` | `/api/projects` | Auth | List user's projects (`search`, `language`, `folder`, `page`, `limit`) |
| `GET` | `/api/projects/:id` | Auth | Get project details and its code files |
| `PUT` | `/api/projects/:id` | Auth | Update project metadata |
| `DELETE` | `/api/projects/:id` | Auth | Delete project and cascade delete its code files |

### Code Files
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/code` | Auth | Create a code file within an owned project |
| `GET` | `/api/code` | Auth | List user's code files (`projectId`, `language`) |
| `GET` | `/api/code/:id` | Auth | Retrieve a specific code file |
| `PUT` | `/api/code/:id` | Auth | Update file content, name, language, or entry flag |
| `DELETE` | `/api/code/:id` | Auth | Delete a code file |

### Executions (Judge0)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/executions/languages` | Auth | List supported languages with live Judge0 IDs/versions |
| `POST` | `/api/executions/run` | Auth | Execute code via Judge0 and store execution history |
| `GET` | `/api/executions/history` | Auth | List user's execution history (`status`, `language`, `projectId`, `page`, `limit`) |
| `GET` | `/api/executions/:id` | Auth | Retrieve a specific execution record |

### Admin
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Admin | Platform statistics, language breakdown, recent activity |
| `GET` | `/api/admin/users` | Admin | Paginated, filterable user directory |
| `GET` | `/api/admin/users/:id` | Admin | Detailed user profile, projects, and execution summary |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Activate or deactivate a user account |
| `GET` | `/api/admin/executions` | Admin | Monitor execution records across all users |

---

## Authentication Workflow

1. User registers via `POST /api/auth/register` or logs in via `POST /api/auth/login`.
2. Backend validates input with Zod, verifies password hash via bcrypt, and returns a signed JWT (`Authorization: Bearer <token>`).
3. Frontend stores the token and attaches it automatically via the Axios request interceptor.
4. Every protected backend route verifies the JWT **and** checks that the user still exists and has `isActive: true` (deactivating a user immediately revokes access).
5. Admin routes enforce `role === "admin"`.
6. Frontend routes redirect unauthenticated users to `/login`, non-admins away from `/admin`, and handle `401` responses automatically via the Axios response interceptor.

---

## Judge0 Integration

- All user code is sent to Judge0 over HTTPS using Base64 encoding (`base64_encoded=true&wait=true`), with automatic bounded polling if Judge0 returns a queued token.
- The backend dynamically fetches `GET /languages` from Judge0 (cached for 30 minutes) to select the latest supported language version for Python, JavaScript, TypeScript, Java, C, and C++, with safe CE fallback IDs.
- Supports both **RapidAPI Judge0** (`X-RapidAPI-Key` + `X-RapidAPI-Host`) and **self-hosted Judge0** (`X-Auth-Token`).
- Timeouts (`cpu_time_limit`, `wall_time_limit`), memory limit (`memory_limit`), and payload size limits (100 KB code, 16 KB stdin, 32 KB stored output) are enforced.
- If `JUDGE0_API_URL` is not configured, `POST /api/executions/run` returns HTTP `503` (`EXECUTION_SERVICE_NOT_CONFIGURED`). **Untrusted code is never executed locally on the backend.**
- Judge0 credentials stay strictly on the server and are never exposed to the browser.

---

## Testing & Building

### Backend tests (Vitest + Supertest + in-memory MongoDB)

```bash
cd backend
npm test
npm run typecheck
npm run build
```

The automated test suite verifies:
- Registration, bcrypt hashing, duplicate email rejection, privilege escalation blocking
- Login, wrong password rejection, `/auth/me`, profile/preferences update, NoSQL operator sanitization
- Project CRUD, multi-file CRUD, duplicate filename handling, cascade deletion, ownership isolation
- Judge0 execution mocking (success, compilation error, 503 when unconfigured), history filtering, ownership isolation
- Admin RBAC enforcement, dashboard metrics, user details, self-deactivation prevention, immediate JWT revocation on deactivation

### Frontend production build

```bash
cd frontend
npm run build
```

---

## Deployment (Separate Frontend & Backend)

### Backend (Render, Railway, Fly.io, or VPS)
- Root directory: `backend`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Set all required environment variables from `backend/.env.example`:
  - `NODE_ENV=production`
  - `MONGODB_URI` (MongoDB Atlas URI)
  - `JWT_SECRET` (strong random secret >= 32 chars)
  - `JUDGE0_API_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST`
  - `FRONTEND_URL` (your deployed frontend origin, e.g., `https://codespace.vercel.app`)
- Run `npm run seed:admin` once in the deployment shell to provision the admin account.

### Frontend (Vercel, Netlify, or Cloudflare Pages)
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Set environment variable:
  - `VITE_API_BASE_URL=https://<your-backend-domain>/api`
- Configure SPA fallback routing (rewrite all non-asset routes to `/index.html`).

---

## Manual Configuration Required

To run live external services, configure the following in your local `backend/.env`:
1. **`MONGODB_URI`** — Your MongoDB Atlas connection string.
2. **`JWT_SECRET`** — A random secret string (32+ characters).
3. **`JUDGE0_API_URL` / `JUDGE0_API_KEY` / `JUDGE0_API_HOST`** — Your Judge0 provider credentials.
4. **`ADMIN_EMAIL` / `ADMIN_PASSWORD`** — Credentials to pass to `npm run seed:admin`.
