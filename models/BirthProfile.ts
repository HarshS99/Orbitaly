import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IPlanetPosition {
  planet: string;
  planetHi: string;
  sign: string;
  signHi: string;
  signIndex: number;
  degreeInSign: number;
  longitude: number;
  nakshatra: string;
  pada: number;
  house: number;
  isRetrograde: boolean;
}

export interface IBirthProfile extends Document {
  userId: Types.ObjectId;
  name: string;
  dateOfBirth: string;
  birthTime: string;
  birthPlace: string;
  latitude: number;
  longitude: number;
  timezoneOffsetMinutes: number;
  timezoneName: string;
  ayanamsa: number;
  ascendantSign: string;
  ascendantDegree: number;
  sunSign: string;
  moonSign: string;
  nakshatra: string;
  planets: IPlanetPosition[];
  houses: Array<{ house: number; sign: string; signIndex: number; startLongitude: number }>;
  engineUsed: string;
  shareToken: string;
  isPublicShare: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PlanetPositionSchema = new Schema<IPlanetPosition>(
  {
    planet: String,
    planetHi: String,
    sign: String,
    signHi: String,
    signIndex: Number,
    degreeInSign: Number,
    longitude: Number,
    nakshatra: String,
    pada: Number,
    house: Number,
    isRetrograde: Boolean,
  },
  { _id: false }
);

const BirthProfileSchema = new Schema<IBirthProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    dateOfBirth: { type: String, required: true },
    birthTime: { type: String, required: true },
    birthPlace: { type: String, required: true, trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    timezoneOffsetMinutes: { type: Number, required: true },
    timezoneName: { type: String, default: "Asia/Kolkata" },
    ayanamsa: { type: Number, required: true },
    ascendantSign: { type: String, required: true },
    ascendantDegree: { type: Number, required: true },
    sunSign: { type: String, required: true },
    moonSign: { type: String, required: true },
    nakshatra: { type: String, required: true },
    planets: { type: [PlanetPositionSchema], default: [] },
    houses: {
      type: [
        {
          house: Number,
          sign: String,
          signIndex: Number,
          startLongitude: Number,
        },
      ],
      default: [],
    },
    engineUsed: { type: String, default: "astronomy-engine" },
    shareToken: { type: String, unique: true, sparse: true },
    isPublicShare: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const BirthProfile: Model<IBirthProfile> =
  mongoose.models.BirthProfile ||
  mongoose.model<IBirthProfile>("BirthProfile", BirthProfileSchema);
