# Cloud-Based-Collaborative-Task-Manager

A cloud-ready collaborative task manager built with Next.js, Express, Socket.IO, and PostgreSQL. It supports authentication, team workspaces, task assignment, status tracking, activity logs, and real-time updates.

## Tech Stack

- Frontend: Next.js, React, Tailwind CSS
- Backend: Node.js, Express, Socket.IO
- Database: PostgreSQL
- Cloud: Render or AWS EC2
- CI/CD: GitHub Actions

## Features

- JWT authentication with registration and login
- Shared team workspaces
- Task assignment with status and priority tracking
- Real-time refresh events for task and membership updates
- Activity log feed per workspace
- Render deployment config and GitHub-based CI/CD

## Project Structure

```text
.
├── apps
│   ├── api
│   └── web
├── .github/workflows
├── docker-compose.yml
└── render.yaml
```

More detailed setup and deployment instructions are included after the frontend files are scaffolded.

## Local Development

1. Copy the environment template.
2. Start PostgreSQL locally.
3. Install dependencies.
4. Run the database migration.
5. Start the frontend and API together.

```bash
cp .env.example .env
docker compose up -d postgres
npm install
npm run db:migrate
npm run dev
```

Application URLs:

- Frontend: http://localhost:3000
- API: http://localhost:4000
- Health check: http://localhost:4000/health

## Environment Variables

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/task_manager
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:3000
PORT=4000
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

## API Overview

Authentication:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

Workspace management:

- `GET /api/workspaces`
- `POST /api/workspaces`
- `GET /api/workspaces/:workspaceId/members`
- `POST /api/workspaces/:workspaceId/members`

Tasks and activity:

- `GET /api/workspaces/:workspaceId/tasks`
- `POST /api/workspaces/:workspaceId/tasks`
- `PATCH /api/tasks/:taskId`
- `GET /api/workspaces/:workspaceId/activity`

Socket.IO channel:

- Clients join `workspace:{workspaceId}` rooms.
- The API emits `workspace:refresh` after task or membership changes.

## Deployment

### Render

The repository includes `render.yaml` to deploy:

- One PostgreSQL database
- One Node/Express API service
- One Next.js frontend service

For automatic deploys from GitHub, add these repository secrets:

- `RENDER_API_DEPLOY_HOOK`
- `RENDER_WEB_DEPLOY_HOOK`

### AWS EC2

If you want to deploy on EC2 instead of Render:

1. Provision an EC2 instance and install Docker or Node.js 20.
2. Use a managed PostgreSQL instance such as Amazon RDS.
3. Set the same environment variables from `.env.example`.
4. Build and start each service with the workspace scripts.
5. Place Nginx in front of the frontend and API, or run them behind an application load balancer.

## CI/CD

GitHub Actions workflows are included for:

- Continuous integration on pushes and pull requests
- Optional Render deployment hooks on `main`

The CI job installs dependencies, provisions PostgreSQL, runs the SQL migration, and builds both applications.
