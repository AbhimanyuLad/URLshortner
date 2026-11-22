
const express = require("express");
const router = express.Router();

const {getRegister, registerUser, getLogin, loginUser, mainPage, getTheOriginalURL, logoutUser} = require("../controller/authController");

//home
router.get("/home", mainPage);

// Registration routes
router.get("/home/register", getRegister);
router.post("/home/register", registerUser);

// Login routes
router.get("/home/login", getLogin);
router.post("/home/login", loginUser);

router.get("/:shortCode", getTheOriginalURL);

router.post("/home/logout", logoutUser);



module.exports = router;
