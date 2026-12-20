import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";

export const prompts = sqliteTable(
  "prompts",
  {
    owner: text("owner").notNull(),
    id: text("id").notNull(),
    data: text("data").notNull(),
    updated: integer("updated").notNull(),
    saved: integer("saved", { mode: "boolean" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.owner, table.id] }),
    index("by_user_recency").on(table.owner, table.updated),
  ],
);
