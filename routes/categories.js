const express = require('express');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
    try {
        const categories = await db.all(`
            SELECT c.*, COUNT(p.id) as product_count
            FROM categories c
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            GROUP BY c.id
            ORDER BY c.name
        `);

        res.json({
            success: true,
            categories
        });
    } catch (error) {
        console.error('Categories fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch categories'
        });
    }
});

// Get category by ID
router.get('/:id', async (req, res) => {
    try {
        const category = await db.get(
            'SELECT * FROM categories WHERE id = ?',
            [req.params.id]
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            category
        });
    } catch (error) {
        console.error('Category fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch category'
        });
    }
});

// Create category (Admin only)
router.post('/', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
    try {
        const { name, description } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Category name is required'
            });
        }

        const result = await db.run(
            'INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)',
            [name, description, imageUrl]
        );

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            categoryId: result.id
        });
    } catch (error) {
        console.error('Category creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create category'
        });
    }
});

// Update category (Admin only)
router.put('/:id', authenticateToken, requireAdmin, upload.single('image'), async (req, res) => {
    try {
        const { name, description } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

        let query = 'UPDATE categories SET name = ?, description = ?';
        let params = [name, description];

        if (imageUrl) {
            query += ', image_url = ?';
            params.push(imageUrl);
        }

        query += ' WHERE id = ?';
        params.push(req.params.id);

        const result = await db.run(query, params);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category updated successfully'
        });
    } catch (error) {
        console.error('Category update error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update category'
        });
    }
});

// Delete category (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // Check if category has products
        const productCount = await db.get(
            'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
            [req.params.id]
        );

        if (productCount.count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete category with existing products'
            });
        }

        const result = await db.run(
            'DELETE FROM categories WHERE id = ?',
            [req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category deleted successfully'
        });
    } catch (error) {
        console.error('Category deletion error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete category'
        });
    }
});

module.exports = router;