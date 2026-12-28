const {
    EC2Client,
    DescribeInstancesCommand
} = require("@aws-sdk/client-ec2");

const {
    RDSClient,
    DescribeDBInstancesCommand
} = require("@aws-sdk/client-rds");

const {
    LambdaClient,
    ListFunctionsCommand
} = require("@aws-sdk/client-lambda");

const {
    ECSClient,
    ListClustersCommand
} = require("@aws-sdk/client-ecs");

const {
    DynamoDBClient,
    ListTablesCommand
} = require("@aws-sdk/client-dynamodb");

const {
    S3Client,
    ListBucketsCommand
} = require("@aws-sdk/client-s3");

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

const CACHE_TTL = 5 * 60 * 1000;

let cachedData = null;
let cacheTime = 0;
let pending = null;

// Count resources across paginated AWS responses
async function countResources(
    Client, Command, region,
    inputToken, outputToken, readCount,
    initialInput = {}
) {
    const client = new Client({
        region,
        maxAttempts: 2
    });

    try {
        let token;
        let count = 0;
        let pages = 0;

        do {
            const input = { ...initialInput };

            if (token) {
                input[inputToken] = token;
            }

            const data = await client.send(
                new Command(input),
                { abortSignal: AbortSignal.timeout(12000) }
            );

            count += readCount(data);
            token = data[outputToken];
            pages++;

            if (pages >= 100 && token) {
                return {
                    status: "partial",
                    count
                };
            }
        } while (token);

        return {
            status: "ok",
            count
        };

    } catch (error) {
        return {
            status: "unavailable",
            count: null,
            reason: error.name
        };
    } finally {
        client.destroy();
    }
}

async function scanRegion(region) {
    const [ec2, rds, lambda, ecs, dynamodb] =
        await Promise.all([

        countResources(
            EC2Client, DescribeInstancesCommand, region,
            "NextToken", "NextToken",
            data => (data.Reservations || []).reduce(
                (sum, reservation) =>
                    sum + (reservation.Instances || []).length,
                0
            ),
            {
                Filters: [{
                    Name: "instance-state-name",
                    Values: [
                        "pending", "running",
                        "stopping", "stopped"
                    ]
                }]
            }
        ),

        countResources(
            RDSClient, DescribeDBInstancesCommand, region,
            "Marker", "Marker",
            data => (data.DBInstances || []).length
        ),

        countResources(
            LambdaClient, ListFunctionsCommand, region,
            "Marker", "NextMarker",
            data => (data.Functions || []).length
        ),

        countResources(
            ECSClient, ListClustersCommand, region,
            "nextToken", "nextToken",
            data => (data.clusterArns || []).length
        ),

        countResources(
            DynamoDBClient, ListTablesCommand, region,
            "ExclusiveStartTableName",
            "LastEvaluatedTableName",
            data => (data.TableNames || []).length
        )
    ]);

    return {
        region,
        ec2,
        rds,
        lambda,
        ecs,
        dynamodb
    };
}

async function collectResources() {
    const results = [];

    // Scan three regions at a time
    for (let i = 0; i < regions.length; i += 3) {
        const batch = await Promise.all(
            regions.slice(i, i + 3).map(scanRegion)
        );

        results.push(...batch);
    }

    const s3 = await countResources(
        S3Client, ListBucketsCommand, "us-east-1",
        "ContinuationToken", "ContinuationToken",
        data => (data.Buckets || []).length,
        { MaxBuckets: 1000 }
    );

    return {
        timestamp: new Date().toISOString(),
        regions: results,
        global: { s3 }
    };
}

const getAwsResources = async (req, res) => {
    try {
        if (
            cachedData &&
            Date.now() - cacheTime < CACHE_TTL
        ) {
            return res.json({
                ...cachedData,
                cached: true
            });
        }

        if (!pending) {
            pending = collectResources()
                .then(data => {
                    cachedData = data;
                    cacheTime = Date.now();
                    return data;
                })
                .finally(() => {
                    pending = null;
                });
        }

        const data = await pending;

        res.json({
            ...data,
            cached: false
        });

    } catch {
        res.status(500).json({
            message: "Failed to collect AWS resources"
        });
    }
};

module.exports = { getAwsResources };
