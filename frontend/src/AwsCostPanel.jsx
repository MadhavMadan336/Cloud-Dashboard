import { useState } from "react";

export default function AwsCostPanel({ token }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function loadCosts() {
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/aws/costs", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    `${result.message || "Request failed"}: ${result.reason || ""}`
                );
            }

            setData(result);

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="panel">
            <div className="aws-header">
                <div>
                    <h2>AWS Cost Explorer</h2>
                    <p className="subtitle">
                        Last 30 completed calendar days
                    </p>
                </div>

                <button
                    onClick={loadCosts}
                    disabled={loading}
                >
                    {loading ? "Loading..." : "Load AWS Costs"}
                </button>
            </div>

            <small>
                Manual billing request. AWS API charges may apply.
            </small>

            {error && <p className="notice">{error}</p>}

            {data && (
                <>
                    {data.totals.map(total => (
                        <div className="aws-card" key={total.unit}>
                            <p>Total Unblended Cost</p>
                            <h2>
                                {total.unit} {total.amount.toFixed(2)}
                            </h2>
                        </div>
                    ))}

                    {!data.totals.length && (
                        <p>No cost records returned.</p>
                    )}

                    <p>
                        {data.period.Start} to {data.period.End}
                        {data.estimated ? " (Estimated)" : ""}
                    </p>

                    {data.partial && (
                        <p className="notice">
                            Partial results due to request limit.
                        </p>
                    )}

                    {data.services.map(item => (
                        <div
                            className="detail-row"
                            key={`${item.service}-${item.unit}`}
                        >
                            <span>{item.service}</span>
                            <strong>
                                {item.unit} {item.amount.toFixed(2)}
                            </strong>
                        </div>
                    ))}

                    <small>
                        {data.cached ? "Cached data" : "Fetched from AWS"}
                    </small>
                </>
            )}
        </section>
    );
}
