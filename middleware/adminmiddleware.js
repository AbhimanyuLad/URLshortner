const prisma = require("../prismaClient");





const getAdminDashboard = async (req, res) => {
    try {
        console.log("Admin Dashboard Controller Executed");

        const currentPage = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 10;
        const skip = (currentPage - 1) * limit;

        const [totalRecords, urls] = await Promise.all([

            // Count ALL URLs
            prisma.url.count(),

            // Fetch ALL URLs with their creator's details
            prisma.url.findMany({
                include: {
                    user: {
                        select: {
                            name: true,
                            email: true
                        }
                    }
                },
                skip,
                take: limit,
                orderBy: {
                    createdAt: "desc"
                }
            })
        ]);

        const totalPages = Math.ceil(totalRecords / limit);

        return res.render("adminDashboard.ejs", {
            urls,
            totalRecords,
            totalPages,
            currentPage
        });

    } catch (error) {
        console.error("Admin Dashboard Error:", error);
        return res.status(500).send("Unable to load admin dashboard");
    }
};


module.exports = {getAdminDashboard};