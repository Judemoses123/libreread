// utils/jwt.js
const jwt = require("jsonwebtoken");

const signToken = (user) => {
  return jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

module.exports = { signToken };
