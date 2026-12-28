const {
    EC2Client,
    DescribeVolumesCommand,
    DescribeAddressesCommand,
    DescribeInstancesCommand
} = require("@aws-sdk/client-ec2");

const REGIONS = [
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

const cache = new Map();
const TTL = 5 * 60 * 1000;

async function paginate(client, Command, params, extract) {
    let items = [];
    let token;

    for (let page = 0; page < 5; page++) {
        const result = await client.send(
            new Command({
                ...params,
                MaxResults: 100,
                NextToken: token
            }),
            { abortSignal: AbortSignal.timeout(8000) }
        );

        items.push(...extract(result));
        token = result.NextToken;

        if (!token) break;
    }

    return {
        items,
        limited: Boolean(token)
    };
}

async function check(type, recommendation, task) {
    try {
        const result = await task();

        return {
            type,
            status: result.limited ? "partial" : "ok",
            count: result.items.length,
            resources: result.items,
            recommendation
        };
    } catch (error) {
        return {
            type,
            status: "error",
            count: null,
            resources: [],
            error: error.name || "AWSRequestFailed"
        };
    }
}

exports.getOptimization = async (req, res) => {
    const region = req.query.region || "ap-south-1";

    if (!REGIONS.includes(region)) {
        return res.status(400).json({
            message: "Invalid AWS region"
        });
    }

    const saved = cache.get(region);

    if (saved && Date.now() - saved.time < TTL) {
        return res.json({
            ...saved.data,
            cached: true
        });
    }

    const client = new EC2Client({
        region,
        maxAttempts: 2
    });

    const checks = await Promise.all([
        check(
            "Unattached EBS Volumes",
            "Review unused storage and retention requirements.",
            async () => {
                return paginate(
                    client,
                    DescribeVolumesCommand,
                    {
                        Filters: [
                            { Name: "status", Values: ["available"] }
                        ]
                    },
                    data => (data.Volumes || []).map(v => ({
                        id: v.VolumeId,
                        sizeGB: v.Size,
                        volumeType: v.VolumeType
                    }))
                );
            }
        ),

        check(
            "Unassociated Elastic IPs",
            "Review unused public IP allocation requirements.",
            async () => {
                const data = await client.send(
                    new DescribeAddressesCommand({}),
                    { abortSignal: AbortSignal.timeout(8000) }
                );

                return {
                    items: (data.Addresses || [])
                        .filter(a =>
                            !a.AssociationId &&
                            !a.InstanceId &&
                            !a.NetworkInterfaceId
                        )
                        .map(a => ({
                            id: a.AllocationId
                        })),
                    limited: false
                };
            }
        ),

        check(
            "Stopped EC2 Instances",
            "Review stopped instances and retained storage costs.",
            async () => {
                return paginate(
                    client,
                    DescribeInstancesCommand,
                    {
                        Filters: [
                            {
                                Name: "instance-state-name",
                                Values: ["stopped"]
                            }
                        ]
                    },
                    data => (data.Reservations || [])
                        .flatMap(r => r.Instances || [])
                        .map(i => ({
                            id: i.InstanceId,
                            instanceType: i.InstanceType
                        }))
                );
            }
        )
    ]);

    client.destroy();

    const data = {
        region,
        successfulChecks: checks.filter(c => c.status === "ok").length,
        totalChecks: checks.length,
        findings: checks.reduce((n, c) => n + (c.count || 0), 0),
        checks,
        timestamp: new Date().toISOString(),
        cached: false
    };

    if (checks.every(c => c.status === "ok")) {
        cache.set(region, {
            time: Date.now(),
            data
        });
    }

    res.json(data);
};
