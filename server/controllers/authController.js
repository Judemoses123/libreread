const bcrypt = require("bcrypt");
const { OAuth2Client } = require("google-auth-library");

const { signToken } = require("../utils/jwt");
const User = require("../models/User");

const googleClient = new OAuth2Client(
    process.env.GOOGLE_WEB_CLIENT_ID
);

const signup = async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email, and password are required" });
    }

    if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(409).json({ message: "Email already registered" });
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const user = await User.create({
        name,
        email,
        passwordHash,
        provider: "local",
    });

    const accessToken = signToken(user);

    res.status(201).json({
        accessToken,
        user: {
            id: user._id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
        },
    });
};

const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Missing credentials" });
    }

    const user = await User.findOne({ email });

    if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.provider === "google" && !user.passwordHash) {
        return res.status(409).json({
            message: "This account was created using Google. Please sign in with Google.",
            provider: "google",
        });
    }

    if (!user.passwordHash) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    const accessToken = signToken(user);

    res.status(200).json({
        accessToken,
        user: {
            id: user._id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
        },
    });
};

const googleLogin = async (req, res) => {
    const { idToken } = req.body;

    if (!idToken)
        return res.status(400).json({ message: "Missing Google token" });

    let payload;
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_WEB_CLIENT_ID,
        });
        payload = ticket.getPayload();
    } catch (err) {
        return res.status(401).json({ message: "Invalid Google token" });
    }

    const {
        sub: googleId,
        email,
        name,
        picture,
    } = payload;

    let user = await User.findOne({ email });

    if (!user) {
        user = await User.create({
            email,
            name,
            avatar: picture,
            googleId,
            provider: "google",
        });
    }

    const accessToken = signToken(user);

    res.status(200).json({
        accessToken,
        user: {
            id: user._id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
        },
    });
};

const getMe = async (req, res) => {
    const user = req.user;

    res.status(200).json({
        user: {
            id: user._id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
            provider: user.provider,
        },
    });
};

module.exports = {
    signup,
    login,
    googleLogin,
    getMe
};
