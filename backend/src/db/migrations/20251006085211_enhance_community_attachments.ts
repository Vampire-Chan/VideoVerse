import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // Add attachments support to posts
  await knex.schema.createTable("post_attachments", (table) => {
    table.increments("id").primary();
    table.integer("post_id").unsigned().references("id").inTable("posts").onDelete("CASCADE");
    table.string("type").notNullable(); // 'image', 'gif', 'webp', 'video'
    table.string("url").notNullable();
    table.string("thumbnail_url");
    table.integer("width");
    table.integer("height");
    table.integer("duration"); // for videos
    table.bigInteger("size"); // file size in bytes
    table.string("mime_type");
    table.integer("order").defaultTo(0); // for sorting attachments
    table.timestamp("created_at").defaultTo(knex.fn.now());
  });

  // Add mentions table
  await knex.schema.createTable("mentions", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE"); // mentioned user
    table.integer("mentioned_by").unsigned().references("id").inTable("users").onDelete("CASCADE"); // who mentioned
    table.string("entity_type").notNullable(); // 'post', 'comment', 'video_comment'
    table.integer("entity_id").unsigned().notNullable();
    table.boolean("is_read").defaultTo(false);
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.index(["user_id", "is_read"]);
    table.index(["entity_type", "entity_id"]);
  });

  // Add hashtags table
  await knex.schema.createTable("hashtags", (table) => {
    table.increments("id").primary();
    table.string("tag").notNullable().unique();
    table.integer("usage_count").defaultTo(1);
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());
    table.index("tag");
  });

  // Add hashtag associations table
  await knex.schema.createTable("hashtag_associations", (table) => {
    table.increments("id").primary();
    table.integer("hashtag_id").unsigned().references("id").inTable("hashtags").onDelete("CASCADE");
    table.string("entity_type").notNullable(); // 'post', 'video', 'comment'
    table.integer("entity_id").unsigned().notNullable();
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["hashtag_id", "entity_type", "entity_id"]);
    table.index(["entity_type", "entity_id"]);
  });

  // Add comment likes table
  await knex.schema.createTable("comment_likes", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("comment_id").unsigned().references("id").inTable("comments").onDelete("CASCADE");
    table.boolean("is_like").notNullable(); // true = like, false = dislike
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["user_id", "comment_id"]);
    table.index(["comment_id", "is_like"]);
  });

  // Add post comment likes table
  await knex.schema.createTable("post_comment_likes", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("comment_id").unsigned().references("id").inTable("post_comments").onDelete("CASCADE");
    table.boolean("is_like").notNullable();
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["user_id", "comment_id"]);
    table.index(["comment_id", "is_like"]);
  });

  // Add quoted post reference to posts
  await knex.schema.table("posts", (table) => {
    table.integer("quoted_post_id").unsigned().references("id").inTable("posts").onDelete("SET NULL");
    table.integer("quoted_video_id").unsigned().references("id").inTable("videos").onDelete("SET NULL");
  });

  // Add watch history table
  await knex.schema.createTable("watch_history", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("video_id").unsigned().references("id").inTable("videos").onDelete("CASCADE");
    table.integer("watch_duration").defaultTo(0); // seconds watched
    table.boolean("completed").defaultTo(false); // watched till end
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());
    table.index(["user_id", "created_at"]);
    table.index("video_id");
  });

  // Add watch later table
  await knex.schema.createTable("watch_later", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("video_id").unsigned().references("id").inTable("videos").onDelete("CASCADE");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["user_id", "video_id"]);
    table.index("user_id");
  });

  // Add liked videos table (separate from video_likes for easier querying)
  await knex.schema.createTable("user_liked_videos", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("video_id").unsigned().references("id").inTable("videos").onDelete("CASCADE");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.unique(["user_id", "video_id"]);
    table.index(["user_id", "created_at"]);
  });

  // Add downloaded videos table
  await knex.schema.createTable("downloaded_videos", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("video_id").unsigned().references("id").inTable("videos").onDelete("CASCADE");
    table.string("quality").notNullable(); // '1080p', '720p', etc.
    table.bigInteger("file_size");
    table.timestamp("downloaded_at").defaultTo(knex.fn.now());
    table.unique(["user_id", "video_id", "quality"]);
    table.index("user_id");
  });

  // Add playlist folders
  await knex.schema.createTable("playlist_folders", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.integer("parent_folder_id").unsigned().references("id").inTable("playlist_folders").onDelete("CASCADE");
    table.string("name").notNullable();
    table.text("description");
    table.integer("order").defaultTo(0);
    table.timestamps(true, true);
    table.index(["user_id", "parent_folder_id"]);
  });

  // Add folder_id to playlists
  await knex.schema.table("playlists", (table) => {
    table.integer("folder_id").unsigned().references("id").inTable("playlist_folders").onDelete("SET NULL");
    table.string("visibility").defaultTo("private"); // 'public', 'unlisted', 'private'
    table.integer("order").defaultTo(0); // order within folder
  });

  // Add order to playlist_videos
  await knex.schema.table("playlist_videos", (table) => {
    table.integer("order").defaultTo(0);
  });

  // Add likes/dislikes counts to comments for faster queries
  await knex.schema.table("comments", (table) => {
    table.integer("likes_count").defaultTo(0);
    table.integer("dislikes_count").defaultTo(0);
    table.integer("replies_count").defaultTo(0);
  });

  // Add likes/dislikes counts to post_comments
  await knex.schema.table("post_comments", (table) => {
    table.integer("likes_count").defaultTo(0);
    table.integer("dislikes_count").defaultTo(0);
    table.integer("replies_count").defaultTo(0);
  });

  // Add comment count to posts
  await knex.schema.table("posts", (table) => {
    table.integer("comments_count").defaultTo(0);
    table.integer("likes_count").defaultTo(0);
  });
}

export async function down(knex: Knex): Promise<void> {
  // Drop tables in reverse order
  await knex.schema.table("posts", (table) => {
    table.dropColumn("comments_count");
    table.dropColumn("likes_count");
    table.dropColumn("quoted_post_id");
    table.dropColumn("quoted_video_id");
  });

  await knex.schema.table("post_comments", (table) => {
    table.dropColumn("likes_count");
    table.dropColumn("dislikes_count");
    table.dropColumn("replies_count");
  });

  await knex.schema.table("comments", (table) => {
    table.dropColumn("likes_count");
    table.dropColumn("dislikes_count");
    table.dropColumn("replies_count");
  });

  await knex.schema.table("playlist_videos", (table) => {
    table.dropColumn("order");
  });

  await knex.schema.table("playlists", (table) => {
    table.dropColumn("folder_id");
    table.dropColumn("visibility");
    table.dropColumn("order");
  });

  await knex.schema.dropTableIfExists("playlist_folders");
  await knex.schema.dropTableIfExists("downloaded_videos");
  await knex.schema.dropTableIfExists("user_liked_videos");
  await knex.schema.dropTableIfExists("watch_later");
  await knex.schema.dropTableIfExists("watch_history");
  await knex.schema.dropTableIfExists("post_comment_likes");
  await knex.schema.dropTableIfExists("comment_likes");
  await knex.schema.dropTableIfExists("hashtag_associations");
  await knex.schema.dropTableIfExists("hashtags");
  await knex.schema.dropTableIfExists("mentions");
  await knex.schema.dropTableIfExists("post_attachments");
}

