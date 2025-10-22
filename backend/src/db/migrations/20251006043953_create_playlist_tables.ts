import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("playlists", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.string("name").notNullable();
    table.text("description");
    table.timestamps(true, true);
  });

  await knex.schema.createTable("playlist_videos", (table) => {
    table.increments("id").primary();
    table.integer("playlist_id").unsigned().references("id").inTable("playlists").onDelete("CASCADE");
    table.integer("video_id").unsigned().references("id").inTable("videos").onDelete("CASCADE");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["playlist_id", "video_id"]);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("playlist_videos");
  await knex.schema.dropTableIfExists("playlists");
}