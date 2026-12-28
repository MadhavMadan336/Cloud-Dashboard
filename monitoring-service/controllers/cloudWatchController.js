const {
    CloudWatchClient,
    ListMetricsCommand,
    GetMetricDataCommand
} = require("@aws-sdk/client-cloudwatch");

const regions = [
    "ap-south-1", "ap-southeast-1", "ap-northeast-1",
    "us-east-1", "us-east-2", "us-west-2",
    "eu-west-1", "eu-central-1", "ca-central-1"
];

const cache = new Map();

const getCloudWatchMetrics = async (req, res) => {

    const region = req.query.region || "ap-south-1";

    if (!regions.includes(region)) {
        return res.status(400).json({
            message: "Unsupported AWS region"
        });
    }

    const previous = cache.get(region);

    if (previous && Date.now() - previous.time < 300000) {
        return res.json({ ...previous.data, cached: true });
    }

    const client = new CloudWatchClient({
        region,
        maxAttempts: 1
    });

    try {
        const discovery = await client.send(
            new ListMetricsCommand({
                Namespace: "AWS/EC2",
                MetricName: "CPUUtilization",
                Dimensions: [{ Name: "InstanceId" }],
                RecentlyActive: "PT3H"
            })
        );

        const metrics = (discovery.Metrics || []).slice(0, 5);

        let series = [];

        if (metrics.length > 0) {
            const response = await client.send(
                new GetMetricDataCommand({
                    StartTime: new Date(Date.now() - 3600000),
                    EndTime: new Date(),
                    ScanBy: "TimestampAscending",

                    MetricDataQueries: metrics.map((metric, i) => ({
                        Id: `cpu${i}`,
                        Label: metric.Dimensions.find(
                            d => d.Name === "InstanceId"
                        )?.Value || `Instance ${i + 1}`,

                        MetricStat: {
                            Metric: {
                                Namespace: metric.Namespace,
                                MetricName: metric.MetricName,
                                Dimensions: metric.Dimensions
                            },
                            Period: 300,
                            Stat: "Average"
                        },

                        ReturnData: true
                    }))
                })
            );

            series = (response.MetricDataResults || []).map(m => ({
                label: m.Label,
                status: m.StatusCode,
                values: (m.Values || []).map((value, index) => ({
                    time: m.Timestamps[index],
                    cpu: value
                }))
            }));
        }

        const data = {
            region,
            sampledMetrics: metrics.length,
            series,
            timestamp: new Date().toISOString(),
            discoveryLimited:
                !!discovery.NextToken ||
                (discovery.Metrics || []).length > 5
        };

        cache.set(region, {
            time: Date.now(),
            data
        });

        res.json(data);

    } catch (error) {
        res.status(502).json({
            message: "CloudWatch access unavailable",
            reason: error.name
        });
    } finally {
        client.destroy();
    }
};

module.exports = { getCloudWatchMetrics };
