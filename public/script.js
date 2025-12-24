// E-commerce Store JavaScript

// Global variables
let currentUser = null;
let currentPage = 'home';
let currentFilters = {};
let cart = { items: [], total: 0, itemCount: 0 };

// API Base URL
const API_BASE = '/api';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    try {
        // Check if user is logged in
        const token = localStorage.getItem('token');
        if (token) {
            await loadUserProfile();
        }
        
        // Load initial data
        await loadCategories();
        await loadFeaturedProducts();
        await loadCart();
        
        // Update UI
        updateAuthMenu();
        updateCartBadge();
        
        // Show home page
        showHome();
    } catch (error) {
        console.error('App initialization error:', error);
        showToast('Failed to initialize app', 'error');
    }
}

// Authentication functions
async function login(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
            modal.hide();
            
            // Update UI
            updateAuthMenu();
            await loadCart();
            updateCartBadge();
            
            showToast('Login successful!', 'success');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showToast('Login failed', 'error');
    }
}

async function register(event) {
    event.preventDefault();
    
    const formData = {
        username: document.getElementById('regUsername').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        firstName: document.getElementById('regFirstName').value,
        lastName: document.getElementById('regLastName').value,
        phone: document.getElementById('regPhone').value,
        address: document.getElementById('regAddress').value,
        city: document.getElementById('regCity').value,
        state: document.getElementById('regState').value,
        zipCode: document.getElementById('regZipCode').value
    };
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
            modal.hide();
            
            // Update UI
            updateAuthMenu();
            await loadCart();
            updateCartBadge();
            
            showToast('Registration successful!', 'success');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showToast('Registration failed', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    cart = { items: [], total: 0, itemCount: 0 };
    
    updateAuthMenu();
    updateCartBadge();
    showHome();
    
    showToast('Logged out successfully', 'success');
}

async function loadUserProfile() {
    try {
        const response = await fetch(`${API_BASE}/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
        } else {
            localStorage.removeItem('token');
        }
    } catch (error) {
        console.error('Profile load error:', error);
        localStorage.removeItem('token');
    }
}

// UI Navigation functions
function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
    
    // Show selected page
    document.getElementById(pageId).style.display = 'block';
    currentPage = pageId.replace('Page', '');
}

function showHome() {
    showPage('homePage');
    loadFeaturedProducts();
    loadHomeCategories();
}

function showProducts(categoryId = null, searchQuery = null) {
    showPage('productsPage');
    
    if (categoryId) {
        currentFilters.category = categoryId;
        document.getElementById('categoryFilter').value = categoryId;
    }
    
    if (searchQuery) {
        currentFilters.search = searchQuery;
    }
    
    loadProducts();
}

function showProductDetail(productId) {
    showPage('productDetailPage');
    loadProductDetail(productId);
}

function showCart() {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    showPage('cartPage');
    loadCartPage();
}

function showProfile() {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    showPage('profilePage');
    showProfileSection('info');
}

function showAdmin() {
    if (!currentUser || currentUser.role !== 'admin') {
        showToast('Admin access required', 'error');
        return;
    }
    showPage('adminPage');
    showAdminSection('dashboard');
}

// Modal functions
function showLoginModal() {
    const modal = new bootstrap.Modal(document.getElementById('loginModal'));
    modal.show();
}

function showRegisterModal() {
    const modal = new bootstrap.Modal(document.getElementById('registerModal'));
    modal.show();
    
    // Hide login modal if open
    const loginModal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
    if (loginModal) {
        loginModal.hide();
    }
}

// Categories functions
async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const data = await response.json();
        
        if (data.success) {
            updateCategoriesMenu(data.categories);
            updateCategoryFilter(data.categories);
        }
    } catch (error) {
        console.error('Categories load error:', error);
    }
}

function updateCategoriesMenu(categories) {
    const menu = document.getElementById('categoriesMenu');
    menu.innerHTML = categories.map(category => `
        <li><a class="dropdown-item" href="#" onclick="showProducts(${category.id})">${category.name}</a></li>
    `).join('');
}

function updateCategoryFilter(categories) {
    const filter = document.getElementById('categoryFilter');
    filter.innerHTML = '<option value="">All Categories</option>' + 
        categories.map(category => `
            <option value="${category.id}">${category.name}</option>
        `).join('');
}

async function loadHomeCategories() {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const data = await response.json();
        
        if (data.success) {
            const container = document.getElementById('homeCategories');
            container.innerHTML = data.categories.slice(0, 6).map(category => `
                <div class="col-lg-4 col-md-6 mb-4">
                    <div class="card category-card h-100" onclick="showProducts(${category.id})">
                        <img src="${category.image_url || 'https://via.placeholder.com/300x200/007bff/ffffff?text=' + encodeURIComponent(category.name)}" 
                             class="card-img" alt="${category.name}">
                        <div class="card-img-overlay">
                            <h5 class="card-title">${category.name}</h5>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Home categories load error:', error);
    }
}

// Products functions
async function loadFeaturedProducts() {
    try {
        const response = await fetch(`${API_BASE}/products/featured`);
        const data = await response.json();
        
        if (data.success) {
            const container = document.getElementById('featuredProducts');
            container.innerHTML = data.products.map(product => createProductCard(product)).join('');
        }
    } catch (error) {
        console.error('Featured products load error:', error);
    }
}

async function loadProducts(page = 1) {
    try {
        const params = new URLSearchParams({
            page,
            limit: 12,
            ...currentFilters
        });
        
        const response = await fetch(`${API_BASE}/products?${params}`);
        const data = await response.json();
        
        if (data.success) {
            const container = document.getElementById('productsGrid');
            container.innerHTML = data.products.map(product => createProductCard(product)).join('');
            
            updateProductCount(data.pagination.totalProducts);
            updatePagination(data.pagination);
        }
    } catch (error) {
        console.error('Products load error:', error);
    }
}

function createProductCard(product) {
    const rating = product.rating ? '★'.repeat(Math.floor(product.rating)) + '☆'.repeat(5 - Math.floor(product.rating)) : '';
    
    return `
        <div class="col-lg-4 col-md-6 mb-4">
            <div class="card product-card h-100">
                <img src="${product.image_url || 'https://via.placeholder.com/300x200/007bff/ffffff?text=Product'}" 
                     class="card-img-top" alt="${product.name}" onclick="showProductDetail(${product.id})">
                <div class="card-body">
                    <h5 class="card-title">${product.name}</h5>
                    <p class="card-text">${product.description ? product.description.substring(0, 100) + '...' : ''}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="product-price">$${product.price}</span>
                        <div class="product-rating">
                            ${rating}
                            ${product.review_count ? `(${product.review_count})` : ''}
                        </div>
                    </div>
                    <div class="mt-2">
                        <small class="text-muted">${product.category_name || ''}</small>
                    </div>
                </div>
                <div class="card-footer bg-transparent">
                    <button class="btn btn-primary w-100" onclick="addToCart(${product.id})">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                </div>
            </div>
        </div>
    `;
}

async function loadProductDetail(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}`, {
            headers: currentUser ? {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            } : {}
        });
        const data = await response.json();
        
        if (data.success) {
            const container = document.getElementById('productDetail');
            container.innerHTML = createProductDetailHTML(data.product, data.reviews);
        }
    } catch (error) {
        console.error('Product detail load error:', error);
    }
}

function createProductDetailHTML(product, reviews) {
    const rating = product.rating ? '★'.repeat(Math.floor(product.rating)) + '☆'.repeat(5 - Math.floor(product.rating)) : '';
    const images = product.images && product.images.length > 0 ? product.images : [product.image_url];
    
    return `
        <div class="row">
            <div class="col-lg-6">
                <div class="product-detail-image">
                    <img id="mainProductImage" src="${images[0] || 'https://via.placeholder.com/400x400/007bff/ffffff?text=Product'}" 
                         alt="${product.name}">
                </div>
                ${images.length > 1 ? `
                    <div class="product-thumbnails">
                        ${images.map((img, index) => `
                            <div class="product-thumbnail ${index === 0 ? 'active' : ''}" onclick="changeMainImage('${img}', this)">
                                <img src="${img}" alt="Product image ${index + 1}">
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
            <div class="col-lg-6">
                <h1>${product.name}</h1>
                <div class="mb-3">
                    <span class="product-rating h5">
                        ${rating}
                        ${product.review_count ? `(${product.review_count} reviews)` : ''}
                    </span>
                </div>
                <h2 class="product-price mb-3">$${product.price}</h2>
                <p class="lead">${product.description || ''}</p>
                
                <div class="mb-3">
                    <strong>Category:</strong> ${product.category_name || 'N/A'}
                </div>
                
                <div class="mb-3">
                    <strong>Stock:</strong> 
                    <span class="${product.stock_quantity > 0 ? 'text-success' : 'text-danger'}">
                        ${product.stock_quantity > 0 ? `${product.stock_quantity} available` : 'Out of stock'}
                    </span>
                </div>
                
                ${product.sku ? `<div class="mb-3"><strong>SKU:</strong> ${product.sku}</div>` : ''}
                ${product.weight ? `<div class="mb-3"><strong>Weight:</strong> ${product.weight} lbs</div>` : ''}
                ${product.dimensions ? `<div class="mb-3"><strong>Dimensions:</strong> ${product.dimensions}</div>` : ''}
                
                <div class="mb-4">
                    <div class="row">
                        <div class="col-4">
                            <label class="form-label">Quantity</label>
                            <input type="number" class="form-control" id="productQuantity" value="1" min="1" max="${product.stock_quantity}">
                        </div>
                    </div>
                </div>
                
                <div class="d-grid gap-2">
                    <button class="btn btn-primary btn-lg" onclick="addToCart(${product.id}, document.getElementById('productQuantity').value)" 
                            ${product.stock_quantity === 0 ? 'disabled' : ''}>
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                    <button class="btn btn-outline-secondary" onclick="showProducts()">
                        <i class="fas fa-arrow-left"></i> Back to Products
                    </button>
                </div>
            </div>
        </div>
        
        <!-- Reviews Section -->
        <div class="row mt-5">
            <div class="col-12">
                <h3>Customer Reviews</h3>
                ${currentUser ? `
                    <div class="mb-4">
                        <h5>Write a Review</h5>
                        <form onsubmit="submitReview(event, ${product.id})">
                            <div class="mb-3">
                                <label class="form-label">Rating</label>
                                <select class="form-select" id="reviewRating" required>
                                    <option value="">Select rating</option>
                                    <option value="5">5 Stars - Excellent</option>
                                    <option value="4">4 Stars - Good</option>
                                    <option value="3">3 Stars - Average</option>
                                    <option value="2">2 Stars - Poor</option>
                                    <option value="1">1 Star - Terrible</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Comment</label>
                                <textarea class="form-control" id="reviewComment" rows="3"></textarea>
                            </div>
                            <button type="submit" class="btn btn-primary">Submit Review</button>
                        </form>
                    </div>
                ` : ''}
                
                <div id="reviewsList">
                    ${reviews.map(review => `
                        <div class="review-card p-3 mb-3">
                            <div class="d-flex justify-content-between">
                                <div>
                                    <strong>${review.first_name} ${review.last_name}</strong>
                                    <div class="review-rating">
                                        ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                                    </div>
                                </div>
                                <small class="text-muted">${new Date(review.created_at).toLocaleDateString()}</small>
                            </div>
                            <p class="mt-2">${review.comment || ''}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

function changeMainImage(src, thumbnail) {
    document.getElementById('mainProductImage').src = src;
    document.querySelectorAll('.product-thumbnail').forEach(thumb => thumb.classList.remove('active'));
    thumbnail.classList.add('active');
}

// Cart functions
async function loadCart() {
    if (!currentUser) {
        cart = { items: [], total: 0, itemCount: 0 };
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/cart`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const data = await response.json();
        
        if (data.success) {
            cart = data.cart;
        }
    } catch (error) {
        console.error('Cart load error:', error);
    }
}

async function addToCart(productId, quantity = 1) {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ productId, quantity: parseInt(quantity) })
        });
        
        const data = await response.json();
        
        if (data.success) {
            await loadCart();
            updateCartBadge();
            showToast('Product added to cart!', 'success');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Add to cart error:', error);
        showToast('Failed to add product to cart', 'error');
    }
}

async function loadCartPage() {
    const container = document.getElementById('cartContent');
    
    if (cart.items.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-shopping-cart fa-3x text-muted mb-3"></i>
                <h3>Your cart is empty</h3>
                <p class="text-muted">Add some products to get started!</p>
                <button class="btn btn-primary" onclick="showProducts()">Continue Shopping</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="row">
            <div class="col-lg-8">
                <div class="card">
                    <div class="card-header">
                        <h5>Cart Items</h5>
                    </div>
                    <div class="card-body">
                        ${cart.items.map(item => `
                            <div class="cart-item">
                                <div class="row align-items-center">
                                    <div class="col-md-2">
                                        <img src="${item.image_url || 'https://via.placeholder.com/100x100/007bff/ffffff?text=Product'}" 
                                             class="img-fluid rounded" alt="${item.name}">
                                    </div>
                                    <div class="col-md-4">
                                        <h6>${item.name}</h6>
                                        <p class="text-muted">$${item.price} each</p>
                                    </div>
                                    <div class="col-md-3">
                                        <div class="input-group">
                                            <button class="btn btn-outline-secondary" onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})">-</button>
                                            <input type="number" class="form-control text-center" value="${item.quantity}" 
                                                   onchange="updateCartQuantity(${item.id}, this.value)" min="1" max="${item.stock_quantity}">
                                            <button class="btn btn-outline-secondary" onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})">+</button>
                                        </div>
                                    </div>
                                    <div class="col-md-2">
                                        <strong>$${item.subtotal}</strong>
                                    </div>
                                    <div class="col-md-1">
                                        <button class="btn btn-outline-danger btn-sm" onclick="removeFromCart(${item.id})">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
            <div class="col-lg-4">
                <div class="cart-summary">
                    <h5>Order Summary</h5>
                    <div class="d-flex justify-content-between">
                        <span>Subtotal (${cart.itemCount} items):</span>
                        <strong>$${cart.total}</strong>
                    </div>
                    <hr>
                    <div class="d-flex justify-content-between">
                        <span>Shipping:</span>
                        <span>Free</span>
                    </div>
                    <hr>
                    <div class="d-flex justify-content-between">
                        <strong>Total:</strong>
                        <strong>$${cart.total}</strong>
                    </div>
                    <div class="d-grid gap-2 mt-3">
                        <button class="btn btn-primary btn-lg" onclick="showCheckout()">
                            Proceed to Checkout
                        </button>
                        <button class="btn btn-outline-secondary" onclick="showProducts()">
                            Continue Shopping
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function updateCartQuantity(cartItemId, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(cartItemId);
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/cart/update/${cartItemId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ quantity: parseInt(newQuantity) })
        });
        
        const data = await response.json();
        
        if (data.success) {
            await loadCart();
            updateCartBadge();
            loadCartPage();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Cart update error:', error);
        showToast('Failed to update cart', 'error');
    }
}

async function removeFromCart(cartItemId) {
    try {
        const response = await fetch(`${API_BASE}/cart/remove/${cartItemId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            await loadCart();
            updateCartBadge();
            loadCartPage();
            showToast('Item removed from cart', 'success');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Remove from cart error:', error);
        showToast('Failed to remove item from cart', 'error');
    }
}

// Search and filter functions
function searchProducts(event) {
    event.preventDefault();
    const searchQuery = document.getElementById('searchInput').value.trim();
    if (searchQuery) {
        showProducts(null, searchQuery);
    }
}

function filterProducts() {
    currentFilters = {
        category: document.getElementById('categoryFilter').value,
        minPrice: document.getElementById('minPrice').value,
        maxPrice: document.getElementById('maxPrice').value,
        sortBy: document.getElementById('sortBy').value
    };
    
    // Remove empty filters
    Object.keys(currentFilters).forEach(key => {
        if (!currentFilters[key]) {
            delete currentFilters[key];
        }
    });
    
    loadProducts();
}

function clearFilters() {
    currentFilters = {};
    document.getElementById('categoryFilter').value = '';
    document.getElementById('minPrice').value = '';
    document.getElementById('maxPrice').value = '';
    document.getElementById('sortBy').value = 'created_at';
    loadProducts();
}

// UI helper functions
function updateAuthMenu() {
    const menu = document.getElementById('authMenu');
    
    if (currentUser) {
        menu.innerHTML = `
            <div class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" href="#" id="userDropdown" role="button" data-bs-toggle="dropdown">
                    <i class="fas fa-user"></i> ${currentUser.firstName || currentUser.username}
                </a>
                <ul class="dropdown-menu">
                    <li><a class="dropdown-item" href="#" onclick="showProfile()">Profile</a></li>
                    <li><a class="dropdown-item" href="#" onclick="showProfileSection('orders')">My Orders</a></li>
                    ${currentUser.role === 'admin' ? '<li><a class="dropdown-item" href="#" onclick="showAdmin()">Admin Panel</a></li>' : ''}
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" href="#" onclick="logout()">Logout</a></li>
                </ul>
            </div>
        `;
    } else {
        menu.innerHTML = `
            <li class="nav-item">
                <a class="nav-link" href="#" onclick="showLoginModal()">
                    <i class="fas fa-sign-in-alt"></i> Login
                </a>
            </li>
        `;
    }
}

function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    badge.textContent = cart.itemCount || 0;
    badge.style.display = cart.itemCount > 0 ? 'inline' : 'none';
}

function updateProductCount(count) {
    document.getElementById('productCount').textContent = `${count} products found`;
}

function updatePagination(pagination) {
    const container = document.getElementById('productsPagination');
    
    if (pagination.totalPages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    if (pagination.hasPrev) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link" href="#" onclick="loadProducts(${pagination.currentPage - 1})">Previous</a>
            </li>
        `;
    }
    
    // Page numbers
    for (let i = 1; i <= pagination.totalPages; i++) {
        if (i === pagination.currentPage) {
            paginationHTML += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
        } else {
            paginationHTML += `<li class="page-item"><a class="page-link" href="#" onclick="loadProducts(${i})">${i}</a></li>`;
        }
    }
    
    // Next button
    if (pagination.hasNext) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link" href="#" onclick="loadProducts(${pagination.currentPage + 1})">Next</a>
            </li>
        `;
    }
    
    container.innerHTML = paginationHTML;
}

function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    const toastId = 'toast-' + Date.now();
    
    const bgClass = {
        success: 'bg-success',
        error: 'bg-danger',
        warning: 'bg-warning',
        info: 'bg-info'
    }[type] || 'bg-info';
    
    const toastHTML = `
        <div id="${toastId}" class="toast ${bgClass} text-white" role="alert">
            <div class="toast-header ${bgClass} text-white border-0">
                <strong class="me-auto">Notification</strong>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
    
    // Remove toast element after it's hidden
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// Profile functions
function showProfileSection(section) {
    // Update active menu item
    document.querySelectorAll('#profilePage .list-group-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');
    
    const content = document.getElementById('profileContent');
    
    switch (section) {
        case 'info':
            loadProfileInfo(content);
            break;
        case 'orders':
            loadUserOrders(content);
            break;
        case 'reviews':
            loadUserReviews(content);
            break;
    }
}

async function loadProfileInfo(container) {
    container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h5>Profile Information</h5>
            </div>
            <div class="card-body">
                <form onsubmit="updateProfile(event)">
                    <div class="row">
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label class="form-label">First Name</label>
                                <input type="text" class="form-control" id="profileFirstName" value="${currentUser.first_name || ''}">
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label class="form-label">Last Name</label>
                                <input type="text" class="form-control" id="profileLastName" value="${currentUser.last_name || ''}">
                            </div>
                        </div>
                    </div>
                    <div class="row">
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label class="form-label">Username</label>
                                <input type="text" class="form-control" value="${currentUser.username}" disabled>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="mb-3">
                                <label class="form-label">Email</label>
                                <input type="email" class="form-control" value="${currentUser.email}" disabled>
                            </div>
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Phone</label>
                        <input type="tel" class="form-control" id="profilePhone" value="${currentUser.phone || ''}">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Address</label>
                        <textarea class="form-control" id="profileAddress" rows="2">${currentUser.address || ''}</textarea>
                    </div>
                    <div class="row">
                        <div class="col-md-4">
                            <div class="mb-3">
                                <label class="form-label">City</label>
                                <input type="text" class="form-control" id="profileCity" value="${currentUser.city || ''}">
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="mb-3">
                                <label class="form-label">State</label>
                                <input type="text" class="form-control" id="profileState" value="${currentUser.state || ''}">
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="mb-3">
                                <label class="form-label">ZIP Code</label>
                                <input type="text" class="form-control" id="profileZipCode" value="${currentUser.zip_code || ''}">
                            </div>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary">Update Profile</button>
                </form>
            </div>
        </div>
    `;
}

async function updateProfile(event) {
    event.preventDefault();
    
    const formData = {
        firstName: document.getElementById('profileFirstName').value,
        lastName: document.getElementById('profileLastName').value,
        phone: document.getElementById('profilePhone').value,
        address: document.getElementById('profileAddress').value,
        city: document.getElementById('profileCity').value,
        state: document.getElementById('profileState').value,
        zipCode: document.getElementById('profileZipCode').value
    };
    
    try {
        const response = await fetch(`${API_BASE}/auth/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            await loadUserProfile();
            updateAuthMenu();
            showToast('Profile updated successfully!', 'success');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Profile update error:', error);
        showToast('Failed to update profile', 'error');
    }
}

// Checkout functions
function showCheckout() {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    if (cart.items.length === 0) {
        showToast('Your cart is empty', 'warning');
        return;
    }
    
    showPage('checkoutPage');
    loadCheckoutPage();
}

async function loadCheckoutPage() {
    const container = document.getElementById('checkoutContent');
    
    container.innerHTML = `
        <div class="row">
            <div class="col-lg-8">
                <form id="checkoutForm" onsubmit="processOrder(event)">
                    <!-- Shipping Information -->
                    <div class="card mb-4">
                        <div class="card-header">
                            <h5><i class="fas fa-shipping-fast"></i> Shipping Information</h5>
                        </div>
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">First Name *</label>
                                        <input type="text" class="form-control" id="shippingFirstName" 
                                               value="${currentUser.first_name || ''}" required>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Last Name *</label>
                                        <input type="text" class="form-control" id="shippingLastName" 
                                               value="${currentUser.last_name || ''}" required>
                                    </div>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Address *</label>
                                <input type="text" class="form-control" id="shippingAddress" 
                                       value="${currentUser.address || ''}" required>
                            </div>
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">City *</label>
                                        <input type="text" class="form-control" id="shippingCity" 
                                               value="${currentUser.city || ''}" required>
                                    </div>
                                </div>
                                <div class="col-md-3">
                                    <div class="mb-3">
                                        <label class="form-label">State *</label>
                                        <input type="text" class="form-control" id="shippingState" 
                                               value="${currentUser.state || ''}" required>
                                    </div>
                                </div>
                                <div class="col-md-3">
                                    <div class="mb-3">
                                        <label class="form-label">ZIP Code *</label>
                                        <input type="text" class="form-control" id="shippingZip" 
                                               value="${currentUser.zip_code || ''}" required>
                                    </div>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Phone</label>
                                <input type="tel" class="form-control" id="shippingPhone" 
                                       value="${currentUser.phone || ''}">
                            </div>
                        </div>
                    </div>

                    <!-- Billing Information -->
                    <div class="card mb-4">
                        <div class="card-header">
                            <div class="d-flex justify-content-between align-items-center">
                                <h5><i class="fas fa-credit-card"></i> Billing Information</h5>
                                <div class="form-check">
                                    <input class="form-check-input" type="checkbox" id="sameAsShipping" checked onchange="toggleBillingAddress()">
                                    <label class="form-check-label" for="sameAsShipping">
                                        Same as shipping address
                                    </label>
                                </div>
                            </div>
                        </div>
                        <div class="card-body" id="billingAddressSection" style="display: none;">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">First Name</label>
                                        <input type="text" class="form-control" id="billingFirstName">
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Last Name</label>
                                        <input type="text" class="form-control" id="billingLastName">
                                    </div>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Address</label>
                                <input type="text" class="form-control" id="billingAddress">
                            </div>
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">City</label>
                                        <input type="text" class="form-control" id="billingCity">
                                    </div>
                                </div>
                                <div class="col-md-3">
                                    <div class="mb-3">
                                        <label class="form-label">State</label>
                                        <input type="text" class="form-control" id="billingState">
                                    </div>
                                </div>
                                <div class="col-md-3">
                                    <div class="mb-3">
                                        <label class="form-label">ZIP Code</label>
                                        <input type="text" class="form-control" id="billingZip">
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Payment Method -->
                    <div class="card mb-4">
                        <div class="card-header">
                            <h5><i class="fas fa-money-check-alt"></i> Payment Method</h5>
                        </div>
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="form-check mb-3">
                                        <input class="form-check-input" type="radio" name="paymentMethod" id="creditCard" value="credit_card" checked>
                                        <label class="form-check-label" for="creditCard">
                                            <i class="fas fa-credit-card"></i> Credit Card
                                        </label>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="form-check mb-3">
                                        <input class="form-check-input" type="radio" name="paymentMethod" id="paypal" value="paypal">
                                        <label class="form-check-label" for="paypal">
                                            <i class="fab fa-paypal"></i> PayPal
                                        </label>
                                    </div>
                                </div>
                            </div>
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="form-check mb-3">
                                        <input class="form-check-input" type="radio" name="paymentMethod" id="cashOnDelivery" value="cash_on_delivery">
                                        <label class="form-check-label" for="cashOnDelivery">
                                            <i class="fas fa-money-bill-wave"></i> Cash on Delivery
                                        </label>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="form-check mb-3">
                                        <input class="form-check-input" type="radio" name="paymentMethod" id="bankTransfer" value="bank_transfer">
                                        <label class="form-check-label" for="bankTransfer">
                                            <i class="fas fa-university"></i> Bank Transfer
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Order Notes -->
                    <div class="card mb-4">
                        <div class="card-header">
                            <h5><i class="fas fa-sticky-note"></i> Order Notes (Optional)</h5>
                        </div>
                        <div class="card-body">
                            <textarea class="form-control" id="orderNotes" rows="3" 
                                      placeholder="Any special instructions for your order..."></textarea>
                        </div>
                    </div>
                </form>
            </div>

            <!-- Order Summary -->
            <div class="col-lg-4">
                <div class="card sticky-top">
                    <div class="card-header">
                        <h5><i class="fas fa-receipt"></i> Order Summary</h5>
                    </div>
                    <div class="card-body">
                        <!-- Cart Items -->
                        <div class="mb-3">
                            ${cart.items.map(item => `
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <div class="d-flex align-items-center">
                                        <img src="${item.image_url || 'https://via.placeholder.com/50x50/007bff/ffffff?text=P'}" 
                                             class="rounded me-2" width="40" height="40" alt="${item.name}">
                                        <div>
                                            <small class="fw-bold">${item.name}</small>
                                            <br>
                                            <small class="text-muted">Qty: ${item.quantity}</small>
                                        </div>
                                    </div>
                                    <small class="fw-bold">$${item.subtotal}</small>
                                </div>
                            `).join('')}
                        </div>
                        
                        <hr>
                        
                        <!-- Pricing Breakdown -->
                        <div class="d-flex justify-content-between mb-2">
                            <span>Subtotal (${cart.itemCount} items):</span>
                            <span>$${cart.total}</span>
                        </div>
                        <div class="d-flex justify-content-between mb-2">
                            <span>Shipping:</span>
                            <span class="text-success">Free</span>
                        </div>
                        <div class="d-flex justify-content-between mb-2">
                            <span>Tax:</span>
                            <span>$${(parseFloat(cart.total) * 0.08).toFixed(2)}</span>
                        </div>
                        
                        <hr>
                        
                        <div class="d-flex justify-content-between mb-3">
                            <strong>Total:</strong>
                            <strong>$${(parseFloat(cart.total) * 1.08).toFixed(2)}</strong>
                        </div>
                        
                        <!-- Action Buttons -->
                        <div class="d-grid gap-2">
                            <button type="submit" form="checkoutForm" class="btn btn-success btn-lg">
                                <i class="fas fa-lock"></i> Place Order
                            </button>
                            <button class="btn btn-outline-secondary" onclick="showCart()">
                                <i class="fas fa-arrow-left"></i> Back to Cart
                            </button>
                        </div>
                        
                        <!-- Security Notice -->
                        <div class="mt-3 text-center">
                            <small class="text-muted">
                                <i class="fas fa-shield-alt"></i> Your information is secure and encrypted
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function toggleBillingAddress() {
    const checkbox = document.getElementById('sameAsShipping');
    const billingSection = document.getElementById('billingAddressSection');
    
    if (checkbox.checked) {
        billingSection.style.display = 'none';
    } else {
        billingSection.style.display = 'block';
    }
}

async function processOrder(event) {
    event.preventDefault();
    
    try {
        // Show loading state
        const submitButton = event.target.querySelector('button[type="submit"]');
        const originalText = submitButton.innerHTML;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        submitButton.disabled = true;
        
        // Collect shipping address
        const shippingAddress = {
            firstName: document.getElementById('shippingFirstName').value,
            lastName: document.getElementById('shippingLastName').value,
            address: document.getElementById('shippingAddress').value,
            city: document.getElementById('shippingCity').value,
            state: document.getElementById('shippingState').value,
            zipCode: document.getElementById('shippingZip').value,
            phone: document.getElementById('shippingPhone').value
        };
        
        // Collect billing address
        let billingAddress = null;
        const sameAsShipping = document.getElementById('sameAsShipping').checked;
        
        if (!sameAsShipping) {
            billingAddress = {
                firstName: document.getElementById('billingFirstName').value,
                lastName: document.getElementById('billingLastName').value,
                address: document.getElementById('billingAddress').value,
                city: document.getElementById('billingCity').value,
                state: document.getElementById('billingState').value,
                zipCode: document.getElementById('billingZip').value
            };
        }
        
        // Get payment method
        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
        
        // Get order notes
        const notes = document.getElementById('orderNotes').value;
        
        // Create order
        const response = await fetch(`${API_BASE}/orders/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                shippingAddress,
                billingAddress,
                paymentMethod,
                notes
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Clear cart
            cart = { items: [], total: 0, itemCount: 0 };
            updateCartBadge();
            
            // Show success message
            showOrderConfirmation(data.order);
        } else {
            throw new Error(data.message);
        }
        
    } catch (error) {
        console.error('Order processing error:', error);
        showToast(error.message || 'Failed to process order', 'error');
        
        // Reset button
        const submitButton = event.target.querySelector('button[type="submit"]');
        submitButton.innerHTML = '<i class="fas fa-lock"></i> Place Order';
        submitButton.disabled = false;
    }
}

function showOrderConfirmation(order) {
    const container = document.getElementById('checkoutContent');
    
    container.innerHTML = `
        <div class="text-center py-5">
            <div class="mb-4">
                <i class="fas fa-check-circle text-success" style="font-size: 4rem;"></i>
            </div>
            <h2 class="text-success mb-3">Order Placed Successfully!</h2>
            <p class="lead mb-4">Thank you for your order. We'll send you a confirmation email shortly.</p>
            
            <div class="card mx-auto" style="max-width: 500px;">
                <div class="card-body">
                    <h5 class="card-title">Order Details</h5>
                    <div class="row text-start">
                        <div class="col-6"><strong>Order Number:</strong></div>
                        <div class="col-6">${order.orderNumber}</div>
                        <div class="col-6"><strong>Total Amount:</strong></div>
                        <div class="col-6">$${order.totalAmount}</div>
                        <div class="col-6"><strong>Status:</strong></div>
                        <div class="col-6">
                            <span class="badge bg-warning">${order.status}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="mt-4">
                <button class="btn btn-primary me-3" onclick="showProfile(); showProfileSection('orders')">
                    <i class="fas fa-list"></i> View My Orders
                </button>
                <button class="btn btn-outline-secondary" onclick="showHome()">
                    <i class="fas fa-home"></i> Continue Shopping
                </button>
            </div>
        </div>
    `;
}

// Order management functions
async function loadUserOrders(container) {
    try {
        const response = await fetch(`${API_BASE}/orders/my-orders`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const data = await response.json();
        
        if (data.success) {
            container.innerHTML = `
                <div class="card">
                    <div class="card-header">
                        <h5>My Orders</h5>
                    </div>
                    <div class="card-body">
                        ${data.orders.length === 0 ? `
                            <div class="text-center py-4">
                                <i class="fas fa-shopping-bag fa-3x text-muted mb-3"></i>
                                <h5>No orders yet</h5>
                                <p class="text-muted">Start shopping to see your orders here!</p>
                                <button class="btn btn-primary" onclick="showProducts()">Start Shopping</button>
                            </div>
                        ` : `
                            <div class="table-responsive">
                                <table class="table table-hover">
                                    <thead>
                                        <tr>
                                            <th>Order #</th>
                                            <th>Date</th>
                                            <th>Items</th>
                                            <th>Total</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${data.orders.map(order => `
                                            <tr>
                                                <td><strong>${order.order_number}</strong></td>
                                                <td>${new Date(order.created_at).toLocaleDateString()}</td>
                                                <td>${order.item_count} items</td>
                                                <td>$${order.total_amount}</td>
                                                <td>
                                                    <span class="order-status ${order.status}">
                                                        ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button class="btn btn-sm btn-outline-primary" onclick="viewOrderDetails(${order.id})">
                                                        <i class="fas fa-eye"></i> View
                                                    </button>
                                                </td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        `}
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Orders load error:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Failed to load orders
            </div>
        `;
    }
}

async function viewOrderDetails(orderId) {
    try {
        const response = await fetch(`${API_BASE}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const data = await response.json();
        
        if (data.success) {
            showOrderDetailsModal(data.order);
        }
    } catch (error) {
        console.error('Order details error:', error);
        showToast('Failed to load order details', 'error');
    }
}

function showOrderDetailsModal(order) {
    const modalHTML = `
        <div class="modal fade" id="orderDetailsModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Order Details - ${order.order_number}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-md-6">
                                <h6>Order Information</h6>
                                <p><strong>Order Number:</strong> ${order.order_number}</p>
                                <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleDateString()}</p>
                                <p><strong>Status:</strong> <span class="order-status ${order.status}">${order.status}</span></p>
                                <p><strong>Total:</strong> $${order.total_amount}</p>
                            </div>
                            <div class="col-md-6">
                                <h6>Shipping Address</h6>
                                <address>
                                    ${order.shipping_address.firstName} ${order.shipping_address.lastName}<br>
                                    ${order.shipping_address.address}<br>
                                    ${order.shipping_address.city}, ${order.shipping_address.state} ${order.shipping_address.zipCode}
                                </address>
                            </div>
                        </div>
                        
                        <h6>Order Items</h6>
                        <div class="table-responsive">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${order.items.map(item => `
                                        <tr>
                                            <td>
                                                <div class="d-flex align-items-center">
                                                    <img src="${item.image_url || 'https://via.placeholder.com/40x40/007bff/ffffff?text=P'}" 
                                                         class="rounded me-2" width="40" height="40" alt="${item.name}">
                                                    ${item.name}
                                                </div>
                                            </td>
                                            <td>${item.quantity}</td>
                                            <td>$${item.price}</td>
                                            <td>$${(item.quantity * item.price).toFixed(2)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                        
                        ${order.tracking && order.tracking.length > 0 ? `
                            <h6>Order Tracking</h6>
                            <div class="timeline">
                                ${order.tracking.map(track => `
                                    <div class="timeline-item">
                                        <div class="timeline-marker"></div>
                                        <div class="timeline-content">
                                            <h6 class="timeline-title">${track.status.charAt(0).toUpperCase() + track.status.slice(1)}</h6>
                                            <p class="timeline-text">${track.message}</p>
                                            <small class="text-muted">${new Date(track.created_at).toLocaleString()}</small>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('orderDetailsModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('orderDetailsModal'));
    modal.show();
}

// Reviews functions
async function submitReview(event, productId) {
    event.preventDefault();
    
    const rating = document.getElementById('reviewRating').value;
    const comment = document.getElementById('reviewComment').value;
    
    if (!rating) {
        showToast('Please select a rating', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/reviews`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                productId: parseInt(productId),
                rating: parseInt(rating),
                comment
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Review submitted successfully!', 'success');
            // Reload product details to show updated reviews
            loadProductDetail(productId);
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Review submission error:', error);
        showToast('Failed to submit review', 'error');
    }
}

async function loadUserReviews(container) {
    try {
        const response = await fetch(`${API_BASE}/reviews/my-reviews`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const data = await response.json();
        
        if (data.success) {
            container.innerHTML = `
                <div class="card">
                    <div class="card-header">
                        <h5>My Reviews</h5>
                    </div>
                    <div class="card-body">
                        ${data.reviews.length === 0 ? `
                            <div class="text-center py-4">
                                <i class="fas fa-star fa-3x text-muted mb-3"></i>
                                <h5>No reviews yet</h5>
                                <p class="text-muted">Purchase products to leave reviews!</p>
                            </div>
                        ` : `
                            ${data.reviews.map(review => `
                                <div class="review-card p-3 mb-3">
                                    <div class="d-flex align-items-start">
                                        <img src="${review.image_url || 'https://via.placeholder.com/60x60/007bff/ffffff?text=P'}" 
                                             class="rounded me-3" width="60" height="60" alt="${review.product_name}">
                                        <div class="flex-grow-1">
                                            <h6>${review.product_name}</h6>
                                            <div class="review-rating mb-2">
                                                ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                                            </div>
                                            <p class="mb-2">${review.comment || 'No comment provided'}</p>
                                            <small class="text-muted">Reviewed on ${new Date(review.created_at).toLocaleDateString()}</small>
                                        </div>
                                        <button class="btn btn-sm btn-outline-danger" onclick="deleteReview(${review.id})">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        `}
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Reviews load error:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Failed to load reviews
            </div>
        `;
    }
}

async function deleteReview(reviewId) {
    if (!confirm('Are you sure you want to delete this review?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/reviews/${reviewId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Review deleted successfully', 'success');
            // Reload reviews
            showProfileSection('reviews');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Review deletion error:', error);
        showToast('Failed to delete review', 'error');
    }
}

// Admin functions placeholder
function showAdminSection(section) {
    // Update active menu item
    document.querySelectorAll('#adminPage .list-group-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');
    
    const content = document.getElementById('adminContent');
    
    switch (section) {
        case 'dashboard':
            loadAdminDashboard(content);
            break;
        case 'products':
            loadAdminProducts(content);
            break;
        case 'categories':
            loadAdminCategories(content);
            break;
        case 'orders':
            loadAdminOrders(content);
            break;
        case 'users':
            loadAdminUsers(content);
            break;
    }
}

async function loadAdminDashboard(container) {
    try {
        const response = await fetch(`${API_BASE}/admin/dashboard`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        const data = await response.json();
        
        if (data.success) {
            const dashboard = data.dashboard;
            container.innerHTML = `
                <h2>Admin Dashboard</h2>
                
                <!-- Stats Cards -->
                <div class="row mb-4">
                    <div class="col-lg-3 col-md-6 mb-3">
                        <div class="stat-card">
                            <div class="stat-number">${dashboard.stats.totalUsers}</div>
                            <div class="stat-label">Total Users</div>
                        </div>
                    </div>
                    <div class="col-lg-3 col-md-6 mb-3">
                        <div class="stat-card">
                            <div class="stat-number">${dashboard.stats.totalProducts}</div>
                            <div class="stat-label">Total Products</div>
                        </div>
                    </div>
                    <div class="col-lg-3 col-md-6 mb-3">
                        <div class="stat-card">
                            <div class="stat-number">${dashboard.stats.totalOrders}</div>
                            <div class="stat-label">Total Orders</div>
                        </div>
                    </div>
                    <div class="col-lg-3 col-md-6 mb-3">
                        <div class="stat-card">
                            <div class="stat-number">$${dashboard.stats.totalRevenue}</div>
                            <div class="stat-label">Total Revenue</div>
                        </div>
                    </div>
                </div>
                
                <!-- Recent Orders and Low Stock -->
                <div class="row">
                    <div class="col-lg-8">
                        <div class="card admin-card">
                            <div class="card-header">
                                <h5>Recent Orders</h5>
                            </div>
                            <div class="card-body">
                                <div class="table-responsive">
                                    <table class="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Order #</th>
                                                <th>Customer</th>
                                                <th>Total</th>
                                                <th>Status</th>
                                                <th>Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${dashboard.recentOrders.map(order => `
                                                <tr>
                                                    <td>${order.order_number}</td>
                                                    <td>${order.first_name} ${order.last_name}</td>
                                                    <td>$${order.total_amount}</td>
                                                    <td><span class="order-status ${order.status}">${order.status}</span></td>
                                                    <td>${new Date(order.created_at).toLocaleDateString()}</td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-lg-4">
                        <div class="card admin-card">
                            <div class="card-header">
                                <h5>Low Stock Alert</h5>
                            </div>
                            <div class="card-body">
                                ${dashboard.lowStockProducts.map(product => `
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <div>
                                            <small class="fw-bold">${product.name}</small>
                                            <br>
                                            <small class="text-danger">Stock: ${product.stock_quantity}</small>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Dashboard load error:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Failed to load dashboard
            </div>
        `;
    }
}

// Placeholder functions for other admin sections
function loadAdminProducts(container) {
    container.innerHTML = `
        <h2>Product Management</h2>
        <div class="alert alert-info">
            <i class="fas fa-info-circle"></i> Product management interface coming soon...
        </div>
    `;
}

function loadAdminCategories(container) {
    container.innerHTML = `
        <h2>Category Management</h2>
        <div class="alert alert-info">
            <i class="fas fa-info-circle"></i> Category management interface coming soon...
        </div>
    `;
}

function loadAdminOrders(container) {
    container.innerHTML = `
        <h2>Order Management</h2>
        <div class="alert alert-info">
            <i class="fas fa-info-circle"></i> Order management interface coming soon...
        </div>
    `;
}

function loadAdminUsers(container) {
    container.innerHTML = `
        <h2>User Management</h2>
        <div class="alert alert-info">
            <i class="fas fa-info-circle"></i> User management interface coming soon...
        </div>
    `;
}