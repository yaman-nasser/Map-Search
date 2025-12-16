import express from "express";

import { register, login, authMiddleware } from "../controllers/auth.js";

// import { getPlaces } from "../controllers/places.js";
import { updateLocation } from "../controllers/auth.js";

import { savePlace, getSavedPlaces ,getPlaces  } from "../controllers/places.js";

import { deletePlace } from "../controllers/places.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/places", getPlaces);
router.post("/update-location", updateLocation); // هنا route لتحديث الموقع
router.post("/save-place", authMiddleware, savePlace);
router.get("/saved-places", authMiddleware, getSavedPlaces);
router.delete("/delete-place/:placeId", authMiddleware, deletePlace);

export default router;
