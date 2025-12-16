import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// تسجيل مستخدم جديد
export const register = async (req, res) => {
  const { username, password, lat, lng } = req.body;

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Username is already taken"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      username,
      password: hashedPassword,
      firstLocation: { lat, lng },
    });

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      userId: newUser._id
    });

  } catch (err) {
    console.error("Register Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// تسجيل دخول المستخدم
export const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid)
      return res.status(400).json({ message: "Invalid password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({ token, user });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// تحديث الموقع
export const updateLocation = async (req, res) => {
  const { userId, lat, lng } = req.body;

  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { firstLocation: { lat, lng } },
      { new: true }
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: "Location updated", user });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ميدل وير المصادقة
export const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: "User not found" });

    req.user = user; // تخزين المستخدم في الطلب
    next();

  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};
