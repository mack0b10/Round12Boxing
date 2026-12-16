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

app.get("/", (req, res) => {
    res.render("index");
});

app.get("/products", (req, res) => {
    res.render("products", { products });
});

app.get("/product", (req, res) => {
    res.redirect("/products/training-gloves");
});

app.get("/products/:id", (req, res) => {
    const product = products.find(p => p.id === req.params.id);

    if (!product) {
        return res.status(404).send("Product not found");
    }

    res.render("products/detail", { product });
});

app.get("/cart", (req, res) => {
    res.render("cart");
});

app.get("/checkout", (req, res) => {
    res.render("checkout");
});

app.get("/register", (req, res) => {
    res.render("register");
});

app.post("/register", (req, res) => {
    const name = req.body.name;
    const password = req.body.password;

    if (!name || !password) {
        return res.status(400).send("Name and password are required");
    }

    const passwordHash = bcrypt.hashSync(password, 10);

    try {
        const result = db
            .prepare(`
                INSERT INTO users (name, password_hash)
                VALUES (?, ?)
            `)
            .run(name, passwordHash);

        req.session.userId = result.lastInsertRowid;
        req.session.userName = name;

        res.redirect("/profile");
    } catch (error) {
        res.status(400).send("User already exists");
    }
});

app.get("/login", (req, res) => {
    res.render("login");
});

app.post("/login", (req, res) => {
    const name = req.body.name;
    const password = req.body.password;

    const user = db
        .prepare("SELECT * FROM users WHERE name = ?")
        .get(name);

    if (!user) {
        return res.status(401).send("Invalid username or password");
    }

    const passwordMatches = bcrypt.compareSync(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        return res.status(401).send("Invalid username or password");
    }

    req.session.userId = user.user_id;
    req.session.userName = user.name;

    res.redirect("/profile");
});

app.get("/profile", (req, res) => {
    if (!req.session.userId) {
        return res.redirect("/login");
    }

    res.render("profile", {
        name: req.session.userName
    });
});

app.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/login");
    });
});

app.get("/about", (req, res) => {
    res.render("about");
});

app.get("/faq", (req, res) => {
    res.render("faq");
});

app.get("/search", (req, res) => {
    res.render("search");
});

app.listen(port, () => {
    console.log(`http://localhost:${port}`);
});