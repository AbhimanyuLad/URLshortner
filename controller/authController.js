
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../prismaClient");
const UAParser = require("ua-parser-js");
const getLocation = require("../utils/getLocation");


const mainPage = (req, res) => {
    res.render("./main");
}; 


// GET REGISTER PAGE
const getRegister = (req, res) => {
    res.render("register", { error: null });
};

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const { name, email, password, confirmPassword } = req.body;

        // Validate fields
        if (!name || !email || !password || !confirmPassword) {
            return res.render("register", {
                error: "All fields are required"
            });
        }

        if (password !== confirmPassword) {
            return res.render("register", {
                error: "Passwords do not match"
            });
        }

        if (password.length < 8) {
            return res.render("register", {
                error: "Password must contain at least 8 characters"
            });
        }

        // Check whether user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() }
        });

        if (existingUser) {
            return res.render("register", {
                error: "Email is already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        await prisma.user.create({
            data: {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password: hashedPassword
            }
        });

        return res.redirect("/home/login");

    } catch (error) {
        console.error("Registration Error:", error);

        return res.status(500).render("register", {
            error: "Something went wrong. Please try again."
        });
    }
};


// GET LOGIN PAGE
const getLogin = (req, res) => {
    res.render("login", { error: null });
};


// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.render("login", {
                error: "Email and password are required"
            });
        }

        // Find user
        const user = await prisma.user.findUnique({
            where: {
                email: email.trim().toLowerCase()
            }
        });

        if (!user) {
            return res.render("login", {
                error: "Invalid email or password"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.render("login", {
                error: "Invalid email or password"
            });
        }

        const roles = user.role;

        // Generate JWT
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // Store JWT in HTTP-only cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        console.log("Login successful, redirecting to dashboard...");

        if (roles === "ADMIN"){
            console.log("going to admin dashboard")
            return res.redirect("/auth/home/admin");
        } else {
            return res.redirect("/auth/home/dashboard");
        }

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).render("login", {
            error: "Something went wrong. Please try again."
        });
    }
};


const getTheOriginalURL = async (req, res) => {
    console.log("Received request for shortCode:");
    const shortCode = req.params.shortCode;
    const parser = new UAParser(req.headers["user-agent"]);
    const browser = parser.getBrowser().name;
    const os = parser.getOS().name;
    const device = parser.getDevice().type || "Desktop";

    const ip = "1.1.1.1"; //getVisitorIP(req);  before depolyment enable this function.

    let location = {
        country: null,
        city: null
    };

    if (ip) {
        location = await getLocation.getLocation(ip);
    }
    console.log(location)

    const url = await prisma.url.findUnique({
        where: {
            shortCode: shortCode
        }
    });

    if (!url) {
        return res.status(404).render("404.ejs");
    }

   

    await prisma.url.update({
        where: {
            shortCode: shortCode
        },
        data: {
            urlclicks: {
                increment: 1
            }
        }
    });

    await prisma.urlClicked.create({
        data: {
            urlId: url.id,
            city: location.city,
            country: location.country,
            os: os || "Unknown",
            device: device || "Desktop",
            browser: browser || "Unknown"
        }
    });

    // Redirect to original website
    res.redirect(url.originalUrl);
};


const logoutUser = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.redirect("/home");
};



module.exports = {getRegister, registerUser, getLogin, loginUser, mainPage, getTheOriginalURL, logoutUser};
