# CloudDashboard

A containerized, microservices-based infrastructure monitoring dashboard
built with React, Node.js, Express, MongoDB and Docker.

## Features

- User registration and login
- JWT-based authentication
- bcrypt password hashing
- Protected monitoring APIs
- Live CPU, RAM and disk utilization
- Resource usage visualization using Recharts
- Microservice health monitoring
- API Gateway and rate limiting
- Docker Compose orchestration
- Persistent MongoDB storage

## Technology Stack

- Frontend: React, Vite, CSS, Recharts
- Backend: Node.js, Express.js
- Database: MongoDB, Mongoose
- Authentication: JWT, bcryptjs
- DevOps: Docker, Docker Compose, Nginx
- Development Environment: Ubuntu WSL

## Architecture

```mermaid
flowchart TD
    Browser --> Nginx["React + Nginx"]
    Nginx --> Gateway["API Gateway"]
    Gateway --> User["User Service"]
    Gateway --> Monitoring["Monitoring Service"]
    User --> MongoDB[("MongoDB")]
    Monitoring --> Metrics["System Metrics"]
```

## Getting Started

For a fresh installation, generate new credentials:

```bash
umask 077
printf 'MONGO_PASSWORD=%s\nJWT_SECRET=%s\n' \
"$(openssl rand -hex 24)" \
"$(openssl rand -hex 32)" > .env
sudo docker volume create cloud-mongo-data
sudo docker compose up --build -d
```

For an existing installation, keep the original .env file and database volume.

Open http://localhost:8081 in your browser.

Register a new account and log in to access the dashboard.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |
| GET | /api/auth/me | Protected user profile |
| GET | /api/metrics | Protected system metrics |
| GET | /api/health | Microservice health |

## Docker Commands

Start the application:

    sudo docker compose up -d

View running containers:

    sudo docker compose ps

Stop the application:

    sudo docker compose down

## Limitations

This is a local portfolio project. Metrics represent the environment
visible to the monitoring service, not necessarily the physical host.
Metric history is stored temporarily in the frontend.
Production deployment requires additional security configuration.


## Screenshots

### Infrastructure Dashboard

![Dashboard](screenshots/dashboard.png)

### Login Page

![Login Page](screenshots/login.png)
