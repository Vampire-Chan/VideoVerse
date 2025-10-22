import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("posts", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.text("content").notNullable();
    table.timestamps(true, true);
  });

  await knex.schema.createTable("post_likes", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("post_id").unsigned().references("id").inTable("posts").onDelete("CASCADE");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["user_id", "post_id"]);
  });

  await knex.schema.createTable("post_comments", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("post_id").unsigned().references("id").inTable("posts").onDelete("CASCADE");
    table.integer("parent_comment_id").unsigned().references("id").inTable("post_comments").onDelete("CASCADE");
    table.text("content").notNullable();
    table.timestamps(true, true);
  });
}


export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("post_comments");
  await knex.schema.dropTableIfExists("post_likes");
  await knex.schema.dropTableIfExists("posts");
}