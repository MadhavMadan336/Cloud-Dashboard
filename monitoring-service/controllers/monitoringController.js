
const si = require("systeminformation");
const os = require("os");

const getMetrics = async (req, res) => {
    try {
        const [cpu, memory, disks] = await Promise.all([
            si.currentLoad(),
            si.mem(),
            si.fsSize()
        ]);

        const disk = disks.find(d => d.mount === "/") || disks[0];

        const toGB = (bytes) => {
            return Number(
                (bytes / (1024 ** 3)).toFixed(2)
            );
        };

        res.status(200).json({
            cpu: {
                usage: Number(cpu.currentLoad.toFixed(2)),
                cores: os.cpus().length
            },
            memory: {
                total: toGB(memory.total),
                used: toGB(memory.active),
                free: toGB(memory.available),
                usage: Number(
                    ((memory.active / memory.total) * 100).toFixed(2)
                )
            },
            disk: disk ? {
                total: toGB(disk.size),
                used: toGB(disk.used),
                available: toGB(disk.available),
                usage: Number(disk.use.toFixed(2)),
                mount: disk.mount
            } : null,
            system: {
                hostname: os.hostname(),
                platform: os.platform(),
                architecture: os.arch(),
                uptime: os.uptime()
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to collect system metrics"
        });
    }
};

module.exports = { getMetrics };
