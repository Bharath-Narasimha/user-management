const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

// Test data
const testUser1 = {
  full_name: "John Doe",
  mob_num: "+916123456789",
  pan_num: "ABCDE1234F",
  manager_id: "550e8400-e29b-41d4-a716-446655440001"
};

const testUser2 = {
  full_name: "Jane Smith",
  mob_num: "9876543210",
  pan_num: "FGHIJ6789K",
  manager_id: "550e8400-e29b-41d4-a716-446655440002"
};

const testUser3 = {
  full_name: "Bob Johnson",
  mob_num: "9876543210",
  pan_num: "KLMNO1234P",
  manager_id: "550e8400-e29b-41d4-a716-446655440003"
};

// Helper function to make API calls
async function makeRequest(endpoint, data = {}) {
  try {
    const response = await axios.post(`${BASE_URL}${endpoint}`, data, {
      headers: { 'Content-Type': 'application/json' }
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data || error.message 
    };
  }
}

// Test functions
async function testCreateUser() {
  console.log('\n=== Testing Create User ===');
  
  // Test 1: Create valid user
  console.log('1. Creating valid user...');
  const result1 = await makeRequest('/create_user', testUser1);
  if (result1.success) {
    console.log('✅ Success:', result1.data.message);
    console.log('   User ID:', result1.data.data.user_id);
    return result1.data.data.user_id;
  } else {
    console.log('❌ Failed:', result1.error.error);
    return null;
  }
}

async function testCreateUserWithErrors() {
  console.log('\n=== Testing Create User Error Cases ===');
  
  // Test 1: Missing required fields
  console.log('1. Testing missing required fields...');
  const result1 = await makeRequest('/create_user', { full_name: "Test" });
  console.log(result1.success ? '❌ Should have failed' : '✅ Correctly failed:', result1.error.error);
  
  // Test 2: Invalid mobile number
  console.log('2. Testing invalid mobile number...');
  const result2 = await makeRequest('/create_user', {
    ...testUser2,
    mob_num: "123"
  });
  console.log(result2.success ? '❌ Should have failed' : '✅ Correctly failed:', result2.error.error);
  
  // Test 3: Invalid PAN number
  console.log('3. Testing invalid PAN number...');
  const result3 = await makeRequest('/create_user', {
    ...testUser2,
    pan_num: "INVALID"
  });
  console.log(result3.success ? '❌ Should have failed' : '✅ Correctly failed:', result3.error.error);
  
  // Test 4: Invalid manager ID
  console.log('4. Testing invalid manager ID...');
  const result4 = await makeRequest('/create_user', {
    ...testUser2,
    manager_id: "invalid-uuid"
  });
  console.log(result4.success ? '❌ Should have failed' : '✅ Correctly failed:', result4.error.error);
  
  // Test 5: Non-existent manager
  console.log('5. Testing non-existent manager...');
  const result5 = await makeRequest('/create_user', {
    ...testUser2,
    manager_id: "550e8400-e29b-41d4-a716-446655440999"
  });
  console.log(result5.success ? '❌ Should have failed' : '✅ Correctly failed:', result5.error.error);
}

async function testGetUsers() {
  console.log('\n=== Testing Get Users ===');
  
  // Test 1: Get all users
  console.log('1. Getting all users...');
  const result1 = await makeRequest('/get_users', {});
  if (result1.success) {
    console.log('✅ Success:', result1.data.users.length, 'users found');
    result1.data.users.forEach(user => {
      console.log(`   - ${user.full_name} (${user.mob_num})`);
    });
  } else {
    console.log('❌ Failed:', result1.error.error);
  }
  
  // Test 2: Get user by mobile number
  console.log('2. Getting user by mobile number...');
  const result2 = await makeRequest('/get_users', { mob_num: "6123456789" });
  if (result2.success) {
    console.log('✅ Success:', result2.data.users.length, 'users found');
  } else {
    console.log('❌ Failed:', result2.error.error);
  }
  
  // Test 3: Get users by manager
  console.log('3. Getting users by manager...');
  const result3 = await makeRequest('/get_users', { 
    manager_id: "550e8400-e29b-41d4-a716-446655440001" 
  });
  if (result3.success) {
    console.log('✅ Success:', result3.data.users.length, 'users found for manager');
  } else {
    console.log('❌ Failed:', result3.error.error);
  }
}

async function testUpdateUser(userId) {
  console.log('\n=== Testing Update User ===');
  
  if (!userId) {
    console.log('❌ No user ID available for update test');
    return;
  }
  
  // Test 1: Update user name
  console.log('1. Updating user name...');
  const result1 = await makeRequest('/update_user', {
    user_ids: [userId],
    update_data: { full_name: "John Updated Doe" }
  });
  if (result1.success) {
    console.log('✅ Success:', result1.data.message);
  } else {
    console.log('❌ Failed:', result1.error.error);
  }
  
  // Test 2: Update multiple fields
  console.log('2. Updating multiple fields...');
  const result2 = await makeRequest('/update_user', {
    user_ids: [userId],
    update_data: { 
      full_name: "John Final Doe",
      mob_num: "9876543210"
    }
  });
  if (result2.success) {
    console.log('✅ Success:', result2.data.message);
  } else {
    console.log('❌ Failed:', result2.error.error);
  }
  
  // Test 3: Update manager
  console.log('3. Updating manager...');
  const result3 = await makeRequest('/update_user', {
    user_ids: [userId],
    update_data: { 
      manager_id: "550e8400-e29b-41d4-a716-446655440002"
    }
  });
  if (result3.success) {
    console.log('✅ Success:', result3.data.message);
  } else {
    console.log('❌ Failed:', result3.error.error);
  }
}

async function testUpdateUserErrors() {
  console.log('\n=== Testing Update User Error Cases ===');
  
  // Test 1: Invalid user IDs
  console.log('1. Testing invalid user IDs...');
  const result1 = await makeRequest('/update_user', {
    user_ids: ["invalid-uuid"],
    update_data: { full_name: "Test" }
  });
  console.log(result1.success ? '❌ Should have failed' : '✅ Correctly failed:', result1.error.error);
  
  // Test 2: Empty update data
  console.log('2. Testing empty update data...');
  const result2 = await makeRequest('/update_user', {
    user_ids: ["550e8400-e29b-41d4-a716-446655440001"],
    update_data: {}
  });
  console.log(result2.success ? '❌ Should have failed' : '✅ Correctly failed:', result2.error.error);
  
  // Test 3: Non-existent user
  console.log('3. Testing non-existent user...');
  const result3 = await makeRequest('/update_user', {
    user_ids: ["550e8400-e29b-41d4-a716-446655440999"],
    update_data: { full_name: "Test" }
  });
  console.log(result3.success ? '❌ Should have failed' : '✅ Correctly failed:', result3.error.error);
}

async function testDeleteUser(userId) {
  console.log('\n=== Testing Delete User ===');
  
  if (!userId) {
    console.log('❌ No user ID available for delete test');
    return;
  }
  
  // Test 1: Delete by user ID
  console.log('1. Deleting user by ID...');
  const result1 = await makeRequest('/delete_user', { user_id: userId });
  if (result1.success) {
    console.log('✅ Success:', result1.data.message);
  } else {
    console.log('❌ Failed:', result1.error.error);
  }
  
  // Test 2: Verify user is deleted
  console.log('2. Verifying user is deleted...');
  const result2 = await makeRequest('/get_users', { user_id: userId });
  if (result2.success && result2.data.users.length === 0) {
    console.log('✅ Success: User not found (deleted)');
  } else {
    console.log('❌ Failed: User still exists');
  }
}

async function testDeleteUserErrors() {
  console.log('\n=== Testing Delete User Error Cases ===');
  
  // Test 1: No user_id or mob_num
  console.log('1. Testing missing user_id and mob_num...');
  const result1 = await makeRequest('/delete_user', {});
  console.log(result1.success ? '❌ Should have failed' : '✅ Correctly failed:', result1.error.error);
  
  // Test 2: Non-existent user
  console.log('2. Testing non-existent user...');
  const result2 = await makeRequest('/delete_user', { 
    user_id: "550e8400-e29b-41d4-a716-446655440999" 
  });
  console.log(result2.success ? '❌ Should have failed' : '✅ Correctly failed:', result2.error.error);
}

async function testHealthCheck() {
  console.log('\n=== Testing Health Check ===');
  
  try {
    const response = await axios.get('http://localhost:3000/health');
    console.log('✅ Health check successful:', response.data.message);
  } catch (error) {
    console.log('❌ Health check failed:', error.message);
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting API Tests...');
  console.log('Make sure the server is running on http://localhost:3000');
  
  // Wait a moment for server to be ready
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Test health check first
  await testHealthCheck();
  
  // Test create user and get the user ID for later tests
  const userId = await testCreateUser();
  
  // Test error cases for create user
  await testCreateUserWithErrors();
  
  // Test get users
  await testGetUsers();
  
  // Test update user
  await testUpdateUser(userId);
  
  // Test error cases for update user
  await testUpdateUserErrors();
  
  // Test delete user
  await testDeleteUser(userId);
  
  // Test error cases for delete user
  await testDeleteUserErrors();
  
  console.log('\n🎉 All tests completed!');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  makeRequest,
  testCreateUser,
  testGetUsers,
  testUpdateUser,
  testDeleteUser,
  runTests
};
