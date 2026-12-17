const Database = require("better-sqlite3");
const products = require("./products");

const db = new Database("round12.db");

db.pragma("foreign_keys = ON");

db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL
    )
`).run();

db.prepare(`
    CREATE TABLE IF NOT EXISTS products (
        product_id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        slug TEXT
    )
`).run();

const productColumns = db
    .prepare("PRAGMA table_info(products)")
    .all();

const hasSlug = productColumns.some(column => column.name === "slug");

if (!hasSlug) {
    db.prepare(`
        ALTER TABLE products
        ADD COLUMN slug TEXT
    `).run();
}

db.prepare(`
    CREATE UNIQUE INDEX IF NOT EXISTS products_slug_index
    ON products(slug)
`).run();

db.prepare(`
    CREATE TABLE IF NOT EXISTS cart_items (
        cart_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (user_id) REFERENCES users(user_id),
        FOREIGN KEY (product_id) REFERENCES products(product_id)
    )
`).run();

const insertProduct = db.prepare(`
    INSERT INTO products (name, price, slug)
    VALUES (?, ?, ?)
    ON CONFLICT(slug)
    DO UPDATE SET
        name = excluded.name,
        price = excluded.price
`);

for (const product of products) {
    insertProduct.run(
        product.name,
        product.price,
        product.id
    );
}

module.exports = db;