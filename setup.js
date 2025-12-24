require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database');

async function setupDatabase() {
    try {
        console.log('🔧 Setting up e-commerce database...');

        // Create admin user
        const adminPassword = await bcrypt.hash('admin123', 10);
        await db.run(`
            INSERT OR IGNORE INTO users (
                username, email, password, first_name, last_name, role
            ) VALUES (?, ?, ?, ?, ?, ?)
        `, ['admin', 'admin@store.com', adminPassword, 'Store', 'Admin', 'admin']);

        // Create sample categories
        const categories = [
            { name: 'Electronics', description: 'Phones, laptops, and gadgets' },
            { name: 'Clothing', description: 'Fashion and apparel' },
            { name: 'Home & Garden', description: 'Home improvement and gardening supplies' },
            { name: 'Books', description: 'Books and educational materials' },
            { name: 'Sports', description: 'Sports equipment and fitness gear' },
            { name: 'Food & Beverages', description: 'Groceries and drinks' }
        ];

        for (const category of categories) {
            await db.run(
                'INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)',
                [category.name, category.description]
            );
        }

        // Create sample products
        const products = [
            {
                name: 'Smartphone Pro Max',
                description: 'Latest flagship smartphone with advanced camera and long battery life',
                price: 999.99,
                category: 1,
                stock: 50,
                sku: 'PHONE-001',
                featured: 1
            },
            {
                name: 'Wireless Headphones',
                description: 'Premium noise-cancelling wireless headphones',
                price: 299.99,
                category: 1,
                stock: 30,
                sku: 'AUDIO-001',
                featured: 1
            },
            {
                name: 'Cotton T-Shirt',
                description: 'Comfortable 100% cotton t-shirt in various colors',
                price: 24.99,
                category: 2,
                stock: 100,
                sku: 'SHIRT-001',
                featured: 0
            },
            {
                name: 'Denim Jeans',
                description: 'Classic fit denim jeans with premium quality',
                price: 79.99,
                category: 2,
                stock: 75,
                sku: 'JEANS-001',
                featured: 1
            },
            {
                name: 'Coffee Maker',
                description: 'Programmable coffee maker with thermal carafe',
                price: 149.99,
                category: 3,
                stock: 25,
                sku: 'COFFEE-001',
                featured: 0
            },
            {
                name: 'Programming Guide',
                description: 'Complete guide to modern web development',
                price: 49.99,
                category: 4,
                stock: 40,
                sku: 'BOOK-001',
                featured: 1
            },
            {
                name: 'Yoga Mat',
                description: 'Non-slip yoga mat for home workouts',
                price: 39.99,
                category: 5,
                stock: 60,
                sku: 'YOGA-001',
                featured: 0
            },
            {
                name: 'Organic Coffee Beans',
                description: 'Premium organic coffee beans, medium roast',
                price: 19.99,
                category: 6,
                stock: 80,
                sku: 'COFFEE-BEANS-001',
                featured: 1
            }
        ];

        for (const product of products) {
            await db.run(`
                INSERT OR IGNORE INTO products (
                    name, description, price, category_id, stock_quantity, 
                    sku, featured, rating, review_count
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                product.name, product.description, product.price, product.category,
                product.stock, product.sku, product.featured, 
                Math.random() * 2 + 3, // Random rating between 3-5
                Math.floor(Math.random() * 50) + 5 // Random review count 5-55
            ]);
        }

        console.log('✅ Database setup completed successfully!');
        console.log('📧 Admin credentials:');
        console.log('   Email: admin@store.com');
        console.log('   Password: admin123');
        console.log('🛍️  Sample products and categories created');
        
    } catch (error) {
        console.error('❌ Setup failed:', error);
    } finally {
        await db.close();
    }
}

setupDatabase();