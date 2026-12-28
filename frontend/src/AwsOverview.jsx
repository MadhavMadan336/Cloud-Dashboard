import { useState, useEffect, useCallback } from "react";

const serviceNames = {
    ec2: "EC2",
    rds: "RDS",
    lambda: "Lambda",
    ecs: "ECS",
    dynamodb: "DynamoDB"
};

export default function AwsOverview({ token }) {
    const [data, setData] = useState(null);
    const [region, setRegion] = useState("ap-south-1");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadResources = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/aws/resources", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "AWS connection unavailable"
                );
            }

            setData(result);

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        loadResources();
    }, [loadResources]);

    const selected = data?.regions.find(
        item => item.region === region
    );

    const count = (value) => {
        if (!value || value.count == null) {
            return "Unavailable";
        }

        return value.status === "partial"
            ? `${value.count}+`
            : value.count;
    };

    const checks = data
        ? [
            ...data.regions.flatMap(r =>
                Object.keys(serviceNames).map(key => r[key])
            ),
            data.global.s3
        ]
        : [];

    const successful = checks.filter(
        check => check.status === "ok"
    ).length;

    return (
        <section className="panel aws-panel">
            <div className="aws-header">
                <div>
                    <h2>AWS Cloud Resources</h2>
                    <p className="subtitle">
                        {data
                            ? `${data.regions.length} regions · ${successful}/${checks.length} checks successful`
                            : "Multi-region AWS inventory"}
                    </p>
                </div>

                <button
                    onClick={loadResources}
                    disabled={loading}
                >
                    {loading ? "Scanning..." : "Refresh AWS"}
                </button>
            </div>

            {error && <p className="notice">{error}</p>}

            <label>
                Select AWS Region
                <select
                    value={region}
                    onChange={e => setRegion(e.target.value)}
                >
                    {data?.regions.map(item => (
                        <option
                            key={item.region}
                            value={item.region}
                        >
                            {item.region}
                        </option>
                    ))}
                    {!data && (
                        <option value="ap-south-1">
                            ap-south-1
                        </option>
                    )}
                </select>
            </label>

            <div className="aws-grid">
                {Object.entries(serviceNames).map(([key, name]) => (
                    <div className="aws-card" key={key}>
                        <p>{name} Resources</p>
                        <h2>{count(selected?.[key])}</h2>
                        <small>
                            {selected?.[key]?.reason ||
                             selected?.[key]?.status ||
                             "Waiting"}
                        </small>
                    </div>
                ))}

                <div className="aws-card">
                    <p>S3 Buckets (Global)</p>
                    <h2>{count(data?.global.s3)}</h2>
                </div>
            </div>

            {data && (
                <div className="aws-table-wrapper">
                    <h3>Regional Resource Inventory</h3>
                    <table className="aws-table">
                        <thead>
                            <tr>
                                <th>Region</th>
                                {Object.values(serviceNames).map(name => (
                                    <th key={name}>{name}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {data.regions.map(item => (
                                <tr key={item.region}>
                                    <td>{item.region}</td>

                                    {Object.keys(serviceNames).map(key => (
                                        <td key={key}>
                                            {count(item[key])}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {data && (
                <small>
                    Last scanned:{" "}
                    {new Date(data.timestamp).toLocaleString()}
                    {data.cached ? " (Cached)" : ""}
                </small>
            )}
        </section>
    );
}
