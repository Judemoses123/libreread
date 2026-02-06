// controllers/auth.controller.js
const bcrypt = require("bcrypt");
const { OAuth2Client } = require("google-auth-library");

const { signToken } = require("../utils/jwt");
const User = require("../models/User");

const googleClient = new OAuth2Client(
    process.env.GOOGLE_WEB_CLIENT_ID
);

/* ============================
   EMAIL + PASSWORD SIGNUP
   ============================ */
const signup = async (req, res) => {
    console.log("Signup request body:", req.body);
    const { name, email, password } = req.body;

    // 1️⃣ Basic validation
    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email, and password are required" });
    }

    // 2️⃣ Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(409).json({ message: "Email already registered" });
    }

    // 3️⃣ Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4️⃣ Create user
    const user = await User.create({
        name,
        email,
        passwordHash,
        provider: "local", // differentiate from Google users
    });

    // 5️⃣ Issue token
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


/* ============================
   EMAIL + PASSWORD LOGIN
   ============================ */
const login = async (req, res) => {
    console.log("Login request body:", req.body);
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Missing credentials" });
    }

    const user = await User.findOne({ email });

    // 1️⃣ User does not exist
    if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    // 2️⃣ User exists but signed up with Google
    if (user.provider === "google" && !user.passwordHash) {
        return res.status(409).json({
            message: "This account was created using Google. Please sign in with Google.",
            provider: "google",
        });
    }

    // 3️⃣ Password-based user, but no password (edge safety)
    if (!user.passwordHash) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    // 4️⃣ Compare password
    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    // 5️⃣ Success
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


/* ============================
   GOOGLE LOGIN
   ============================ */
const googleLogin = async (req, res) => {
    console.log("Google login request body:", req.body);
    const { idToken } = req.body;

    if (!idToken)
        return res.status(400).json({ message: "Missing Google token" });

    // 1️⃣ Verify token with Google
    const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_WEB_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    const {
        sub: googleId,
        email,
        name,
        picture,
    } = payload;

    // 2️⃣ Find or create user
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

    // 3️⃣ Issue YOUR token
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

/* ============================
   GET CURRENT USER (TOKEN CHECK)
   ============================ */
const getMe = async (req, res) => {
    // req.user is injected by authMiddleware
    const user = req.user;

    console.log("GetMe user:", user);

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
