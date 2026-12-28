
const express = require("express");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const User = require("./models/User");

dotenv.config();

const app = express();

app.use(express.json());

// Authentication Routes
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 5001;

app.get("/", (req, res) => {
    res.json({
        message: "User Service is running"
    });
});

app.get("/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        service: "user-service",
        status: connected ? "running" : "degraded",
        database: connected ? "connected" : "disconnected"
    });
});

const startServer = async () => {
    await connectDB();
    await User.init();

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`User Service running on port ${PORT}`);
    });
};

startServer();
