# Local Corner Store - E-commerce Platform

A comprehensive e-commerce website for local stores, featuring product listings, shopping cart functionality, user authentication, order management, and admin panel.

## Features

### Core Features
- **Product Catalog**: Browse products with images, descriptions, and prices
- **Shopping Cart**: Add, update, and remove items from cart
- **User Authentication**: Register, login, and profile management
- **Order Management**: Place orders and track order status
- **Search & Filters**: Search products and filter by category, price, etc.
- **Responsive Design**: Mobile-friendly interface

### Optional Features
- **User Reviews**: Rate and review products
- **Order Tracking**: Track order status and history
- **Admin Panel**: Manage products, categories, orders, and users
- **Customer Support**: Contact information and support
- **Sort & Filters**: Advanced product filtering and sorting options

## Technology Stack

### Backend
- **Node.js** with Express.js framework
- **SQLite** database for data storage
- **JWT** for authentication
- **Multer** for file uploads
- **bcryptjs** for password hashing

### Frontend
- **HTML5** with semantic markup
- **CSS3** with Bootstrap 5 for styling
- **Vanilla JavaScript** for interactivity
- **Font Awesome** for icons

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (Node Package Manager)

### Step 1: Install Dependencies
```bash
cd FS/ECOMMERCE
npm install
```

### Step 2: Environment Setup
The `.env` file is already configured with default values. You can modify these settings:

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
DB_NAME=ecommerce.sqlite
UPLOAD_PATH=./uploads
SESSION_SECRET=your-session-secret-key
STORE_NAME=Local Corner Store
STORE_EMAIL=store@localcornerstore.com
STORE_PHONE=+1-555-0123
```

### Step 3: Initialize Database
```bash
npm run setup
```

This will create the database tables and populate them with sample data including:
- Admin user (email: admin@store.com, password: admin123)
- Sample categories (Electronics, Clothing, Home & Garden, etc.)
- Sample products with realistic data

### Step 4: Start the Server
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## Default Credentials

### Admin Account
- **Email**: admin@store.com
- **Password**: admin123

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Products
- `GET /api/products` - Get all products (with filters)
- `GET /api/products/featured` - Get featured products
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category details
- `POST /api/categories` - Create category (Admin)
- `PUT /api/categories/:id` - Update category (Admin)
- `DELETE /api/categories/:id` - Delete category (Admin)

### Shopping Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update/:id` - Update cart item quantity
- `DELETE /api/cart/remove/:id` - Remove item from cart
- `DELETE /api/cart/clear` - Clear entire cart

### Orders
- `POST /api/orders/create` - Create new order
- `GET /api/orders/my-orders` - Get user's orders
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id/status` - Update order status (Admin)
- `GET /api/orders/admin/all` - Get all orders (Admin)

### Reviews
- `POST /api/reviews` - Add/update product review
- `GET /api/reviews/product/:productId` - Get product reviews
- `GET /api/reviews/my-reviews` - Get user's reviews
- `DELETE /api/reviews/:id` - Delete review

### Admin
- `GET /api/admin/dashboard` - Get dashboard statistics
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/:id/role` - Update user role
- `GET /api/admin/analytics/sales` - Get sales analytics
- `GET /api/admin/analytics/products` - Get product analytics

## Database Schema

### Users
- User authentication and profile information
- Roles: 'customer', 'admin'

### Products
- Product catalog with images, pricing, and inventory
- Categories, SKU, ratings, and reviews

### Categories
- Product categorization system

### Shopping Cart
- User cart items with quantities

### Orders
- Order management with items and tracking
- Order status: 'pending', 'processing', 'shipped', 'delivered', 'cancelled'

### Reviews
- Product reviews and ratings (1-5 stars)

### Order Tracking
- Order status history and updates

## File Structure

```
FS/ECOMMERCE/
├── public/                 # Frontend files
│   ├── index.html         # Main HTML file
│   ├── style.css          # Custom styles
│   └── script.js          # Frontend JavaScript
├── routes/                # API routes
│   ├── auth.js           # Authentication routes
│   ├── products.js       # Product management
│   ├── categories.js     # Category management
│   ├── cart.js           # Shopping cart
│   ├── orders.js         # Order management
│   ├── reviews.js        # Product reviews
│   └── admin.js          # Admin panel
├── middleware/           # Express middleware
│   ├── auth.js          # Authentication middleware
│   └── upload.js        # File upload middleware
├── uploads/             # Uploaded images
├── database.js          # Database connection and queries
├── server.js           # Express server setup
├── setup.js            # Database initialization
├── package.json        # Dependencies and scripts
├── .env               # Environment variables
└── README.md          # This file
```

## Usage Guide

### For Customers
1. **Browse Products**: Visit the homepage to see featured products and categories
2. **Search & Filter**: Use the search bar and filters to find specific products
3. **Product Details**: Click on any product to view detailed information and reviews
4. **Shopping Cart**: Add products to cart and manage quantities
5. **Checkout**: Complete purchase with shipping information
6. **Account**: Register/login to track orders and write reviews

### For Administrators
1. **Login**: Use admin credentials to access the admin panel
2. **Dashboard**: View sales statistics and key metrics
3. **Products**: Add, edit, or remove products from the catalog
4. **Categories**: Manage product categories
5. **Orders**: View and update order statuses
6. **Users**: Manage user accounts and roles

## Customization

### Store Information
Update store details in the `.env` file:
- `STORE_NAME`: Your store name
- `STORE_EMAIL`: Contact email
- `STORE_PHONE`: Contact phone number

### Styling
Modify `public/style.css` to customize the appearance:
- Colors and themes
- Layout and spacing
- Component styles

### Features
Add new features by:
1. Creating new API routes in the `routes/` directory
2. Adding corresponding frontend functions in `script.js`
3. Updating the database schema in `database.js`

## Security Features

- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Server-side validation for all inputs
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Cross-origin request security
- **Helmet**: Security headers for Express

## Production Deployment

1. **Environment Variables**: Update `.env` with production values
2. **Database**: Consider using PostgreSQL or MySQL for production
3. **File Storage**: Use cloud storage (AWS S3, Cloudinary) for images
4. **SSL Certificate**: Enable HTTPS for secure connections
5. **Process Manager**: Use PM2 or similar for process management
6. **Reverse Proxy**: Use Nginx for load balancing and static files

## Support

For issues or questions:
- Check the console for error messages
- Verify database connection and setup
- Ensure all dependencies are installed
- Check API endpoints with tools like Postman

## License

This project is open source and available under the MIT License.