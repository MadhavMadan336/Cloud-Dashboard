import AlertsPanel from "./AlertsPanel";
import OptimizationPanel from "./OptimizationPanel";
import CloudWatchPanel from "./CloudWatchPanel";
import AwsCostPanel from "./AwsCostPanel";
import AwsOverview from "./AwsOverview";

import { useState, useEffect, useCallback } from "react";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

async function api(path, options = {}) {
    const response = await fetch("/api" + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data.message || "Request failed");
        error.status = response.status;
        throw error;
    }

    return data;
}

// Login and Registration Page
function Auth({ onLogin }) {
    const [register, setRegister] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        const values = Object.fromEntries(
            new FormData(event.currentTarget)
        );

        setLoading(true);
        setMessage("");

        try {
            const data = await api(
                register ? "/auth/register" : "/auth/login",
                {
                    method: "POST",
                    body: JSON.stringify(values)
                }
            );

            if (register) {
                setRegister(false);
                setMessage("Registration successful. Please login.");
            } else {
                onLogin(data);
            }

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h1>CloudDashboard</h1>

                <h2>
                    {register ? "Create Account" : "Welcome Back"}
                </h2>

                <form onSubmit={handleSubmit}>
                    {register && (
                        <input
                            name="name"
                            placeholder="Full Name"
                            required
                        />
                    )}

                    <input
                        name="email"
                        type="email"
                        placeholder="Email Address"
                        required
                    />

                    <input
                        name="password"
                        type="password"
                        placeholder="Password"
                        minLength={8}
                        required
                    />

                    <button disabled={loading}>
                        {loading
                            ? "Please wait..."
                            : register ? "Register" : "Login"}
                    </button>
                </form>

                {message && <p className="notice">{message}</p>}

                <button
                    className="link-button"
                    onClick={() => {
                        setRegister(!register);
                        setMessage("");
                    }}
                >
                    {register
                        ? "Already registered? Login"
                        : "New user? Create an account"}
                </button>
            </div>
        </div>
    );
}

// Individual Resource Card
function MetricCard({ title, value, detail, color }) {
    return (
        <div className="metric-card">
            <p>{title}</p>

            <h2>
                {value == null ? "--" : `${value}%`}
            </h2>

            <div className="progress">
                <div style={{
                    width: `${value || 0}%`,
                    background: color
                }} />
            </div>

            <small>{detail}</small>
        </div>
    );
}

// Main Dashboard
function Dashboard({ session, onLogout }) {
    const [metrics, setMetrics] = useState(null);
    const [health, setHealth] = useState(null);
    const [history, setHistory] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        let busy = false;

        async function loadData() {
            if (busy) return;
            busy = true;

            try {
                const [metricData, healthData] = await Promise.all([
                    api("/metrics", {
                        headers: {
                            Authorization: `Bearer ${session.token}`
                        }
                    }),
                    api("/health")
                ]);

                if (!active) return;

                setMetrics(metricData);
                setHealth(healthData);
                setError("");

                setHistory((previous) => [
                    ...previous,
                    {
                        time: new Date(
                            metricData.timestamp
                        ).toLocaleTimeString(),
                        CPU: metricData.cpu.usage,
                        RAM: metricData.memory.usage
                    }
                ].slice(-20));

            } catch (error) {
                if (active) {
                    if (error.status === 401) {
                        onLogout();
                    } else {
                        setError(error.message);
                    }
                }
            } finally {
                busy = false;
            }
        }

        loadData();

        const interval = setInterval(loadData, 5000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [session.token, onLogout]);

    return (
        <div className="dashboard">
            <header>
                <div>
                    <h1>CloudDashboard</h1>
                    <p>Infrastructure Monitoring</p>
                </div>

                <div className="header-user">
                    <span>{session.user.name}</span>
                    <button onClick={onLogout}>Logout</button>
                </div>
            </header>

            <main>
                <h2>Infrastructure Overview</h2>
<AwsOverview token={session.token} />
<AwsCostPanel token={session.token} />
<CloudWatchPanel token={session.token} />
<OptimizationPanel token={session.token} />
<AlertsPanel metrics={metrics} />

                <p className="subtitle">
                    {health?.status === "operational"
                        ? "● All systems operational"
                        : "Checking service health..."}
                </p>

                {error && <p className="notice">{error}</p>}

                <section className="metrics">
                    <MetricCard
                        title="CPU Utilization"
                        value={metrics?.cpu.usage}
                        detail={`${metrics?.cpu.cores || "--"} CPU cores`}
                        color="#60a5fa"
                    />

                    <MetricCard
                        title="RAM Usage"
                        value={metrics?.memory.usage}
                        detail={metrics
                            ? `${metrics.memory.used} / ${metrics.memory.total} GB`
                            : "Loading..."}
                        color="#34d399"
                    />

                    <MetricCard
                        title="Disk Usage"
                        value={metrics?.disk?.usage}
                        detail={metrics?.disk
                            ? `${metrics.disk.used} / ${metrics.disk.total} GB`
                            : "Loading..."}
                        color="#fbbf24"
                    />
                </section>

                <section className="panel">
                    <h2>Live Resource Usage</h2>

                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={history}>
                            <CartesianGrid stroke="#334155" />

                            <XAxis
                                dataKey="time"
                                stroke="#94a3b8"
                            />

                            <YAxis
                                domain={[0, 100]}
                                stroke="#94a3b8"
                                unit="%"
                            />

                            <Tooltip
                                contentStyle={{
                                    background: "#1e293b",
                                    border: "1px solid #334155"
                                }}
                            />

                            <Legend />

                            <Line
                                type="monotone"
                                dataKey="CPU"
                                stroke="#60a5fa"
                                strokeWidth={2}
                            />

                            <Line
                                type="monotone"
                                dataKey="RAM"
                                stroke="#34d399"
                                strokeWidth={2}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </section>

                
<div className="details-grid">
                    <section className="panel">
                        <h2>Service Health</h2>

                        {health?.services.map(service => (
                            <div className="detail-row" key={service.name}>
                                <span>{service.name}</span>

                                <span className={service.status === "up"
                                    ? "status-up"
                                    : "status-down"}>
                                    {service.status}
                                </span>
                            </div>
                        ))}
                    </section>

                    <section className="panel">
                        <h2>System Information</h2>

                        <div className="detail-row">
                            Hostname
                            <span>{metrics?.system.hostname}</span>
                        </div>

                        <div className="detail-row">
                            Platform
                            <span>{metrics?.system.platform}</span>
                        </div>

                        <div className="detail-row">
                            Architecture
                            <span>{metrics?.system.architecture}</span>
                        </div>

                        <div className="detail-row">
                            Uptime
                            <span>
                                {metrics
                                    ? `${Math.floor(metrics.system.uptime / 60)} min`
                                    : "--"}
                            </span>
                        </div>
                    </section>
                </div>

                <footer>Metrics refreshed every 5 seconds</footer>
            </main>
        </div>
    );
}

function App() {
    const [session, setSession] = useState(() => {
        try {
            return JSON.parse(
                sessionStorage.getItem("cloud-session")
            );
        } catch {
            return null;
        }
    });

    const login = (data) => {
        sessionStorage.setItem(
            "cloud-session",
            JSON.stringify(data)
        );

        setSession(data);
    };

    const logout = useCallback(() => {
        sessionStorage.removeItem("cloud-session");
        setSession(null);
    }, []);

    return session
        ? <Dashboard session={session} onLogout={logout} />
        : <Auth onLogin={login} />;
}

export default App;
