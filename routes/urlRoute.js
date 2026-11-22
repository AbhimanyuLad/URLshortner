
const express = require("express");
const router = express.Router();

const validateUrl = require("../middleware/urlvalidator");
const authMiddleware = require("../middleware/authmiddleware");

const { getAdminDashboard } = require("../controller/adminController");

const {getURLConverterPage, generateShortURLAndStoreOriginalAndShortURLInDB,
    renderAnalysisPageTHroughHomePage, generateQRCodeForShortenedURL, getEditProfile, updateProfile
} = require("../controller/urlController");




router.get("/home/admin", authMiddleware, authMiddleware, getAdminDashboard);

router.get("/home/dashboard", authMiddleware, getURLConverterPage);

router.post("/home/dashboard", authMiddleware, validateUrl, generateShortURLAndStoreOriginalAndShortURLInDB);

router.get("/home/dashboard/analysis", authMiddleware, renderAnalysisPageTHroughHomePage);

router.get("/home/dashboard/qrcode", authMiddleware, generateQRCodeForShortenedURL);

router.get("/home/profile/edit", authMiddleware, getEditProfile);

router.put("/home/profile/edit", authMiddleware, updateProfile);






module.exports = router;
