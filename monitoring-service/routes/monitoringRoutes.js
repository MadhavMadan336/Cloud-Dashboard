
const express = require("express");
const { getMetrics } = require("../controllers/monitoringController");

const router = express.Router();

router.get("/metrics", getMetrics);

router.get("/aws/resources", require("../controllers/awsController").getAwsResources);
module.exports = router;
