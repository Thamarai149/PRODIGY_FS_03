const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user's cart
router.get('/', authenticateToken, async (req, res) => {
    try {
        const cartItems = await db.all(`
            SELECT c.*, p.name, p.price, p.image_url, p.stock_quantity,
                   (c.quantity * p.price) as subtotal
            FROM cart c
            JOIN products p ON c.product_id = p.id
            WHERE c.user_id = ? AND p.is_active = 1
            ORDER BY c.created_at DESC
        `, [req.user.id]);

        const total = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
        const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

        res.json({
            success: true,
            cart: {
                items: cartItems,
                total: total.toFixed(2),
                itemCount
            }
        });
    } catch (error) {
        console.error('Cart fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch cart'
        });
    }
});

// Add item to cart
router.post('/add', authenticateToken, async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        if (!productId || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: 'Valid product ID and quantity are required'
            });
        }

        // Check if product exists and is active
        const product = await db.get(
            'SELECT id, stock_quantity FROM products WHERE id = ? AND is_active = 1',
            [productId]
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check stock availability
        if (product.stock_quantity < quantity) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient stock available'
            });
        }

        // Check if item already in cart
        const existingItem = await db.get(
            'SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?',
            [req.user.id, productId]
        );

        if (existingItem) {
            // Update quantity
            const newQuantity = existingItem.quantity + quantity;
            
            if (product.stock_quantity < newQuantity) {
                return res.status(400).json({
                    success: false,
                    message: 'Insufficient stock for requested quantity'
                });
            }

            await db.run(
                'UPDATE cart SET quantity = ? WHERE id = ?',
                [newQuantity, existingItem.id]
            );
        } else {
            // Add new item
            await db.run(
                'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)',
                [req.user.id, productId, quantity]
            );
        }

        res.json({
            success: true,
            message: 'Item added to cart successfully'
        });
    } catch (error) {
        console.error('Add to cart error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add item to cart'
        });
    }
});

// Update cart item quantity
router.put('/update/:id', authenticateToken, async (req, res) => {
    try {
        const { quantity } = req.body;

        if (!quantity || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: 'Valid quantity is required'
            });
        }

        // Check if cart item belongs to user
        const cartItem = await db.get(
            'SELECT c.*, p.stock_quantity FROM cart c JOIN products p ON c.product_id = p.id WHERE c.id = ? AND c.user_id = ?',
            [req.params.id, req.user.id]
        );

        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: 'Cart item not found'
            });
        }

        // Check stock availability
        if (cartItem.stock_quantity < quantity) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient stock available'
            });
        }

        await db.run(
            'UPDATE cart SET quantity = ? WHERE id = ?',
            [quantity, req.params.id]
        );

        res.json({
            success: true,
            message: 'Cart updated successfully'
        });
    } catch (error) {
        console.error('Cart update error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update cart'
        });
    }
});

// Remove item from cart
router.delete('/remove/:id', authenticateToken, async (req, res) => {
    try {
        const result = await db.run(
            'DELETE FROM cart WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cart item not found'
            });
        }

        res.json({
            success: true,
            message: 'Item removed from cart'
        });
    } catch (error) {
        console.error('Cart remove error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to remove item from cart'
        });
    }
});

// Clear entire cart
router.delete('/clear', authenticateToken, async (req, res) => {
    try {
        await db.run(
            'DELETE FROM cart WHERE user_id = ?',
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'Cart cleared successfully'
        });
    } catch (error) {
        console.error('Cart clear error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to clear cart'
        });
    }
});

module.exports = router;