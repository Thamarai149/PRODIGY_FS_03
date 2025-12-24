const express = require('express');
const db = require('../database');
const { authenticateToken, requireAdmin, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Get all products with filtering and sorting
router.get('/', optionalAuth, async (req, res) => {
    try {
        const {
            category,
            search,
            minPrice,
            maxPrice,
            sortBy = 'created_at',
            sortOrder = 'DESC',
            page = 1,
            limit = 12,
            featured
        } = req.query;

        let query = `
            SELECT p.*, c.name as category_name,
                   CASE WHEN ? IS NOT NULL THEN 
                       (SELECT rating FROM reviews WHERE user_id = ? AND product_id = p.id)
                   ELSE NULL END as user_rating
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1
        `;
        
        let params = [req.user?.id, req.user?.id];
        let conditions = [];

        if (category) {
            conditions.push('p.category_id = ?');
            params.push(category);
        }

        if (search) {
            conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
            params.push(`%${search}%`, `%${search}%`);
        }

        if (minPrice) {
            conditions.push('p.price >= ?');
            params.push(minPrice);
        }

        if (maxPrice) {
            conditions.push('p.price <= ?');
            params.push(maxPrice);
        }

        if (featured === 'true') {
            conditions.push('p.featured = 1');
        }

        if (conditions.length > 0) {
            query += ' AND ' + conditions.join(' AND ');
        }

        // Sorting
        const validSortFields = ['name', 'price', 'created_at', 'rating', 'stock_quantity'];
        const validSortOrders = ['ASC', 'DESC'];
        
        if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder.toUpperCase())) {
            query += ` ORDER BY p.${sortBy} ${sortOrder.toUpperCase()}`;
        }

        // Pagination
        const offset = (page - 1) * limit;
        query += ` LIMIT ? OFFSET ?`;
        params.push(parseInt(limit), offset);

        const products = await db.all(query, params);

        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) as total
            FROM products p
            WHERE p.is_active = 1
        `;
        
        let countParams = [];
        if (conditions.length > 0) {
            countQuery += ' AND ' + conditions.join(' AND ');
            // Remove user-related params for count query
            countParams = params.slice(2, params.length - 2);
        }

        const totalResult = await db.get(countQuery, countParams);
        const total = totalResult.total;
        const totalPages = Math.ceil(total / limit);

        res.json({
            success: true,
            products,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalProducts: total,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Products fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch products'
        });
    }
});

// Get featured products
router.get('/featured', async (req, res) => {
    try {
        const products = await db.all(`
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1 AND p.featured = 1
            ORDER BY p.created_at DESC
            LIMIT 8
        `);

        res.json({
            success: true,
            products
        });
    } catch (error) {
        console.error('Featured products fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch featured products'
        });
    }
});

// Get product by ID
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const product = await db.get(`
            SELECT p.*, c.name as category_name,
                   CASE WHEN ? IS NOT NULL THEN 
                       (SELECT rating FROM reviews WHERE user_id = ? AND product_id = p.id)
                   ELSE NULL END as user_rating
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = ? AND p.is_active = 1
        `, [req.user?.id, req.user?.id, req.params.id]);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get reviews for this product
        const reviews = await db.all(`
            SELECT r.*, u.username, u.first_name, u.last_name
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.product_id = ?
            ORDER BY r.created_at DESC
        `, [req.params.id]);

        res.json({
            success: true,
            product: {
                ...product,
                images: product.images ? JSON.parse(product.images) : []
            },
            reviews
        });
    } catch (error) {
        console.error('Product fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch product'
        });
    }
});

// Create product (Admin only)
router.post('/', authenticateToken, requireAdmin, upload.array('images', 5), async (req, res) => {
    try {
        const {
            name, description, price, categoryId, stockQuantity,
            sku, weight, dimensions, featured
        } = req.body;

        if (!name || !price) {
            return res.status(400).json({
                success: false,
                message: 'Product name and price are required'
            });
        }

        const imageUrls = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];
        const mainImage = imageUrls[0] || null;

        const result = await db.run(`
            INSERT INTO products (
                name, description, price, category_id, stock_quantity,
                image_url, images, sku, weight, dimensions, featured
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            name, description, price, categoryId, stockQuantity || 0,
            mainImage, JSON.stringify(imageUrls), sku, weight, dimensions,
            featured === 'true' ? 1 : 0
        ]);

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            productId: result.id
        });
    } catch (error) {
        console.error('Product creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create product'
        });
    }
});

// Update product (Admin only)
router.put('/:id', authenticateToken, requireAdmin, upload.array('images', 5), async (req, res) => {
    try {
        const {
            name, description, price, categoryId, stockQuantity,
            sku, weight, dimensions, featured, isActive
        } = req.body;

        let updateFields = [];
        let params = [];

        if (name !== undefined) {
            updateFields.push('name = ?');
            params.push(name);
        }
        if (description !== undefined) {
            updateFields.push('description = ?');
            params.push(description);
        }
        if (price !== undefined) {
            updateFields.push('price = ?');
            params.push(price);
        }
        if (categoryId !== undefined) {
            updateFields.push('category_id = ?');
            params.push(categoryId);
        }
        if (stockQuantity !== undefined) {
            updateFields.push('stock_quantity = ?');
            params.push(stockQuantity);
        }
        if (sku !== undefined) {
            updateFields.push('sku = ?');
            params.push(sku);
        }
        if (weight !== undefined) {
            updateFields.push('weight = ?');
            params.push(weight);
        }
        if (dimensions !== undefined) {
            updateFields.push('dimensions = ?');
            params.push(dimensions);
        }
        if (featured !== undefined) {
            updateFields.push('featured = ?');
            params.push(featured === 'true' ? 1 : 0);
        }
        if (isActive !== undefined) {
            updateFields.push('is_active = ?');
            params.push(isActive === 'true' ? 1 : 0);
        }

        if (req.files && req.files.length > 0) {
            const imageUrls = req.files.map(file => `/uploads/${file.filename}`);
            updateFields.push('image_url = ?', 'images = ?');
            params.push(imageUrls[0], JSON.stringify(imageUrls));
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        updateFields.push('updated_at = CURRENT_TIMESTAMP');
        params.push(req.params.id);

        const query = `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`;
        const result = await db.run(query, params);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.json({
            success: true,
            message: 'Product updated successfully'
        });
    } catch (error) {
        console.error('Product update error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update product'
        });
    }
});

// Delete product (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await db.run(
            'UPDATE products SET is_active = 0 WHERE id = ?',
            [req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (error) {
        console.error('Product deletion error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete product'
        });
    }
});

module.exports = router;