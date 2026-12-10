import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IHoroscope extends Document {
  userId?: Types.ObjectId | null;
  sign: string;
  period: "daily" | "weekly" | "monthly" | "yearly";
  periodKey: string;
  language: "en" | "hi";
  overview: string;
  career: string;
  relationships: string;
  wellness: string;
  luckyColor: string;
  luckyNumber: number;
  planetaryTransitNote: string;
  isSavedByUser: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const HoroscopeSchema = new Schema<IHoroscope>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    sign: { type: String, required: true, lowercase: true, index: true },
    period: {
      type: String,
      enum: ["daily", "weekly", "monthly", "yearly"],
      required: true,
      index: true,
    },
    periodKey: { type: String, required: true, index: true },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    overview: { type: String, required: true },
    career: { type: String, required: true },
    relationships: { type: String, required: true },
    wellness: { type: String, required: true },
    luckyColor: { type: String, required: true },
    luckyNumber: { type: Number, required: true },
    planetaryTransitNote: { type: String, required: true },
    isSavedByUser: { type: Boolean, default: false },
  },
  { timestamps: true }
);

HoroscopeSchema.index({ sign: 1, period: 1, periodKey: 1, language: 1, userId: 1 });

export const Horoscope: Model<IHoroscope> =
  mongoose.models.Horoscope || mongoose.model<IHoroscope>("Horoscope", HoroscopeSchema);
