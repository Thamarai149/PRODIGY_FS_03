const express = require('express');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Dashboard statistics
router.get('/dashboard', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // Get total counts
        const totalUsers = await db.get('SELECT COUNT(*) as count FROM users WHERE role = "customer"');
        const totalProducts = await db.get('SELECT COUNT(*) as count FROM products WHERE is_active = 1');
        const totalOrders = await db.get('SELECT COUNT(*) as count FROM orders');
        const totalRevenue = await db.get('SELECT SUM(total_amount) as total FROM orders WHERE payment_status = "completed"');

        // Get recent orders
        const recentOrders = await db.all(`
            SELECT o.*, u.username, u.first_name, u.last_name
            FROM orders o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
            LIMIT 10
        `);

        // Get low stock products
        const lowStockProducts = await db.all(`
            SELECT * FROM products 
            WHERE is_active = 1 AND stock_quantity <= 5
            ORDER BY stock_quantity ASC
            LIMIT 10
        `);

        // Get top selling products
        const topProducts = await db.all(`
            SELECT p.name, p.image_url, SUM(oi.quantity) as total_sold
            FROM products p
            JOIN order_items oi ON p.id = oi.product_id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.status != 'cancelled'
            GROUP BY p.id
            ORDER BY total_sold DESC
            LIMIT 5
        `);

        // Get monthly sales data
        const monthlySales = await db.all(`
            SELECT 
                strftime('%Y-%m', created_at) as month,
                COUNT(*) as order_count,
                SUM(total_amount) as revenue
            FROM orders
            WHERE created_at >= date('now', '-12 months')
            GROUP BY strftime('%Y-%m', created_at)
            ORDER BY month DESC
        `);

        res.json({
            success: true,
            dashboard: {
                stats: {
                    totalUsers: totalUsers.count,
                    totalProducts: totalProducts.count,
                    totalOrders: totalOrders.count,
                    totalRevenue: totalRevenue.total || 0
                },
                recentOrders,
                lowStockProducts,
                topProducts,
                monthlySales
            }
        });
    } catch (error) {
        console.error('Dashboard fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data'
        });
    }
});

// Get all users
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 20, search } = req.query;
        const offset = (page - 1) * limit;

        let query = `
            SELECT id, username, email, first_name, last_name, phone, 
                   city, state, role, created_at
            FROM users
        `;
        let params = [];

        if (search) {
            query += ' WHERE username LIKE ? OR email LIKE ? OR first_name LIKE ? OR last_name LIKE ?';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const users = await db.all(query, params);

        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM users';
        let countParams = [];
        if (search) {
            countQuery += ' WHERE username LIKE ? OR email LIKE ? OR first_name LIKE ? OR last_name LIKE ?';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        const totalResult = await db.get(countQuery, countParams);
        const total = totalResult.total;
        const totalPages = Math.ceil(total / limit);

        res.json({
            success: true,
            users,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalUsers: total,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Users fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users'
        });
    }
});

// Update user role
router.put('/users/:id/role', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { role } = req.body;

        if (!['customer', 'admin'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be "customer" or "admin"'
            });
        }

        const result = await db.run(
            'UPDATE users SET role = ? WHERE id = ?',
            [role, req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'User role updated successfully'
        });
    } catch (error) {
        console.error('User role update error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user role'
        });
    }
});

// Get sales analytics
router.get('/analytics/sales', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { period = 'month' } = req.query;

        let dateFormat, dateRange;
        switch (period) {
            case 'day':
                dateFormat = '%Y-%m-%d';
                dateRange = "date('now', '-30 days')";
                break;
            case 'week':
                dateFormat = '%Y-%W';
                dateRange = "date('now', '-12 weeks')";
                break;
            case 'year':
                dateFormat = '%Y';
                dateRange = "date('now', '-5 years')";
                break;
            default:
                dateFormat = '%Y-%m';
                dateRange = "date('now', '-12 months')";
        }

        const salesData = await db.all(`
            SELECT 
                strftime('${dateFormat}', created_at) as period,
                COUNT(*) as order_count,
                SUM(total_amount) as revenue,
                AVG(total_amount) as avg_order_value
            FROM orders
            WHERE created_at >= ${dateRange} AND status != 'cancelled'
            GROUP BY strftime('${dateFormat}', created_at)
            ORDER BY period DESC
        `);

        res.json({
            success: true,
            salesData
        });
    } catch (error) {
        console.error('Sales analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sales analytics'
        });
    }
});

// Get product analytics
router.get('/analytics/products', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // Top selling products
        const topSelling = await db.all(`
            SELECT p.id, p.name, p.price, p.image_url,
                   SUM(oi.quantity) as total_sold,
                   SUM(oi.quantity * oi.price) as revenue
            FROM products p
            JOIN order_items oi ON p.id = oi.product_id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.status != 'cancelled'
            GROUP BY p.id
            ORDER BY total_sold DESC
            LIMIT 10
        `);

        // Category performance
        const categoryPerformance = await db.all(`
            SELECT c.name as category_name,
                   COUNT(DISTINCT p.id) as product_count,
                   SUM(oi.quantity) as total_sold,
                   SUM(oi.quantity * oi.price) as revenue
            FROM categories c
            LEFT JOIN products p ON c.id = p.category_id
            LEFT JOIN order_items oi ON p.id = oi.product_id
            LEFT JOIN orders o ON oi.order_id = o.id
            WHERE o.status != 'cancelled' OR o.status IS NULL
            GROUP BY c.id
            ORDER BY revenue DESC
        `);

        // Stock status
        const stockStatus = await db.all(`
            SELECT 
                CASE 
                    WHEN stock_quantity = 0 THEN 'Out of Stock'
                    WHEN stock_quantity <= 5 THEN 'Low Stock'
                    WHEN stock_quantity <= 20 THEN 'Medium Stock'
                    ELSE 'High Stock'
                END as stock_level,
                COUNT(*) as product_count
            FROM products
            WHERE is_active = 1
            GROUP BY stock_level
        `);

        res.json({
            success: true,
            analytics: {
                topSelling,
                categoryPerformance,
                stockStatus
            }
        });
    } catch (error) {
        console.error('Product analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch product analytics'
        });
    }
});

module.exports = router;