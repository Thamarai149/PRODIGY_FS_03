const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Create order from cart
router.post('/create', authenticateToken, async (req, res) => {
    try {
        const { shippingAddress, billingAddress, paymentMethod, notes } = req.body;

        if (!shippingAddress) {
            return res.status(400).json({
                success: false,
                message: 'Shipping address is required'
            });
        }

        // Get cart items
        const cartItems = await db.all(`
            SELECT c.*, p.name, p.price, p.stock_quantity
            FROM cart c
            JOIN products p ON c.product_id = p.id
            WHERE c.user_id = ? AND p.is_active = 1
        `, [req.user.id]);

        if (cartItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Cart is empty'
            });
        }

        // Check stock availability
        for (const item of cartItems) {
            if (item.stock_quantity < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${item.name}`
                });
            }
        }

        // Calculate total
        const totalAmount = cartItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);

        // Generate order number
        const orderNumber = 'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

        // Create order
        const orderResult = await db.run(`
            INSERT INTO orders (
                user_id, order_number, total_amount, shipping_address, 
                billing_address, payment_method, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            req.user.id, orderNumber, totalAmount, 
            JSON.stringify(shippingAddress), 
            JSON.stringify(billingAddress || shippingAddress),
            paymentMethod, notes
        ]);

        const orderId = orderResult.id;

        // Create order items and update stock
        for (const item of cartItems) {
            await db.run(`
                INSERT INTO order_items (order_id, product_id, quantity, price)
                VALUES (?, ?, ?, ?)
            `, [orderId, item.product_id, item.quantity, item.price]);

            // Update product stock
            await db.run(
                'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        // Clear cart
        await db.run('DELETE FROM cart WHERE user_id = ?', [req.user.id]);

        // Add initial tracking entry
        await db.run(`
            INSERT INTO order_tracking (order_id, status, message)
            VALUES (?, ?, ?)
        `, [orderId, 'pending', 'Order placed successfully']);

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            order: {
                id: orderId,
                orderNumber,
                totalAmount,
                status: 'pending'
            }
        });
    } catch (error) {
        console.error('Order creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create order'
        });
    }
});

// Get user's orders
router.get('/my-orders', authenticateToken, async (req, res) => {
    try {
        const orders = await db.all(`
            SELECT o.*, COUNT(oi.id) as item_count
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id = ?
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `, [req.user.id]);

        res.json({
            success: true,
            orders
        });
    } catch (error) {
        console.error('Orders fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch orders'
        });
    }
});

// Get order details
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const order = await db.get(`
            SELECT o.*, u.username, u.email, u.first_name, u.last_name
            FROM orders o
            JOIN users u ON o.user_id = u.id
            WHERE o.id = ? AND (o.user_id = ? OR ? = 'admin')
        `, [req.params.id, req.user.id, req.user.role]);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Get order items
        const items = await db.all(`
            SELECT oi.*, p.name, p.image_url
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        `, [req.params.id]);

        // Get tracking history
        const tracking = await db.all(`
            SELECT * FROM order_tracking
            WHERE order_id = ?
            ORDER BY created_at ASC
        `, [req.params.id]);

        res.json({
            success: true,
            order: {
                ...order,
                shipping_address: JSON.parse(order.shipping_address),
                billing_address: JSON.parse(order.billing_address),
                items,
                tracking
            }
        });
    } catch (error) {
        console.error('Order details fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch order details'
        });
    }
});

// Update order status (Admin only)
router.put('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { status, message } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                message: 'Status is required'
            });
        }

        // Update order status
        const result = await db.run(
            'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Add tracking entry
        await db.run(`
            INSERT INTO order_tracking (order_id, status, message)
            VALUES (?, ?, ?)
        `, [req.params.id, status, message || `Order status updated to ${status}`]);

        res.json({
            success: true,
            message: 'Order status updated successfully'
        });
    } catch (error) {
        console.error('Order status update error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update order status'
        });
    }
});

// Get all orders (Admin only)
router.get('/admin/all', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        let query = `
            SELECT o.*, u.username, u.email, u.first_name, u.last_name,
                   COUNT(oi.id) as item_count
            FROM orders o
            JOIN users u ON o.user_id = u.id
            LEFT JOIN order_items oi ON o.id = oi.order_id
        `;

        let params = [];
        if (status) {
            query += ' WHERE o.status = ?';
            params.push(status);
        }

        query += ' GROUP BY o.id ORDER BY o.created_at DESC';

        const offset = (page - 1) * limit;
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const orders = await db.all(query, params);

        res.json({
            success: true,
            orders
        });
    } catch (error) {
        console.error('Admin orders fetch error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch orders'
        });
    }
});

module.exports = router;