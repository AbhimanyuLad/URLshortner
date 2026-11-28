const express = require("express");
const app = express();
const expressLayouts = require("express-ejs-layouts");

const urlRoutes = require("./routes/urlRoute");
const deleteExpiredURL = require("./Cron/deleteExpiredUrls");
const authRoute = require("./routes/publicRoute");
const cookieParser = require("cookie-parser");
const methodOverride = require("method-override");


// ----------------------------------------------------------
app.use(express.json());
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.set("views", "./views");
app.use(express.static("public"));
app.use(expressLayouts);
app.set("layout", "boilerplate");
app.use(cookieParser());
const checkUser = require("./middleware/currentuser");
app.use(checkUser);
app.use(methodOverride("_method"));

// -----------------------------------------------------------

app.use("/", authRoute);
app.use("/auth", urlRoutes);


// user: user1@gmail.com, password: Test@12345
// -----------------------------------------------------------------------

app.use((req, res) => {
    res.status(404).render('404');
});

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});

