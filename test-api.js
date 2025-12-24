// Test script for E-commerce API
const fetch = require('node-fetch');

const API_BASE = 'http://localhost:3000/api';

async function testAPI() {
    console.log('🧪 Testing E-commerce API...\n');

    try {
        // Test 1: Get categories
        console.log('1. Testing Categories API...');
        const categoriesResponse = await fetch(`${API_BASE}/categories`);
        const categoriesData = await categoriesResponse.json();
        console.log(`✅ Categories: ${categoriesData.categories?.length || 0} found`);

        // Test 2: Get products
        console.log('\n2. Testing Products API...');
        const productsResponse = await fetch(`${API_BASE}/products`);
        const productsData = await productsResponse.json();
        console.log(`✅ Products: ${productsData.products?.length || 0} found`);

        // Test 3: Get featured products
        console.log('\n3. Testing Featured Products API...');
        const featuredResponse = await fetch(`${API_BASE}/products/featured`);
        const featuredData = await featuredResponse.json();
        console.log(`✅ Featured Products: ${featuredData.products?.length || 0} found`);

        // Test 4: Test login
        console.log('\n4. Testing Admin Login...');
        const loginResponse = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: 'admin@store.com',
                password: 'admin123'
            })
        });
        const loginData = await loginResponse.json();
        
        if (loginData.success) {
            console.log(`✅ Admin login successful: ${loginData.user.username}`);
            
            // Test 5: Test admin dashboard
            console.log('\n5. Testing Admin Dashboard...');
            const dashboardResponse = await fetch(`${API_BASE}/admin/dashboard`, {
                headers: {
                    'Authorization': `Bearer ${loginData.token}`
                }
            });
            const dashboardData = await dashboardResponse.json();
            
            if (dashboardData.success) {
                console.log(`✅ Dashboard data loaded:`);
                console.log(`   - Total Users: ${dashboardData.dashboard.stats.totalUsers}`);
                console.log(`   - Total Products: ${dashboardData.dashboard.stats.totalProducts}`);
                console.log(`   - Total Orders: ${dashboardData.dashboard.stats.totalOrders}`);
                console.log(`   - Total Revenue: $${dashboardData.dashboard.stats.totalRevenue}`);
            }
        } else {
            console.log(`❌ Admin login failed: ${loginData.message}`);
        }

        console.log('\n🎉 API testing completed successfully!');
        console.log('\n📱 Visit http://localhost:3000 to see the website');
        console.log('🔑 Admin login: admin@store.com / admin123');

    } catch (error) {
        console.error('❌ API test failed:', error.message);
    }
}

// Run the test if this file is executed directly
if (require.main === module) {
    testAPI();
}

module.exports = testAPI;