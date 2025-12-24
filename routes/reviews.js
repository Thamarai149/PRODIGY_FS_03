const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Add review
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { productId, rating, comment } = req.body;

        if (!productId || !rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: 'Product ID and valid rating (1-5) are required'
            });
        }

        // Check if product exists
        const product = await db.get(
            'SELECT id FROM products WHERE id = ? AND is_active = 1',
            [productId]
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if user has purchased this product
        const hasPurchased = await db.get(`
            SELECT 1 FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'completed'
        `, [req.user.id, productId]);

        if (!hasPurchased) {
            return res.status(400).json({
                success: false,
                message: 'You can only review products you have purchased'
            });
        }

        // Check if user already reviewed this product
        const existingReview = await db.get(
            'SELECT id FROM reviews WHERE user_id = ? AND product_id = ?',
            [req.user.id, productId]
        );

        if (existingReview) {
            // Update existing review
            await db.run(
                'UPDATE reviews SET rating = ?, comment = ? WHERE id = ?',
                [rating, comment, existingReview.id]
            );
        } else {
            // Create new review
            await db.run(
                'INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)',
                [req.user.id, productId, rating, comment]
            );
        }

        // Update product rating
        const avgRating = await db.get(`
            SELECT AVG(rating) as avg_rating, COUNT(*) as review_count
            FROM reviews WHERE product_id = ?
        `, [productId]);

        await db.run(
            'UPDATE products SET rating = ?, review_count = ? WHERE id = ?',
            [avgRating.avg_rating, avgRating.review_count, productId]
        );

        res.json({
            success: true,
            message: existingReview ? 'Review updated successfully' : 'Review added successfully'
        });
    } catch (error) {
        console.error('Review creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add review'
        });
    }
});

// Get reviews for a product
router.get('/product/:productId', async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const reviews = await db.all(`
            SELECT r.*, u.username, u.first_name, u.last_name
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.product_id = ?
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?
        `, [req.params.productId, parseInt(limit), offset]);

        // Get total count
        const totalResult = await db.get(
            'SELECT COUNT(*) as total FROM reviews WHERE product_id = ?',
            [req.params.productId]
        );

        const total = totalResult.total;
        const totalPages = Math.ceil(total / limit);

        res.json({
            success: true,
            reviews,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalReviews: total,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Reviews fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch reviews'
        });
    }
});

// Get user's reviews
router.get('/my-reviews', authenticateToken, async (req, res) => {
    try {
        const reviews = await db.all(`
            SELECT r.*, p.name as product_name, p.image_url
            FROM reviews r
            JOIN products p ON r.product_id = p.id
            WHERE r.user_id = ?
            ORDER BY r.created_at DESC
        `, [req.user.id]);

        res.json({
            success: true,
            reviews
        });
    } catch (error) {
        console.error('User reviews fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch your reviews'
        });
    }
});

// Delete review
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const review = await db.get(
            'SELECT product_id FROM reviews WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found'
            });
        }

        await db.run(
            'DELETE FROM reviews WHERE id = ?',
            [req.params.id]
        );

        // Update product rating
        const avgRating = await db.get(`
            SELECT AVG(rating) as avg_rating, COUNT(*) as review_count
            FROM reviews WHERE product_id = ?
        `, [review.product_id]);

        await db.run(
            'UPDATE products SET rating = ?, review_count = ? WHERE id = ?',
            [avgRating.avg_rating || 0, avgRating.review_count, review.product_id]
        );

        res.json({
            success: true,
            message: 'Review deleted successfully'
        });
    } catch (error) {
        console.error('Review deletion error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete review'
        });
    }
});

module.exports = router;