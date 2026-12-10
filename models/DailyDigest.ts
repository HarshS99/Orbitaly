import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IDailyDigest extends Document {
  userId: Types.ObjectId;
  digestDate: string;
  language: "en" | "hi";
  zodiacSign: string;
  topStories: Array<{ title: string; category: string; sourceName: string; url: string }>;
  techHighlights: Array<{ title: string; sourceName: string; url: string }>;
  businessUpdates: Array<{ title: string; sourceName: string; url: string }>;
  horoscopeSummary: string;
  createdAt: Date;
}

const DailyDigestSchema = new Schema<IDailyDigest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    digestDate: { type: String, required: true },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    zodiacSign: { type: String, default: "aries" },
    topStories: { type: [{ title: String, category: String, sourceName: String, url: String }], default: [] },
    techHighlights: { type: [{ title: String, sourceName: String, url: String }], default: [] },
    businessUpdates: { type: [{ title: String, sourceName: String, url: String }], default: [] },
    horoscopeSummary: { type: String, default: "" },
  },
  { timestamps: true }
);

DailyDigestSchema.index({ userId: 1, digestDate: 1, language: 1 }, { unique: true });

export const DailyDigest: Model<IDailyDigest> =
  mongoose.models.DailyDigest ||
  mongoose.model<IDailyDigest>("DailyDigest", DailyDigestSchema);
