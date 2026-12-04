const express = require("express");
const path = require("path");
const products = require("./products");
const app = express();
const port = 3000;

app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));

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

app.get("/login", (req, res) => {
    res.render("login");
});

app.get("/register", (req, res) => {
    res.render("register");
});

app.get("/profile", (req, res) => {
    res.render("profile");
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