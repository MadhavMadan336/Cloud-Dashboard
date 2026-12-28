import { useState } from "react";

const regions = [
    "ap-south-1",
    "ap-southeast-1",
    "ap-northeast-1",
    "us-east-1",
    "us-east-2",
    "us-west-2",
    "eu-west-1",
    "eu-central-1",
    "ca-central-1"
];

export default function OptimizationPanel({ token }) {
    const [region, setRegion] = useState("ap-south-1");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function scan() {
        setLoading(true);
        setError("");
        setData(null);

        try {
            const response = await fetch(
                `/api/aws/optimization?region=${encodeURIComponent(region)}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Request failed: ${response.status}`);
            }

            setData(await response.json());
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section style={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: 12,
            padding: 24,
            margin: "20px 0"
        }}>
            <h2>AWS Cost Optimization</h2>

            <p style={{ color: "#94a3b8" }}>
                Resource efficiency and optimization recommendations
            </p>

            <div style={{
                display: "flex",
                gap: 12,
                margin: "18px 0",
                flexWrap: "wrap"
            }}>
                <select
                    value={region}
                    disabled={loading}
                    onChange={e => {
                        setRegion(e.target.value);
                        setData(null);
                        setError("");
                    }}
                >
                    {regions.map(r => (
                        <option key={r} value={r}>{r}</option>
                    ))}
                </select>

                <button onClick={scan} disabled={loading}>
                    {loading ? "Scanning..." : "Scan Resources"}
                </button>
            </div>

            {error && <p style={{ color: "#f87171" }}>{error}</p>}

            {data && (
                <>
                    <h3>{data.findings} potential optimization findings</h3>

                    <p>
                        {data.successfulChecks}/{data.totalChecks}
                        {" checks successful"}
                    </p>

                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 14
                    }}>
                        {data.checks.map(check => (
                            <div key={check.type} style={{
                                background: "#0f172a",
                                padding: 16,
                                border: "1px solid #334155",
                                borderRadius: 10
                            }}>
                                <p>{check.type}</p>

                                <h2 style={{
                                    color: check.status !== "ok"
                                        ? "#fbbf24"
                                        : check.count > 0
                                            ? "#fbbf24"
                                            : "#34d399"
                                }}>
                                    {check.count ?? "Unavailable"}
                                </h2>

                                <small>
                                    {check.status === "error"
                                        ? `Check failed: ${check.error}`
                                        : check.recommendation}
                                </small>

                                {check.status === "partial" &&
                                    <p>Partial scan results</p>
                                }

                                {check.resources.map(resource => (
                                    <p key={resource.id}>
                                        <small>{resource.id}</small>
                                    </p>
                                ))}
                            </div>
                        ))}
                    </div>

                    {data.findings === 0 &&
                        data.successfulChecks === data.totalChecks &&
                        <p style={{ color: "#34d399" }}>
                            No optimization candidates detected in this region.
                        </p>
                    }

                    <small style={{ color: "#94a3b8" }}>
                        Read-only analysis. No resources are modified.
                    </small>
                </>
            )}
        </section>
    );
}
