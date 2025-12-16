import axios from "axios";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// cache مؤقت
let cache = {};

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

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

// جلب الأماكن من Overpass API
export const getPlaces = async (req, res) => {
  const { lat, lng, type } = req.body;

  if (!lat || !lng || !type) {
    return res.status(400).json({ message: "lat, lng and type required" });
  }

  const cacheKey = `${lat}-${lng}-${type}`;
  if (cache[cacheKey]) {
    console.log("Returning cached data");
    return res.json(cache[cacheKey]);
  }

  let amenityQuery;

  switch (type) {
    case "restaurant":
      amenityQuery = "restaurant|fast_food|food_court|ice_cream";
      break;
    case "cafe":
      amenityQuery = "pub|cafe|biergarten|bar";
      break;
    case "bank":
      amenityQuery = "atm|payment_terminal|bank|bureau_de_change";
      break;
    case "healthcare":
      amenityQuery = "clinic|dentist|doctors|hospital|pharmacy";
      break;
    case "transportation":
      amenityQuery =
        "bicycle_parking|car_rental|bus_station|taxi|parking|fuel|charging_station";
      break;
    case "worship":
      amenityQuery = "place_of_worship";
      break;
    default:
      amenityQuery = type;
  }

  try {
    const query = `[out:json];
(
  node(around:1000,${lat},${lng})[amenity~"${amenityQuery}"];
  way(around:1000,${lat},${lng})[amenity~"${amenityQuery}"];
  relation(around:1000,${lat},${lng})[amenity~"${amenityQuery}"];
);
out center;`;

    const response = await axios.post(
      "https://overpass-api.de/api/interpreter",
      query,
      {
        headers: { "Content-Type": "text/plain" },
        timeout: 15000,
      }
    );

    cache[cacheKey] = response.data.elements;
    res.json(response.data.elements);
  } catch (err) {
    console.error("Error in getPlaces:", err.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// حفظ مكان للمستخدم مع التحقق من التكرار
export const savePlace = async (req, res) => {
  try {
    const { lat, lng, name, address } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    // تحقق إذا المكان موجود مسبقًا بنفس الإحداثيات
    const exists = user.savedPlaces.some(
      p => p.lat === lat && p.lng === lng
    );
    if (exists) {
      return res.status(400).json({ msg: "This place is already saved!" });
    }

    const newPlace = { lat, lng, name, address };
    user.savedPlaces.push(newPlace);
    await user.save();

    // _id يتم إنشاؤه تلقائيًا من MongoDB
    const savedPlace = user.savedPlaces[user.savedPlaces.length - 1];

    res.json({
      msg: "Place saved",
      savedPlace: {
        _id: savedPlace._id,
        lat: savedPlace.lat,
        lng: savedPlace.lng,
        name: savedPlace.name,
        address: savedPlace.address,
        userId: user._id,
        username: user.username
      }
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};






export const getSavedPlaces = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    // استرجاع كل الأماكن مع osmId وبيانات المستخدم
    const places = user.savedPlaces.map(p => ({
      osmId: p.osmId,       // مهم لمطابقة الـ frontend
      lat: p.lat,
      lng: p.lng,
      name: p.name,
      address: p.address,
      _id: p._id,           // ID من MongoDB
      createdAt: p.createdAt,
      userId: user._id,
      username: user.username
    }));

    res.json(places);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};



// حذف مكان محفوظ حسب _id
export const deletePlace = async (req, res) => {
  try {
    const { placeId } = req.params; // ID المكان المحفوظ

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    // تحقق إذا المكان موجود
    const placeIndex = user.savedPlaces.findIndex(
      p => p._id.toString() === placeId
    );
    if (placeIndex === -1) {
      return res.status(404).json({ msg: "Place not found" });
    }

    // حذف المكان
    const deletedPlace = user.savedPlaces.splice(placeIndex, 1)[0];
    await user.save();

    res.json({ 
      msg: "Place deleted successfully", 
      deletedPlaceId: deletedPlace._id 
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};
