import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IAdminActivity {
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt: Date;
}

export const AdminActivity: JsonModel<IAdminActivity> = createJsonModel<IAdminActivity>("admin_activity", {
  targetId: "",
  details: "",
});
