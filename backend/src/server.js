// استدعاء المكتبات الأساسية
import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import router from "./routes/index.js";

dotenv.config(); // تحميل ملفات البيئة

const app = express();

// تفعيل CORS للسماح للفرونت يطلب من الباك إند
app.use(cors());

// قراءة JSON من الطلبات
app.use(express.json());

// مسار API الرئيسي
app.use("/api", router);

// الاتصال بقاعدة البيانات ثم تشغيل السيرفر
mongoose.connect(process.env.MONGO_URI).then(() => {
  console.log("DB connected");
  app.listen(process.env.PORT, () =>
    console.log("Server running on " + process.env.PORT)
  );
});
