const express = require("express");
const path = require("path");
const products = require("./products");
const db = require("./database");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
const port = 3000;

app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

app.use(
    session({
        secret: "round12-secret",
        resave: false,
        saveUninitialized: false
    })
);

// HOME

app.get("/", (req, res) => {
    res.render("index");
});

// PRODUCTS

app.get("/products", (req, res) => {
    res.render("products", { products });
});

app.get("/product", (req, res) => {
    res.redirect("/products/training-gloves");
});

app.get("/products/:id", (req, res) => {
    const product = products.find(
        p => p.id === req.params.id
    );

    if (!product) {
        return res
            .status(404)
            .send("Product not found");
    }

    res.render("products/detail", {
        product
    });
});

// REGISTER

app.get("/register", (req, res) => {
    res.render("register");
});

app.post("/register", (req, res) => {
    const name = req.body.name;
    const password = req.body.password;

    if (!name || !password) {
        return res
            .status(400)
            .send("Name and password are required");
    }

    const passwordHash = bcrypt.hashSync(
        password,
        10
    );

    try {
        const result = db
            .prepare(`
                INSERT INTO users
                (name, password_hash)
                VALUES (?, ?)
            `)
            .run(name, passwordHash);

        req.session.userId = result.lastInsertRowid;
        req.session.userName = name;

        res.redirect("/profile");
    } catch (error) {
        res
            .status(400)
            .send("User already exists");
    }
});

// LOGIN

app.get("/login", (req, res) => {
    res.render("login");
});

app.post("/login", (req, res) => {
    const name = req.body.name;
    const password = req.body.password;

    const user = db
        .prepare(`
            SELECT *
            FROM users
            WHERE name = ?
        `)
        .get(name);

    if (!user) {
        return res
            .status(401)
            .send("Invalid username or password");
    }

    const passwordMatches =
        bcrypt.compareSync(
            password,
            user.password_hash
        );

    if (!passwordMatches) {
        return res
            .status(401)
            .send("Invalid username or password");
    }

    req.session.userId = user.user_id;
    req.session.userName = user.name;

    res.redirect("/profile");
});

// LOGOUT

app.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/login");
    });
});

// PROFILE

app.get("/profile", (req, res) => {
    if (!req.session.userId) {
        return res.redirect("/login");
    }

    res.render("profile", {
        name: req.session.userName
    });
});

// ADD TO CART

app.post("/cart/add/:id", (req, res) => {
    if (!req.session.userId) {
        return res.redirect("/login");
    }

    const product = db
        .prepare(`
            SELECT *
            FROM products
            WHERE slug = ?
        `)
        .get(req.params.id);

    if (!product) {
        return res
            .status(404)
            .send("Product not found");
    }

    const existingItem = db
        .prepare(`
            SELECT *
            FROM cart_items
            WHERE user_id = ?
            AND product_id = ?
        `)
        .get(
            req.session.userId,
            product.product_id
        );

    if (existingItem) {
        db.prepare(`
            UPDATE cart_items
            SET quantity = quantity + 1
            WHERE cart_item_id = ?
        `).run(existingItem.cart_item_id);
    } else {
        db.prepare(`
            INSERT INTO cart_items
            (user_id, product_id, quantity)
            VALUES (?, ?, 1)
        `).run(
            req.session.userId,
            product.product_id
        );
    }

    res.redirect("/cart");
});

// VIEW CART

app.get("/cart", (req, res) => {
    if (!req.session.userId) {
        return res.redirect("/login");
    }

    const items = db
        .prepare(`
            SELECT
                cart_items.cart_item_id,
                products.name,
                products.price,
                products.slug,
                cart_items.quantity
            FROM cart_items
            JOIN products
            ON cart_items.product_id = products.product_id
            WHERE cart_items.user_id = ?
            ORDER BY cart_items.cart_item_id
        `)
        .all(req.session.userId);

    let subtotal = 0;

    for (const item of items) {
        subtotal += item.price * item.quantity;
    }

    res.render("cart", {
        items,
        subtotal
    });
});

// REMOVE FROM CART

app.post(
    "/cart/remove/:cartItemId",
    (req, res) => {
        if (!req.session.userId) {
            return res.redirect("/login");
        }

        db.prepare(`
            DELETE FROM cart_items
            WHERE cart_item_id = ?
            AND user_id = ?
        `).run(
            req.params.cartItemId,
            req.session.userId
        );

        res.redirect("/cart");
    }
);

// CHECKOUT

app.get("/checkout", (req, res) => {
    if (!req.session.userId) {
        return res.redirect("/login");
    }

    res.render("checkout");
});

// OTHER PAGES

app.get("/about", (req, res) => {
    res.render("about");
});

app.get("/faq", (req, res) => {
    res.render("faq");
});

app.get("/search", (req, res) => {
    res.render("search");
});

// SERVER

app.listen(port, () => {
    console.log(`http://localhost:${port}`);
});