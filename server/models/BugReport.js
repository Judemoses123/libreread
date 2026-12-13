const mongoose = require("mongoose");

const BugReportSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: { type: String, enum: ["Technical", "Reader", "Community", "Other"], default: "Other" },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    platform: String,
    osVersion: String,
}, { timestamps: true });

module.exports = mongoose.models.BugReport || mongoose.model("BugReport", BugReportSchema);
