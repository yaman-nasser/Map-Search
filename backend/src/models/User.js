import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },

  firstLocation: {
    lat: { type: Number },
    lng: { type: Number },
  },

  savedPlaces: [
    {
      osmId: { type: Number, required: false },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      name: { type: String },
      address: { type: String },
      createdAt: { type: Date, default: Date.now }
    }
  ]
});

export default mongoose.model("User", userSchema);
