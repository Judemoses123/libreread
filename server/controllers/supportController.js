const BugReport = require("../models/BugReport");

const reportBug = async (req, res) => {
    try {
        const { type, description, metadata } = req.body;
        if (!description?.trim()) return res.status(400).json({ message: "Description is required" });

        await BugReport.create({
            user: req.user?._id,
            type,
            description,
            platform: metadata?.platform,
            osVersion: metadata?.version != null ? String(metadata.version) : undefined,
        });

        res.status(201).json({ message: "Report received" });
    } catch (err) {
        res.status(500).json({ message: "Failed to save report" });
    }
};

module.exports = { reportBug };
