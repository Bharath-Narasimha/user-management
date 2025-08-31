# User Management API

A comprehensive Node.js RESTful API for user management with SQLite database integration, featuring robust validation, error handling, and logging.

## Features

- **CRUD Operations**: Create, Read, Update, and Delete users
- **Data Validation**: Comprehensive validation for mobile numbers, PAN numbers, and UUIDs
- **Error Handling**: Robust error handling with meaningful error messages
- **Logging**: Winston-based logging with file and console output
- **Database**: SQLite database with proper indexing and relationships
- **Security**: Helmet.js for security headers and CORS support
- **Modular Architecture**: Clean separation of concerns with services, routes, and utilities

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd task-manager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

The server will start on `http://localhost:3000` by default.

## API Endpoints

### Base URL
```
http://localhost:3000/api
```

### 1. Create User
**Endpoint:** `POST /api/create_user`

**Payload:**
```json
{
  "full_name": "John Doe",
  "mob_num": "+911234567890",
  "pan_num": "ABCDE1234F",
  "manager_id": "550e8400-e29b-41d4-a716-446655440001"
}
```

**Validations:**
- `full_name`: Required, non-empty string
- `mob_num`: Valid 10-digit mobile number (supports +91, 0 prefixes)
- `pan_num`: Valid PAN format (ABCDE1234F)
- `manager_id`: Valid UUID v4, must exist and be active

**Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "user_id": "generated-uuid",
    "full_name": "John Doe",
    "mob_num": "1234567890",
    "pan_num": "ABCDE1234F",
    "manager_id": "550e8400-e29b-41d4-a716-446655440001"
  }
}
```

### 2. Get Users
**Endpoint:** `POST /api/get_users`

**Payload (Optional):**
```json
{
  "user_id": "uuid-v4",
  "mob_num": "1234567890",
  "manager_id": "uuid-v4"
}
```

**Functionality:**
- Returns all users if no filters provided
- Returns specific user when `user_id` or `mob_num` provided
- Returns all users managed by specific manager when `manager_id` provided

**Response:**
```json
{
  "success": true,
  "users": [
    {
      "user_id": "uuid-v4",
      "full_name": "John Doe",
      "mob_num": "1234567890",
      "pan_num": "ABCDE1234F",
      "manager_id": "550e8400-e29b-41d4-a716-446655440001",
      "is_active": 1,
      "created_at": "2024-01-01T10:00:00.000Z",
      "updated_at": "2024-01-01T10:00:00.000Z",
      "manager_is_active": 1
    }
  ]
}
```

### 3. Delete User
**Endpoint:** `POST /api/delete_user`

**Payload:**
```json
{
  "user_id": "uuid-v4"
}
```
OR
```json
{
  "mob_num": "1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

### 4. Update User
**Endpoint:** `POST /api/update_user`

**Payload:**
```json
{
  "user_ids": ["uuid-v4", "uuid-v4"],
  "update_data": {
    "full_name": "Jane Doe",
    "mob_num": "0987654321",
    "pan_num": "FGHIJ6789K",
    "manager_id": "550e8400-e29b-41d4-a716-446655440002"
  }
}
```

**Special Handling:**
- When updating `manager_id`, existing manager relationships are deactivated and new entries created
- Supports bulk updates for multiple users
- Validates all fields before updating

**Response:**
```json
{
  "success": true,
  "message": "Users updated successfully",
  "data": {
    "updated_users": 2,
    "update_data": {
      "full_name": "Jane Doe",
      "mob_num": "0987654321",
      "pan_num": "FGHIJ6789K",
      "manager_id": "550e8400-e29b-41d4-a716-446655440002"
    }
  }
}
```

## Database Schema

### Managers Table
```sql
CREATE TABLE managers (
  manager_id TEXT PRIMARY KEY,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Users Table
```sql
CREATE TABLE users (
  user_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  mob_num TEXT NOT NULL UNIQUE,
  pan_num TEXT NOT NULL UNIQUE,
  manager_id TEXT,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (manager_id) REFERENCES managers (manager_id)
);
```

### Indexes
- `idx_users_mob_num`: Index on mobile number for fast lookups
- `idx_users_manager_id`: Index on manager ID for relationship queries
- `idx_users_is_active`: Index on active status for filtering

### Sample Data
The application comes with pre-loaded sample managers:
- `550e8400-e29b-41d4-a716-446655440001` (Active)
- `550e8400-e29b-41d4-a716-446655440002` (Active)
- `550e8400-e29b-41d4-a716-446655440003` (Active)
- `550e8400-e29b-41d4-a716-446655440004` (Inactive)

## Validation Rules

### Mobile Number
- Must be 10 digits
- Supports prefixes: +91, 0
- Must start with 6, 7, 8, or 9
- Automatically normalized before storage

### PAN Number
- Format: ABCDE1234F (5 letters + 4 digits + 1 letter)
- Automatically converted to uppercase
- Spaces are removed

### UUID
- Must be valid UUID v4 format
- Used for user_id and manager_id

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "error": "Detailed error message"
}
```

Common error scenarios:
- Missing required fields
- Invalid data formats
- Duplicate mobile/PAN numbers
- Non-existent managers
- Database errors

## Logging

The application uses Winston for comprehensive logging:

- **Console Logging**: Colored output for development
- **File Logging**: 
  - `logs/app.log`: All application logs
  - `logs/error.log`: Error-level logs only
- **Log Rotation**: 5MB max file size, 5 files max

Log levels include:
- `info`: General application flow
- `warn`: Validation failures, business logic issues
- `error`: System errors, database failures

## Project Structure

```
task-manager/
├── server.js              # Main application entry point
├── package.json           # Dependencies and scripts
├── README.md             # This file
├── database/
│   └── database.js       # Database configuration and initialization
├── routes/
│   └── userRoutes.js     # API route handlers
├── services/
│   └── userService.js    # Business logic layer
├── utils/
│   ├── logger.js         # Winston logger configuration
│   └── validation.js     # Data validation utilities
├── data/
│   └── user_management.db # SQLite database file
└── logs/
    ├── app.log           # Application logs
    └── error.log         # Error logs
```

## Testing the API

### Using curl

1. **Create a user:**
```bash
curl -X POST http://localhost:3000/api/create_user \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "John Doe",
    "mob_num": "+911234567890",
    "pan_num": "ABCDE1234F",
    "manager_id": "550e8400-e29b-41d4-a716-446655440001"
  }'
```

2. **Get all users:**
```bash
curl -X POST http://localhost:3000/api/get_users \
  -H "Content-Type: application/json" \
  -d '{}'
```

3. **Get user by mobile number:**
```bash
curl -X POST http://localhost:3000/api/get_users \
  -H "Content-Type: application/json" \
  -d '{"mob_num": "1234567890"}'
```

4. **Update user:**
```bash
curl -X POST http://localhost:3000/api/update_user \
  -H "Content-Type: application/json" \
  -d '{
    "user_ids": ["user-uuid-here"],
    "update_data": {
      "full_name": "Jane Doe"
    }
  }'
```

5. **Delete user:**
```bash
curl -X POST http://localhost:3000/api/delete_user \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user-uuid-here"}'
```

### Using Postman

Import the following collection:

```json
{
  "info": {
    "name": "User Management API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Create User",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "http://localhost:3000/api/create_user",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"full_name\": \"John Doe\",\n  \"mob_num\": \"+911234567890\",\n  \"pan_num\": \"ABCDE1234F\",\n  \"manager_id\": \"550e8400-e29b-41d4-a716-446655440001\"\n}"
        }
      }
    },
    {
      "name": "Get Users",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "http://localhost:3000/api/get_users",
        "body": {
          "mode": "raw",
          "raw": "{}"
        }
      }
    },
    {
      "name": "Delete User",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "http://localhost:3000/api/delete_user",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"user_id\": \"user-uuid-here\"\n}"
        }
      }
    },
    {
      "name": "Update User",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "http://localhost:3000/api/update_user",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"user_ids\": [\"user-uuid-here\"],\n  \"update_data\": {\n    \"full_name\": \"Jane Doe\"\n  }\n}"
        }
      }
    }
  ]
}
```

## Health Check

Check if the API is running:
```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "OK",
  "message": "User Management API is running"
}
```

## Environment Variables

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment mode (development/production)
- `LOG_LEVEL`: Logging level (default: info)

## Dependencies

- **express**: Web framework
- **sqlite3**: SQLite database driver
- **uuid**: UUID generation
- **winston**: Logging library
- **cors**: Cross-origin resource sharing
- **helmet**: Security headers
- **nodemon**: Development auto-restart (dev dependency)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
