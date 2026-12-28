
const express = require("express");
const dotenv = require("dotenv");
const { rateLimit } = require("express-rate-limit");
const authenticate = require("./middleware/authMiddleware");

dotenv.config();

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const PORT = process.env.PORT || 5000;
const USER_SERVICE = process.env.USER_SERVICE_URL;
const MONITORING_SERVICE = process.env.MONITORING_SERVICE_URL;

if (!process.env.JWT_SECRET || !USER_SERVICE || !MONITORING_SERVICE) {
    throw new Error("Missing gateway configuration");
}

// Forward requests to microservices
const forward = (service, path, timeout = 8000) => {
    return async (req, res) => {
        try {
            const headers = {
                "Content-Type": "application/json"
            };

            if (req.headers.authorization) {
                headers.Authorization = req.headers.authorization;
            }

            const options = {
                method: req.method,
                headers,
                signal: AbortSignal.timeout(timeout)
            };

            if (req.method === "POST") {
                options.body = JSON.stringify(req.body);
            }

            
const url = new URL(path, service);

for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") {
        url.searchParams.set(key, value);
    }
}

const response = await fetch(url, options);

            const data = await response.json();

            res.status(response.status).json(data);

        } catch (error) {
            res.status(502).json({
                message: "Microservice unavailable"
            });
        }
    };
};

// Limit repeated authentication requests
const authLimiter = rateLimit({
    windowMs: 60000,
    limit: 20
});

// User Service Routes
app.post(
    "/api/auth/register",
    authLimiter,
    forward(USER_SERVICE, "/api/auth/register")
);

app.post(
    "/api/auth/login",
    authLimiter,
    forward(USER_SERVICE, "/api/auth/login")
);

app.get(
    "/api/auth/me",
    authenticate,
    forward(USER_SERVICE, "/api/auth/me")
);

// Protected Monitoring Route
app.get(
    "/api/metrics",
    authenticate,
    forward(MONITORING_SERVICE, "/api/metrics")
);


app.get(
    "/api/aws/resources",
    authenticate,
    forward(MONITORING_SERVICE, "/api/aws/resources", 120000)
);


app.get(
    "/api/aws/costs",
    authenticate,
    forward(MONITORING_SERVICE, "/api/aws/costs", 120000)
);


app.get(
    "/api/aws/cloudwatch",
    authenticate,
    forward(MONITORING_SERVICE, "/api/aws/cloudwatch", 120000)
);

app.get(
    "/api/aws/optimization",
    authenticate,
    forward(MONITORING_SERVICE, "/api/aws/optimization", 120000)
);

// Service Health Check
app.get("/api/health", async (req, res) => {
    const checkService = async (name, url) => {
        try {
            const response = await fetch(url + "/health", {
                signal: AbortSignal.timeout(3000)
            });

            return {
                name,
                status: response.ok ? "up" : "down"
            };

        } catch {
            return {
                name,
                status: "down"
            };
        }
    };

    const services = await Promise.all([
        checkService("user-service", USER_SERVICE),
        checkService("monitoring-service", MONITORING_SERVICE)
    ]);

    res.json({
        status: services.every(s => s.status === "up")
            ? "operational" : "degraded",
        services: [
            { name: "api-gateway", status: "up" },
            ...services
        ]
    });
});

app.get("/", (req, res) => {
    res.json({
        message: "CloudDashboard API Gateway is running"
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`API Gateway running on port ${PORT}`);
});
