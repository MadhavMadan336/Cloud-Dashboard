export default function AlertsPanel({ metrics }) {
    const rules = [
        { name: "CPU", value: metrics?.cpu?.usage, warning: 70, critical: 90 },
        { name: "RAM", value: metrics?.memory?.usage, warning: 75, critical: 90 },
        { name: "Disk", value: metrics?.disk?.usage, warning: 80, critical: 95 }
    ];

    const alerts = rules
        .filter(r => typeof r.value === "number" &&
            Number.isFinite(r.value) &&
            r.value >= r.warning)
        .map(r => ({
            ...r,
            severity: r.value >= r.critical ? "Critical" : "Warning"
        }));

    const available = rules.every(r =>
        typeof r.value === "number" && Number.isFinite(r.value)
    );

    return (
        <section style={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: 12,
            padding: 24,
            margin: "20px 0"
        }}>
            <h2>Infrastructure Alerts</h2>

            <p style={{ color: "#94a3b8" }}>
                CPU, memory and disk threshold monitoring
            </p>

            <h3>Active Alerts: {alerts.length}</h3>

            {available && alerts.length === 0 && (
                <p style={{ color: "#34d399" }}>
                    All resource metrics within configured thresholds.
                </p>
            )}

            {!available && <p>Waiting for resource metrics...</p>}

            {alerts.map(alert => (
                <div key={alert.name} style={{
                    padding: 15,
                    margin: "10px 0",
                    borderRadius: 8,
                    background: "#0f172a",
                    color: alert.severity === "Critical"
                        ? "#f87171" : "#fbbf24"
                }}>
                    <strong>{alert.severity}: {alert.name}</strong>
                    <p>Current utilization: {alert.value}%</p>
                </div>
            ))}

            <small style={{ color: "#94a3b8" }}>
                Alerts update with live resource metrics.
            </small>
        </section>
    );
}
