const mongoose = require("mongoose");

const PostSchema = new mongoose.Schema(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        // Changed 'text' to 'content' to match UI
        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
        // Simplified highlight to match UI payload
        highlight: {
            type: String,
            trim: true,
            maxlength: 2000,
        },
        book: {
            gutenId: { type: Number, index: true },
            title: { type: String, trim: true },
            cover: { type: String },
        },
        // Flattened these fields for easier mapping to the UI
        likesCount: {
            type: Number,
            default: 0,
        },
        commentsCount: {
            type: Number,
            default: 0,
        },
        isDeleted: {
            type: Boolean,
            default: false,
            index: true,
        },
        likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        commentsCount: { type: Number, default: 0 },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Post", PostSchema);