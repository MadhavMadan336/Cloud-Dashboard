# CloudDashboard

A full-stack AWS infrastructure monitoring and cost optimization
dashboard built with containerized microservices.

## Features

- AWS resource monitoring across 9 global regions
- EC2, RDS, Lambda, ECS and DynamoDB regional inventory
- Global S3 bucket inventory
- 46 successful AWS resource checks in validation
- AWS Cost Explorer integration
- Service-wise cloud expenditure analysis
- CloudWatch EC2 CPU metric discovery
- Rule-based cost optimization recommendations
- Unattached EBS volume detection
- Unassociated Elastic IP detection
- Stopped EC2 instance detection
- Live CPU, memory and disk monitoring
- Threshold-based infrastructure alerts
- JWT authentication and bcrypt password hashing
- API Gateway with rate limiting
- Docker Compose orchestration
- Jenkins CI pipeline

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Recharts, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Cloud | AWS SDK v3, CloudWatch, Cost Explorer |
| DevOps | Docker, Docker Compose, Jenkins, Nginx |
| Authentication | JWT, bcryptjs |

## Architecture

```mermaid
flowchart TD
    Browser --> Frontend[React and Nginx]
    Frontend --> Gateway[API Gateway]
    Gateway --> User[User Service]
    Gateway --> Monitoring[Monitoring Service]
    User --> MongoDB[(MongoDB)]
    Monitoring --> AWS[AWS SDK]
    AWS --> Resources[AWS Resource Inventory]
    AWS --> Cost[Cost Explorer]
    AWS --> CW[CloudWatch]
    Monitoring --> Metrics[Runtime System Metrics]
    GitHub --> Jenkins[Jenkins CI]
    Jenkins --> Build[Docker Image Builds]
```

## Getting Started

### Prerequisites

- Docker
- Docker Compose
- Git
- OpenSSL
- AWS CLI and authorized AWS credentials for cloud features

### Clone the repository

```bash
git clone https://github.com/MadhavMadan336/Cloud-Dashboard.git
cd Cloud-Dashboard
```

### Create local configuration

For a fresh installation only:

```bash
umask 077
printf 'MONGO_PASSWORD=%s\nJWT_SECRET=%s\n' \
"$(openssl rand -hex 24)" \
"$(openssl rand -hex 32)" > .env

sudo docker volume create cloud-mongo-data
```

Never commit environment files or AWS credentials.

### Run the application

```bash
sudo docker compose up --build -d
```

Open http://localhost:8081 and create an account.

### AWS Integration

Cloud monitoring requires authorized, preferably temporary,
AWS credentials with appropriate read-only permissions.

The optional .env.aws file is used for local AWS configuration.
Do not commit this file.

Cost Explorer requests are manually triggered and may incur
AWS API charges.

## API Endpoints

| Endpoint | Description |
|---|---|
| POST /api/auth/register | User registration |
| POST /api/auth/login | User login |
| GET /api/auth/me | Authenticated user |
| GET /api/health | Microservice health |
| GET /api/metrics | Live system metrics |
| GET /api/aws/resources | AWS resource inventory |
| GET /api/aws/costs | AWS billing analysis |
| GET /api/aws/cloudwatch | EC2 CPU metric discovery |
| GET /api/aws/optimization | Optimization recommendations |

## Jenkins Continuous Integration

The Jenkins pipeline performs:

1. GitHub source checkout
2. Backend JavaScript syntax validation
3. React production build
4. Docker Compose configuration validation
5. Docker image builds

Pipeline execution has been successfully verified in Jenkins.

## Validation and Limitations

- AWS inventory: 46/46 checks successful across nine regions.
- Cost Explorer: actual AWS billing response verified.
- Cost optimization: 3/3 checks successful in the tested region.
- CloudWatch: successful response with no recent EC2 CPU metrics.
- Infrastructure alerts: normal threshold state verified.
- Jenkins: successful CI build.

Optimization findings are recommendations, not guaranteed savings.
Local infrastructure metrics describe the monitoring runtime
environment. Automated production deployment is not configured.

## Author

Madhav Madan

GitHub: https://github.com/MadhavMadan336

## Screenshots

### Infrastructure Dashboard

![Infrastructure Dashboard](screenshots/dashboard.png)

### Login Page

![Login Page](screenshots/login.png)
