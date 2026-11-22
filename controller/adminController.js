const prisma = require("../prismaClient");


const getAdminDashboard = async (req, res) => {
    try {
        // Pagination
        const currentPage = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 10;
        const skip = (currentPage - 1) * limit;
        const totalRecords = await prisma.url.count();
        const totalPages = Math.ceil(totalRecords / limit);

        // Fetch all URL records and statistics
        const [
            totalUrls,
            activeUrls,
            expiredUrls,
            clickResult,
            details
        ] = await Promise.all([

            // Total URLs
            prisma.url.count(),

            // Active URLs
            prisma.url.count({
                where: {
                    OR: [
                        { expiresOn: null },
                        { expiresOn: { gt: new Date() } }
                    ]
                }
            }),

            // Expired URLs
            prisma.url.count({
                where: {
                    expiresOn: { lte: new Date() }
                }
            }),

            // Total clicks
            prisma.url.aggregate({
            
                _sum: {
                    urlclicks: true
                }
            }),

            // Paginated URL records
            prisma.url.findMany({
    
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
        console.error("Admin Dashboard Error:", error);
        return res.status(500).send("Unable to load admin dashboard");
    }
};


module.exports = {getAdminDashboard};