import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface INotification extends Document {
  userId: Types.ObjectId;
  type:
    | "breaking_news"
    | "daily_horoscope"
    | "recommendation"
    | "saved_topic"
    | "support_ticket"
    | "security"
    | "system";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: [
        "breaking_news",
        "daily_horoscope",
        "recommendation",
        "saved_topic",
        "support_ticket",
        "security",
        "system",
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 500 },
    link: { type: String, default: "" },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
