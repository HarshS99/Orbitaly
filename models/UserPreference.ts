import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IUserPreference extends Document {
  userId: Types.ObjectId;
  language: "en" | "hi";
  theme: "light" | "dark";
  textScale: "normal" | "large" | "xlarge";
  interests: string[];
  zodiacSign: string;
  saveSearchHistory: boolean;
  digestFrequency: "daily" | "weekly" | "off";
  notifications: {
    consentGiven: boolean;
    breakingNews: boolean;
    dailyHoroscope: boolean;
    recommendations: boolean;
    savedTopics: boolean;
    supportTickets: boolean;
    accountSecurity: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserPreferenceSchema = new Schema<IUserPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
    textScale: { type: String, enum: ["normal", "large", "xlarge"], default: "normal" },
    interests: { type: [String], default: ["Technology", "India", "Science"] },
    zodiacSign: { type: String, default: "aries" },
    saveSearchHistory: { type: Boolean, default: true },
    digestFrequency: { type: String, enum: ["daily", "weekly", "off"], default: "daily" },
    notifications: {
      consentGiven: { type: Boolean, default: true },
      breakingNews: { type: Boolean, default: true },
      dailyHoroscope: { type: Boolean, default: true },
      recommendations: { type: Boolean, default: true },
      savedTopics: { type: Boolean, default: true },
      supportTickets: { type: Boolean, default: true },
      accountSecurity: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const UserPreference: Model<IUserPreference> =
  mongoose.models.UserPreference ||
  mongoose.model<IUserPreference>("UserPreference", UserPreferenceSchema);
