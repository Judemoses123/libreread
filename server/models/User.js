// models/User.js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        email: { type: String, unique: true },
        passwordHash: { type: String },
        name: String,
        avatar: String,
        provider: {
            type: String,
            enum: ["local", "google"],
            default: "local",
        },
        googleId: String,
    },
    { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
