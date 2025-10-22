import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
  // Create hashtags table
  await knex.schema.createTable('hashtags', (table) => {
    table.increments('id').primary();
    table.string('name', 100).notNullable().unique();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.index('name');
  });

  // Create video_hashtags junction table
  await knex.schema.createTable('video_hashtags', (table) => {
    table.increments('id').primary();
    table.integer('video_id').unsigned().notNullable();
    table.integer('hashtag_id').unsigned().notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.foreign('video_id').references('id').inTable('videos').onDelete('CASCADE');
    table.foreign('hashtag_id').references('id').inTable('hashtags').onDelete('CASCADE');
    
    table.unique(['video_id', 'hashtag_id']);
    table.index('video_id');
    table.index('hashtag_id');
  });

  // Create post_hashtags junction table for community posts
  await knex.schema.createTable('post_hashtags', (table) => {
    table.increments('id').primary();
    table.integer('post_id').unsigned().notNullable();
    table.integer('hashtag_id').unsigned().notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.foreign('post_id').references('id').inTable('posts').onDelete('CASCADE');
    table.foreign('hashtag_id').references('id').inTable('hashtags').onDelete('CASCADE');
    
    table.unique(['post_id', 'hashtag_id']);
    table.index('post_id');
    table.index('hashtag_id');
  });

  // Add hashtags column to videos for storing original hashtag strings
  await knex.schema.alterTable('videos', (table) => {
    table.text('hashtags_text');
  });

  // Add hashtags column to posts for storing original hashtag strings
  await knex.schema.alterTable('posts', (table) => {
    table.text('hashtags_text');
  });
}


export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('posts', (table) => {
    table.dropColumn('hashtags_text');
  });

  await knex.schema.alterTable('videos', (table) => {
    table.dropColumn('hashtags_text');
  });

  await knex.schema.dropTableIfExists('post_hashtags');
  await knex.schema.dropTableIfExists('video_hashtags');
  await knex.schema.dropTableIfExists('hashtags');
}
