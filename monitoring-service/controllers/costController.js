const {
    CostExplorerClient,
    GetCostAndUsageCommand
} = require("@aws-sdk/client-cost-explorer");

const CACHE_TTL = 24 * 60 * 60 * 1000;

let cache = null;
let cacheTime = 0;
let pending = null;

async function collectCosts() {
    const client = new CostExplorerClient({
        region: "us-east-1",
        maxAttempts: 1
    });

    const end = new Date();
    const start = new Date(end.getTime() - 30 * 86400000);

    const period = {
        Start: start.toISOString().slice(0, 10),
        End: end.toISOString().slice(0, 10)
    };

    const services = new Map();
    const totals = new Map();

    let token;
    let pages = 0;
    let estimated = false;

    try {
        do {
            const response = await client.send(
                new GetCostAndUsageCommand({
                    TimePeriod: period,
                    Granularity: "DAILY",
                    Metrics: ["UnblendedCost"],
                    GroupBy: [{
                        Type: "DIMENSION",
                        Key: "SERVICE"
                    }],
                    ...(token ? { NextPageToken: token } : {})
                }),
                { abortSignal: AbortSignal.timeout(15000) }
            );

            for (const item of response.ResultsByTime || []) {
                estimated ||= !!item.Estimated;

                for (const group of item.Groups || []) {
                    const service = group.Keys[0];
                    const metric = group.Metrics.UnblendedCost;

                    const amount = Number(metric.Amount);
                    const unit = metric.Unit;
                    const key = `${service}|${unit}`;

                    const current = services.get(key) || {
                        service,
                        unit,
                        amount: 0
                    };

                    current.amount += amount;

                    services.set(key, current);

                    totals.set(
                        unit,
                        (totals.get(unit) || 0) + amount
                    );
                }
            }

            token = response.NextPageToken;
            pages++;

        } while (token && pages < 5);

        return {
            period,
            estimated,
            partial: !!token,
            totals: [...totals].map(([unit, amount]) => ({
                unit, amount
            })),
            services: [...services.values()]
                .sort((a, b) => b.amount - a.amount),
            timestamp: new Date().toISOString()
        };

    } finally {
        client.destroy();
    }
}

const getAwsCosts = async (req, res) => {
    try {
        if (cache && Date.now() - cacheTime < CACHE_TTL) {
            return res.json({
                ...cache,
                cached: true
            });
        }

        if (!pending) {
            pending = collectCosts()
                .then(data => {
                    cache = data;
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

    } catch (error) {
        res.status(502).json({
            message: "Cost Explorer access unavailable",
            reason: error.name
        });
    }
};

module.exports = { getAwsCosts };
