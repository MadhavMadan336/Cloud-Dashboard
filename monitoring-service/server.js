
const express = require("express");
const dotenv = require("dotenv");
const monitoringRoutes = require("./routes/monitoringRoutes");

dotenv.config();

const app = express();

app.use(express.json());

app.use("/api", monitoringRoutes);

const PORT = process.env.PORT || 5002;
const HOST = process.env.HOST || "127.0.0.1";

app.get("/", (req, res) => {
    res.json({
        message: "Monitoring Service is running"
    });
});

app.get("/health", (req, res) => {
    res.json({
        service: "monitoring-service",
        status: "running"
    });
});

app.listen(PORT, HOST, () => {
    console.log(`Monitoring Service running on port ${PORT}`);
});
