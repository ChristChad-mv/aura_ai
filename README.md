# 🌟 Aura AI - Intelligent Personal Assistant

[![Deploy Status](https://img.shields.io/badge/deploy-production-success)](https://aura-ai-five.vercel.app)
[![Backend](https://img.shields.io/badge/backend-Cloud%20Run-blue)](https://aura-ai-oyam42wcpq-ew.a.run.app)
[![License](https://img.shields.io/badge/license-MIT-green)]()

**Aura AI** is a full-stack intelligent assistant powered by Google's Generative AI, designed to help users manage their digital life through natural language interactions, file management, and seamless integration with popular productivity tools.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [Deployment](#-deployment)
- [API Documentation](#-api-documentation)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

### 🤖 AI-Powered Assistant
- **Natural Language Processing**: Interact with your assistant using conversational AI
- **Context-Aware Responses**: Maintains conversation history for coherent interactions
- **Multi-turn Conversations**: Supports complex, multi-step tasks

### 📚 Study & Library Management
- **File Upload & Organization**: Upload PDFs, images, and documents
- **Folder Structure**: Organize files into custom folders
- **PDF Viewer**: Built-in PDF viewing with highlighting and annotations
- **Thumbnail Generation**: Automatic thumbnail creation for visual browsing
- **Search & Filter**: Quick file search and filtering capabilities

### 🔗 Integrations
- **Google Services**: Gmail, Google Calendar, Google Drive
- **Microsoft 365**: Outlook, OneDrive
- **Other Services**: Notion, Spotify
- **OAuth 2.0**: Secure authentication for all integrations

### 🔐 Security & Authentication
- **Supabase Auth**: Secure user authentication and authorization
- **Row Level Security (RLS)**: Database-level security policies
- **JWT Tokens**: Secure API authentication
- **OAuth Integration**: Third-party service authentication

---

## 🛠 Tech Stack

### Frontend
```
├── React 18.3 + TypeScript
├── Vite (Build Tool)
├── TailwindCSS + shadcn/ui (Styling)
├── React Router (Routing)
├── TanStack Query (Data Fetching)
├── React PDF (Document Viewing)
└── Framer Motion (Animations)
```

### Backend
```
├── Python 3.10
├── FastAPI (Web Framework)
├── Uvicorn (ASGI Server)
├── Pydantic (Data Validation)
├── SQLAlchemy (ORM)
├── Supabase (Database & Auth)
└── Google Cloud Services
    ├── Cloud Storage (File Storage)
    ├── Vertex AI (AI/ML)
    └── IAM (Authentication)
```

### AI & ML
```
├── Google Generative AI (Gemini)
├── LangChain (Agent Framework)
├── Google Agent Development Kit (ADK)
└── Function Calling (Tool Integration)
```

### Infrastructure
```
├── Google Cloud Run (Backend Hosting)
├── Vercel (Frontend Hosting)
├── Supabase (PostgreSQL Database)
├── Google Cloud Storage (Object Storage)
└── Cloud Build (CI/CD)
```

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React App (Vite) - https://aura-ai-five.vercel.app  │  │
│  │  • UI Components (shadcn/ui)                          │  │
│  │  • State Management (TanStack Query)                  │  │
│  │  • Authentication (Supabase Client)                   │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS/WSS
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  FastAPI Backend - Cloud Run                          │  │
│  │  • REST API Endpoints                                 │  │
│  │  • WebSocket for Chat                                 │  │
│  │  • CORS Configuration                                 │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┼─────────────┐
                ▼             ▼             ▼
┌──────────────────┐  ┌──────────────┐  ┌─────────────────┐
│   Data Layer     │  │   AI Layer   │  │  Storage Layer  │
│                  │  │              │  │                 │
│  Supabase        │  │  Google AI   │  │  Cloud Storage  │
│  • PostgreSQL    │  │  • Gemini    │  │  • Files        │
│  • Auth          │  │  • ADK       │  │  • Thumbnails   │
│  • RLS           │  │  • Tools     │  │  • Signed URLs  │
└──────────────────┘  └──────────────┘  └─────────────────┘
```

### Data Flow

1. **User Interaction**: User interacts with React frontend
2. **API Request**: Frontend calls FastAPI backend via HTTPS
3. **Authentication**: Request validated using Supabase JWT
4. **Processing**: Backend processes request, calls AI/storage services
5. **Response**: Data returned to frontend and rendered

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ (Frontend)
- **Python** 3.10+ (Backend)
- **Google Cloud Account** (GCS, Vertex AI)
- **Supabase Account** (Database, Auth)
- **Vercel Account** (Frontend Deployment - Optional)

### Local Development Setup

#### 1. Clone the Repository

```bash
git clone https://github.com/ChristChad-mv/aura_ai.git
cd aura_ai
```

#### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Run the backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at `http://localhost:8000`

#### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your backend URL

# Run the frontend
npm run dev
```

Frontend will be available at `http://localhost:5173`

---

## 🌐 Deployment

### Backend Deployment (Google Cloud Run)

```bash
cd backend

# Deploy to Cloud Run
gcloud run deploy aura-ai \
  --source=. \
  --region=europe-west1 \
  --allow-unauthenticated \
  --env-vars-file=env-vars.yaml
```

### Frontend Deployment (Vercel)

**Option 1: Vercel CLI**
```bash
cd frontend
vercel --prod
```

**Option 2: GitHub Integration**
1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Vercel auto-deploys on every push to `main`

### Environment Variables Configuration

See [Environment Variables](#-environment-variables) section below.

---

## 📡 API Documentation

### Base URL
```
Production: https://aura-ai-oyam42wcpq-ew.a.run.app/api/v1
Local: http://localhost:8000/api/v1
```

### Authentication

All API requests require authentication via JWT token:

```http
Authorization: Bearer <your_jwt_token>
```

### Key Endpoints

#### Authentication
```http
POST /api/v1/auth/signup       # User registration
POST /api/v1/auth/login        # User login
POST /api/v1/auth/logout       # User logout
GET  /api/v1/auth/flow/authorize/{provider}  # OAuth flow
```

#### Files & Library
```http
GET    /api/v1/files/          # List user files
POST   /api/v1/files/upload    # Upload file
GET    /api/v1/files/{id}      # Get file details
DELETE /api/v1/files/{id}      # Delete file
POST   /api/v1/files/folders   # Create folder
```

#### Chat & AI
```http
POST /api/v1/chat/message      # Send chat message
WS   /api/v1/ws/chat           # WebSocket chat connection
```

#### Integrations
```http
GET  /api/v1/integration/{id}  # Get integration status
POST /api/v1/oauth/callback/{service}  # OAuth callback
```

### Interactive API Documentation

Once the backend is running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

---

## 🔐 Environment Variables

### Backend Environment Variables

Create a `backend/.env` file:

```bash
# Application
APP_NAME="Aura AI Assistant"
API_V1_STR="/api/v1"
DEBUG=False
ENVIRONMENT=production

# Database (Supabase)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_anon_key
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/database

# Google Cloud
GCP_PROJECT_ID=your-project-id
GCP_LOCATION=us-central1
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_CLOUD_LOCATION=us-central1
GOOGLE_CLOUD_STAGING_BUCKET=your-bucket-name
GCS_BUCKET_NAME=your-bucket-name
GCS_SERVICE_ACCOUNT_EMAIL=your-sa@project.iam.gserviceaccount.com

# Google AI
GOOGLE_API_KEY=your_google_api_key
GOOGLE_GENAI_USE_VERTEXAI=True
USE_VERTEX_AI=False

# OAuth (Google)
CLIENT_ID_GOOGLE=your-client-id.apps.googleusercontent.com
CLIENT_SECRET_GOOGLE=your-client-secret

# CORS
FRONTEND_URL=https://aura-ai-five.vercel.app
BACKEND_CORS_ORIGINS=https://aura-ai-five.vercel.app,http://localhost:5173

# Gmail/Calendar (Optional)
GMAIL_CALENDAR_ENABLED=False
```

### Frontend Environment Variables

Create a `frontend/.env.production` file:

```bash
# API Configuration
VITE_API_URL=https://your-backend-url/api/v1
VITE_API_BASE_URL=https://your-backend-url
VITE_WS_URL=wss://your-backend-url/ws/

# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# OAuth
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com

# Environment
VITE_ENVIRONMENT=production
```

---

## 📁 Project Structure

```
aura_ai/
├── backend/                    # FastAPI Backend
│   ├── app/
│   │   ├── main.py            # Application entry point
│   │   ├── api/               # API routes
│   │   │   └── v1/
│   │   │       ├── auth.py    # Authentication endpoints
│   │   │       ├── files.py   # File management endpoints
│   │   │       └── chat.py    # Chat endpoints
│   │   ├── core/
│   │   │   ├── config.py      # Configuration management
│   │   │   └── utils/         # Utility functions
│   │   ├── db/
│   │   │   ├── database_service.py  # Database operations
│   │   │   └── supabase_client.py   # Supabase client
│   │   ├── services/
│   │   │   ├── gcs_service.py       # Google Cloud Storage
│   │   │   ├── adk_service.py       # AI Agent service
│   │   │   └── file_service.py      # File operations
│   │   └── schemas/           # Pydantic models
│   ├── Dockerfile
│   ├── requirements.txt
│   └── env-vars.yaml
│
├── frontend/                   # React Frontend
│   ├── src/
│   │   ├── main.tsx           # Application entry point
│   │   ├── App.tsx            # Root component
│   │   ├── components/        # React components
│   │   │   ├── auth/          # Authentication components
│   │   │   ├── chat/          # Chat components
│   │   │   ├── layout/        # Layout components
│   │   │   └── ui/            # shadcn/ui components
│   │   ├── pages/             # Page components
│   │   │   ├── Login.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Library.tsx
│   │   │   └── StudyMaterial.tsx
│   │   ├── hooks/             # Custom React hooks
│   │   ├── context/           # React Context providers
│   │   ├── lib/
│   │   │   ├── config.ts      # Frontend configuration
│   │   │   └── api.ts         # API client utilities
│   │   └── types/             # TypeScript types
│   ├── public/
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.ts
│
├── .gitignore
└── README.md                   # This file
```

---

## 🔧 Development

### Running Tests

**Backend:**
```bash
cd backend
pytest tests/ -v
```

**Frontend:**
```bash
cd frontend
npm run test
```

### Code Linting & Formatting

**Backend:**
```bash
cd backend
black .
flake8 .
mypy .
```

**Frontend:**
```bash
cd frontend
npm run lint
npm run lint:fix
```

### Building for Production

**Backend:**
```bash
cd backend
docker build -t aura-ai-backend .
```

**Frontend:**
```bash
cd frontend
npm run build
# Output in dist/
```

---

## 🐛 Troubleshooting

### Common Issues

**1. CORS Errors**
- Ensure `BACKEND_CORS_ORIGINS` includes your frontend URL
- Check that frontend uses HTTPS in production

**2. 500 Error on PDF Viewing**
- Verify `GCS_SERVICE_ACCOUNT_EMAIL` is set correctly
- Ensure Cloud Run service account has IAM signBlob permission

**3. Authentication Fails**
- Check Supabase URL and keys are correct
- Verify JWT token is being sent in Authorization header

**4. Files Not Uploading**
- Check GCS bucket exists and has correct permissions
- Verify `GCS_BUCKET_NAME` environment variable

### Checking Logs

**Backend (Cloud Run):**
```bash
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=aura-ai" --limit=50
```

**Frontend (Vercel):**
- Check Vercel dashboard → Deployments → View Logs

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Coding Standards

- **Backend**: Follow PEP 8, use type hints
- **Frontend**: Use TypeScript, follow ESLint rules
- **Commits**: Use conventional commits (feat:, fix:, docs:, etc.)

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👥 Authors

- **ChristChad** - [GitHub](https://github.com/ChristChad-mv)

---

## 🙏 Acknowledgments

- Google Cloud Platform for cloud infrastructure
- Supabase for database and authentication
- Vercel for frontend hosting
- shadcn/ui for beautiful UI components
- The open-source community

---

## 📞 Support

For support, email support@aura-ai.com or open an issue in the GitHub repository.

---

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Voice interaction support
- [ ] Advanced RAG with vector search
- [ ] Multi-language support
- [ ] Collaboration features
- [ ] Calendar event creation
- [ ] Email composition and sending
- [ ] Custom agent workflows

---

<div align="center">
  <p>Made with ❤️ by the Aura AI Team</p>
  <p>⭐ Star us on GitHub — it helps!</p>
</div>
