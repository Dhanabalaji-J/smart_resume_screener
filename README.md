# Smart Resume Screener

Smart Resume Screener is an AI-assisted hiring tool that extracts information from PDF resumes and compares candidate profiles with a supplied job description. It uses Google Gemini to produce a match assessment and stores screening history in MongoDB.

<p align="center">
  <a href="https://resumescreenerlive.vercel.app/">Live application</a> ·
  <a href="https://github.com/Dhanabalaji-J/smart_resume_screener">Source code</a>
</p>

## Architecture

The workflow accepts a PDF resume, extracts its text, parses candidate details and sends the resume profile together with the job description to the Gemini-powered matching service.

![Smart Resume Screener architecture](https://github.com/user-attachments/assets/5588a3cc-e3a9-4304-a909-40e9505f247f)

## Features

- Upload PDF resumes (up to 5 MB per upload).
- Extract text from uploaded PDF files and parse resume details.
- Submit a job description for comparison.
- Generate an AI match score and matching/missing skill analysis.
- Review experience and education relevance in the screening result.
- Save candidate screening records in MongoDB.
- Browse account-specific candidate screening history.
- Use RAY, the resume-focused AI assistant, for contextual questions.
- View candidate information and screening analytics in the dashboard.
- Authenticate users and protect candidate history and assistant routes.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, JavaScript, Axios |
| Backend | Node.js, Express 5 |
| AI | Google Gemini via `@google/genai` |
| Resume processing | Multer, `pdf-parse` |
| Database | MongoDB, Mongoose |
| Authentication | Token-based authentication |

## Repository structure

```text
smart_resume_screener/
├── frontend/             # React + Vite application
│   └── src/
│       ├── components/   # Auth, screening, dashboard and RAY UI
│       └── services/     # Frontend API/session handling
├── backend/              # Express API
│   ├── config/           # Database configuration
│   ├── middleware/       # Authentication
│   ├── models/           # MongoDB models
│   ├── routes/           # Auth, resume, job, candidates and RAY routes
│   └── services/         # PDF parsing and Gemini services
├── docs/
└── docker-compose.yml
```

## Local setup

**Prerequisites:** Node.js, npm, MongoDB and a Google Gemini API key.

### 1. Configure the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and configure:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
AUTH_TOKEN_SECRET=replace_with_a_long_random_secret
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=your_verified_sender_email
APP_URL=http://localhost:5173
```

Brevo values are used for password-recovery email delivery. Configure a verified sender in Brevo if you enable that workflow. Never commit API keys or credentials.

Start the backend:

```bash
npm start
```

### 2. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. Configure the frontend API base URL for your local backend using the setting supported by the frontend service module.

## API route groups

The backend mounts these routes:

- `/api/auth` — account authentication and account actions.
- `/api/resume` — PDF resume upload and extraction.
- `/api/job` — job-description and resume matching operations.
- `/api/candidates` — authenticated candidate history.
- `/api/ray` — authenticated RAY assistant chat.

## Deployment

- Frontend: [Vercel](https://resumescreenerlive.vercel.app/)
- Backend: [Render](https://smart-resume-screener-ld8v.onrender.com/)
- Configure database, Gemini and email credentials as backend environment variables. Do not expose server secrets in frontend code.

## Important

AI-generated match scores and screening explanations are decision-support outputs, not definitive hiring decisions. Review the original resume and evaluate candidates fairly; do not use automated results as the sole basis for employment decisions.

## Author

Dhanabalaji J
