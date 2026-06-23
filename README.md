# Vibe-Code Security Scanner

A production-ready security scanner that checks AI-built or beginner-built web applications for launch-blocking security issues. 

Designed to identify exposed secrets, weak authentication, CORS misconfigurations, unsafe uploads, database injection risks, and dependency vulnerabilities, this tool generates a prioritized launch-readiness report and offers copy-pasteable fix templates.

---

## ⚙️ Key Features

- **Multi-Engine Scanning:** Inspects code syntax using high-performance regex matching and checks dependency versions using the official **OSV.dev vulnerability database**.
- **Private Repository Support:** Set `GITHUB_TOKEN` in your environment to automatically clone and scan private repositories.
- **Serverless & Cloud-Ready Fallback:** Features a pure JS zip-fetching fallback (`CLONE_MODE=zip`). If the system is missing the `git` binary (such as in Vercel Serverless Functions or thin containers), the scanner downloads the repo via GitHub's API, extracts it in memory, and scans it cleanly.
- **MongoDB Persistence (with FS Fallback):** Connects to a MongoDB instance if `MONGODB_URI` is provided. If not, it falls back automatically to local flat JSON file storage, ensuring zero configuration for local developer testing.
- **AI Remediation Integrations:** Supports generative AI analysis using Google's Gemini Pro to provide developers with plain-English risk assessments and secure code fixes.
- **Compliance Formats:** Exports reports as raw JSON, PDF print sheets, or standard **SARIF** formats for integration into existing CI/CD tooling or GitHub Code Scanning alerts.

---

## 🚀 Getting Started

### 1. Environment Configurations
Create a `.env` file in the `backend/` directory.

```ini
# Server Port (default 4100)
PORT=4100

# Allowed frontend origin for CORS
FRONTEND_ORIGIN=http://localhost:5173

# Optional: MongoDB Connection URI (triggers database storage)
# MONGODB_URI=mongodb://localhost:27017/vibesec

# Optional: GitHub Access Token (to scan private repos & avoid API rate limiting)
# GITHUB_TOKEN=your-github-personal-access-token

# Optional: Clone Mode fallback override (force "zip" to bypass local git CLI)
# CLONE_MODE=zip

# Optional: Google Gemini API Key for smart remediation tips
# GEMINI_API_KEY=AIzaSy...
```

### 2. Run Locally (Development)

Run both frontend and backend concurrently from the root directory:

```bash
# Install root, backend and frontend dependencies
npm install
npm install --prefix backend
npm install --prefix frontend

# Boot dev servers
npm run dev
```

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:4100](http://localhost:4100)

---

## 🐳 Running with Docker

### Docker Compose (Full Stack + Database)
Spin up the frontend, backend, and a dedicated MongoDB database instantly:

```bash
docker-compose up --build
```
The application will bundle, connect, and serve the dashboard on [http://localhost:4100](http://localhost:4100).

### Production Single-Container Build
You can build the multi-stage Docker image and deploy it directly to services like Render, AWS, or GCP:

```bash
docker build -t vibe-scanner .
docker run -p 4100:4100 --env-file ./backend/.env vibe-scanner
```

---

## 🔬 Local Sample Scanning

To test the scanner's reporting capabilities, run a scan targeting the built-in vulnerable sample application. Paste the following path into the scan input:

```text
./samples/vulnerable-express-app
```
