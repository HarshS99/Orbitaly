import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IAdminActivity extends Document {
  actorId: Types.ObjectId;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt: Date;
}

const AdminActivitySchema = new Schema<IAdminActivity>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actorEmail: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: String, default: "" },
    details: { type: String, default: "" },
  },
  { timestamps: true }
);

AdminActivitySchema.index({ createdAt: -1 });

export const AdminActivity: Model<IAdminActivity> =
  mongoose.models.AdminActivity ||
  mongoose.model<IAdminActivity>("AdminActivity", AdminActivitySchema);
