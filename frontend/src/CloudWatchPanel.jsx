import { useState } from "react";

export default function CloudWatchPanel({ token }) {
    const [region, setRegion] = useState("ap-south-1");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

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

    async function loadMetrics() {
        setLoading(true);
        setError("");
        setData(null);

        try {
            const response = await fetch(
                `/api/aws/cloudwatch?region=${region}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Request failed");
            }

            setData(result);

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="panel aws-panel">

            <div className="aws-header">
                <div>
                    <h2>AWS CloudWatch</h2>
                    <p className="subtitle">
                        EC2 CPU performance monitoring
                    </p>
                </div>

                <button
                    onClick={loadMetrics}
                    disabled={loading}
                >
                    {loading ? "Loading..." : "Fetch Metrics"}
                </button>
            </div>

            <select
                value={region}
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

            {error && <p className="notice">{error}</p>}

            {data && (
                <div className="aws-card">
                    <h3>Discovered Metrics: {data.sampledMetrics}</h3>

                    {data.series.length === 0 && (
                        <p>
                            No recent EC2 CPU metrics available
                            in this region.
                        </p>
                    )}

                    {data.series.map((item, index) => (
                        <div className="detail-row" key={index}>
                            <span>{item.label}</span>
                            <span>
                                {item.values.length
                                    ? `${item.values.at(-1).cpu.toFixed(2)}%`
                                    : "No data"}
                            </span>
                        </div>
                    ))}

                    <small>
                        {data.cached
                            ? "Cached results"
                            : "CloudWatch request successful"}
                    </small>
                </div>
            )}

        </section>
    );
}
