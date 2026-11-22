const generateCode = require("../Generator/generateUrl");
const crypto = require("crypto");
const prisma = require("../prismaClient");
const QRCode = require("qrcode");
const jwt = require("jsonwebtoken");



const getURLConverterPage = async (req, res) => {
    try {
        console.log("Dashboard controller executed");
        const userId = req.user.id;

        const currentPage = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 10;
        const skip = (currentPage - 1) * limit;

        const userFilter = { userId };

        // Count only this user's URLs
        const totalRecords = await prisma.url.count({
            where: userFilter
        });

        const totalPages = Math.ceil(totalRecords / limit);

        const [
            totalUrls,
            activeUrls,
            expiredUrls,
            clickResult,
            details
        ] = await Promise.all([

            // Total URLs
            prisma.url.count({
                where: userFilter
            }),

            // Active URLs
            prisma.url.count({
                where: {
                    ...userFilter,
                    OR: [
                        { expiresOn: null },
                        { expiresOn: { gt: new Date() } }
                    ]
                }
            }),

            // Expired URLs
            prisma.url.count({
                where: {
                    ...userFilter,
                    expiresOn: { lte: new Date() }
                }
            }),

            // Total clicks
            prisma.url.aggregate({
                where: userFilter,
                _sum: {
                    urlclicks: true
                }
            }),

            // Paginated URL records
            prisma.url.findMany({
                where: userFilter,
                skip,
                take: limit,
                orderBy: {
                    createdAt: "desc"
                }
            })
        ]);

        const urlclicks = clickResult._sum.urlclicks || 0;
        console.log("fetched details");
        res.render("dashboard.ejs", {error: req.query.error, details, totalUrls, activeUrls, expiredUrls, urlclicks, totalPages, totalRecords, currentPage});

    } catch (error) {
        console.error(error);
        res.status(500).send("Unable to load URL records");
    }
};




const renderAnalysisPageTHroughHomePage = async (req, res) => {
    const shortCode = req.query.shortcode;
    console.log(shortCode);

     const whereCondition = {
            shortCode: shortCode
        };

        // Restrict ownership only for normal users
    if (req.user.role !== "ADMIN") {
        whereCondition.userId = req.user.id;
    }

    const getAllDetailsOfAnalytics = await prisma.url.findUnique({
        where: whereCondition,
        include: {
            urlClicks: {
                orderBy: {
                    clickedAt: "desc"
                }
            }
        }
    });
    console.log(getAllDetailsOfAnalytics);
    const clicksJson = JSON.stringify(
        getAllDetailsOfAnalytics.urlClicks
    ).replace(/</g, "\\u003c");

    res.render("analysis", {getAllDetailsOfAnalytics, clicksJson});
};



const generateShortURLAndStoreOriginalAndShortURLInDB = async (req, res) => {
    try {
        const userId = req.user.id;
        var myUrl = new URL(req.body.url);
        var originalUrl = myUrl.href;

        var expiryDate = req.body.expiryDate;
        var expiryTime = req.body.expiryTime;

        // Checking expiry date and time
        var expiresOn = null;

        if (expiryDate && expiryTime) {
            expiresOn = new Date(`${expiryDate}T${expiryTime}`);

            if (expiresOn <= new Date()) {
                throw new Error("Please select a future expiry date and time");
            }
        }

        // Check whether URL already exists and is active
        const existingUrl = await prisma.url.findFirst({
            where: {
                userId: userId,
                originalUrl: originalUrl,
                expiresOn: {
                    gt: new Date()
                }
            }
        });

        if (existingUrl) {
            return res.redirect("/?error=alreadyExists");
        }

        var code = generateCode(5, true, true);
        // Generating short URL
        var shortUrl = "http://localhost:3000/" + code;
        var id = crypto.randomUUID();

        await prisma.url.create({
            data: {
                id: id,
                originalUrl: originalUrl,
                shortCode: code,
                createdAt: new Date(),
                expiresOn: expiresOn,
                userId: userId
            }
        });

        res.redirect("/auth/home/dashboard");

    } catch (error) {
        console.error(error);
        res.status(500).send(error.message || "Unable to shorten URL");
    }
};




const generateQRCodeForShortenedURL = async (req, res) => {
    try {
        const shortCode = req.query.shortcode;

        const whereCondition = {
            shortCode: shortCode
        };

        // Only restrict ownership for normal users
        if (req.user.role !== "ADMIN") {
            whereCondition.userId = req.user.id;
        }

        const url = await prisma.url.findFirst({
            where:whereCondition
        });

        if (!url) {
            return res.status(404).render("404");
        }

        const shortUrl = `http://localhost:3000/${shortCode}`;

        const qrCode = await QRCode.toDataURL(shortUrl);

        res.render("QRcode", { qrCode });

    } catch (error) {
        console.error(error);
        res.status(500).send("Unable to generate QR code");
    }
};



// Edit Profile Page
const getEditProfile = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: req.user.id
            }
        });

        if (!user) {
            return res.status(404).send("User not found");
        }

        return res.render("editProfile", {
            user,
            error: null
        });

    } catch (error) {
        console.error("Edit Profile Error:", error);
        return res.status(500).send("Something went wrong");
    }
};



// Update Profile
const updateProfile = async (req, res) => {
    try {
        const { name, email } = req.body;
        console.log("Update Profile Request Body:", req.body);
        // Basic validation
        if (!name || !email) {
            const user = await prisma.user.findUnique({
                where: { id: req.user.id }
            });

            return res.status(400).render("editProfile", {
                user,
                error: "Name and email are required."
            });
        }

        const updatedName = name.trim();
        const updatedEmail = email.trim().toLowerCase();


        // Check whether another user already has this email
        const existingUser = await prisma.user.findUnique({
            where: { email: updatedEmail }
        });

        if (existingUser && existingUser.id !== req.user.id) {
            const user = await prisma.user.findUnique({
                where: { id: req.user.id }
            });

            return res.status(409).render("editProfile", {
                user,
                error: "This email address is already registered."
            });
        }

        // Update only the logged-in user's profile
        const updatedUser = await prisma.user.update({
            where: {
                id: req.user.id
            },
            data: {
                name: updatedName,
                email: updatedEmail
            }
        });

        // Refresh JWT so the updated email is reflected in the session
        const token = jwt.sign(
            {
                id: updatedUser.id,
                email: updatedUser.email,
                role: updatedUser.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        console.log("Profile updated successfully:", updatedUser);

        return res.redirect("/auth/home/dashboard");

    } catch (error) {
        console.error("Update Profile Error:", error);

        if (error.code === "P2002") {
            const user = await prisma.user.findUnique({
                where: { id: req.user.id }
            });

            return res.status(409).render("editProfile", {
                user,
                error: "This email address is already registered."
            });
        }

        return res.status(500).send("Unable to update profile");
    }
};




const aboutURLshortner = (req, res) => {
    res.render("about.ejs");
};





module.exports = {getEditProfile, updateProfile, getURLConverterPage, generateShortURLAndStoreOriginalAndShortURLInDB, renderAnalysisPageTHroughHomePage, generateQRCodeForShortenedURL, aboutURLshortner};