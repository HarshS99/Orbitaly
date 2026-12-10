import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface ISearchHistory {
  userId: string;
  query: string;
  scope: "global" | "news" | "astrology" | "help";
  createdAt: Date;
}

export const SearchHistory: JsonModel<ISearchHistory> = createJsonModel<ISearchHistory>("search_history", {
  scope: "global",
});
