# 📡 API Documentation

Complete API reference for the Multi-Location Shift Scheduler.

---

## Table of Contents

1. [Authentication](#authentication)
2. [Employees](#employees)
3. [Locations](#locations)
4. [Positions](#positions)
5. [Shifts](#shifts)
6. [Shift Templates](#shift-templates)
7. [Schedules](#schedules)
8. [Time Off](#time-off)
9. [Error Handling](#error-handling)

---

## Authentication

### Login

**Endpoint**: `POST /api/auth/signin`

**Managed by**: NextAuth (credentials provider)

**Request Body**:
```json
{
  "email": "admin@company.com",
  "password": "admin123"
}
```

**Response**:
```json
{
  "user": {
    "id": "user-id",
    "email": "admin@company.com",
    "name": "Admin User",
    "role": "ADMIN",
    "locationId": null
  },
  "expires": "2025-12-31T23:59:59.999Z"
}
```

### Get Session

**Endpoint**: `GET /api/auth/session`

**Response**:
```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "role": "EMPLOYEE",
    "locationId": "location-id"
  },
  "expires": "2025-12-31T23:59:59.999Z"
}
```

### Password Reset

#### Request Reset

**Endpoint**: `POST /api/auth/password-reset/request`

**Auth**: Admin only

**Request Body**:
```json
{
  "employeeId": "user-id"
}
```

**Response**:
```json
{
  "resetLink": "http://localhost:3000/reset-password?token=abc123"
}
```

#### Verify Token

**Endpoint**: `POST /api/auth/password-reset/verify`

**Request Body**:
```json
{
  "token": "abc123"
}
```

**Response**:
```json
{
  "valid": true,
  "email": "user@example.com",
  "name": "User Name"
}
```

#### Reset Password

**Endpoint**: `POST /api/auth/password-reset/reset`

**Request Body**:
```json
{
  "token": "abc123",
  "password": "newpassword123"
}
```

**Response**:
```json
{
  "message": "Password reset successfully"
}
```

---

## Employees

### Get All Employees

**Endpoint**: `GET /api/employees`

**Auth**: Admin/Manager

**Query Parameters**:
- `locationId` (optional): Filter by location

**Response**:
```json
[
  {
    "id": "employee-id",
    "email": "employee@example.com",
    "name": "Employee Name",
    "role": "EMPLOYEE",
    "locationId": "location-id",
    "location": {
      "id": "location-id",
      "name": "Port Saint Lucie"
    },
    "defaultPosition": "Server",
    "phone": "555-1234",
    "profilePhoto": "s3-key-or-null",
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
]
```

### Create Employee

**Endpoint**: `POST /api/employees`

**Auth**: Admin only

**Content-Type**: `multipart/form-data`

**Request Body** (FormData):
```
email: "new@example.com"
name: "New Employee"
password: "password123"
role: "EMPLOYEE"
locationId: "location-id"
defaultPosition: "Server"
phone: "555-5678"
profilePhoto: File (optional)
```

**Response**:
```json
{
  "id": "new-employee-id",
  "email": "new@example.com",
  "name": "New Employee",
  "role": "EMPLOYEE",
  "locationId": "location-id",
  "location": {
    "id": "location-id",
    "name": "Port Saint Lucie"
  },
  "defaultPosition": "Server",
  "phone": "555-5678",
  "profilePhoto": "uploads/123456-photo.jpg"
}
```

### Update Employee

**Endpoint**: `PUT /api/employees/[id]`

**Auth**: Admin only

**Content-Type**: `multipart/form-data`

**Request Body**: Same as Create (all fields optional)

**Response**: Updated employee object

### Delete Employee

**Endpoint**: `DELETE /api/employees/[id]`

**Auth**: Admin only

**Response**:
```json
{
  "message": "Employee deleted successfully"
}
```

---

## Locations

### Get All Locations

**Endpoint**: `GET /api/locations`

**Auth**: Public (for active locations)

**Query Parameters**:
- `includeInactive` (optional): Include inactive locations (Admin only)

**Response**:
```json
[
  {
    "id": "location-id",
    "name": "Port Saint Lucie",
    "address": "123 Main St, Port Saint Lucie, FL 34952",
    "phone": "555-0001",
    "isActive": true,
    "_count": {
      "users": 5,
      "shifts": 20
    }
  }
]
```

### Create Location

**Endpoint**: `POST /api/locations`

**Auth**: Admin only

**Request Body**:
```json
{
  "name": "New Location",
  "address": "456 Oak Ave, City, ST 12345",
  "phone": "555-9999",
  "isActive": true
}
```

**Response**: Created location object

---

## Positions

### Get All Positions

**Endpoint**: `GET /api/positions`

**Auth**: Public

**Response**:
```json
[
  {
    "id": "position-id",
    "name": "Server",
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
]
```

### Create Position

**Endpoint**: `POST /api/positions`

**Auth**: Admin only

**Request Body**:
```json
{
  "name": "Dishwasher"
}
```

**Response**: Created position object

---

## Shifts

### Get Shifts

**Endpoint**: `GET /api/shifts`

**Auth**: Role-dependent

**Query Parameters**:
- `weekStart` (required): ISO date string (e.g., "2025-11-23")
- `locationId` (optional): Filter by location
- `employeeId` (optional): Filter by employee
- `public` (optional): Public access (published shifts only)

**Access Control**:
- **Public**: Only published shifts for specified location
- **Employee**: Own published shifts at their location
- **Manager**: All shifts at their assigned location
- **Admin**: All shifts (can filter by location/employee)

**Response**:
```json
[
  {
    "id": "shift-id",
    "employeeId": "employee-id",
    "employee": {
      "id": "employee-id",
      "name": "Employee Name",
      "profilePhoto": "s3-key-or-null"
    },
    "positionId": "position-id",
    "position": {
      "id": "position-id",
      "name": "Server"
    },
    "locationId": "location-id",
    "location": {
      "id": "location-id",
      "name": "Port Saint Lucie"
    },
    "date": "2025-11-23T00:00:00.000Z",
    "startTime": "09:00",
    "endTime": "17:00",
    "totalHours": 8.0,
    "templateName": "Morning Shift",
    "color": "#3b82f6",
    "status": "PUBLISHED",
    "createdAt": "2025-11-20T00:00:00.000Z"
  }
]
```

### Create Shift

**Endpoint**: `POST /api/shifts`

**Auth**: Admin/Manager

**Request Body**:
```json
{
  "employeeId": "employee-id",
  "positionId": "position-id",
  "locationId": "location-id",
  "date": "2025-11-23T00:00:00.000Z",
  "startTime": "09:00",
  "endTime": "17:00",
  "templateName": "Morning Shift",
  "color": "#3b82f6"
}
```

**Note**: `totalHours` is calculated automatically

**Response**: Created shift object (same structure as GET)

### Update Shift

**Endpoint**: `PUT /api/shifts/[id]`

**Auth**: Admin/Manager

**Request Body**: Same as Create (all fields optional)

**Response**: Updated shift object

### Delete Shift

**Endpoint**: `DELETE /api/shifts/[id]`

**Auth**: Admin/Manager

**Response**:
```json
{
  "message": "Shift deleted successfully"
}
```

### Bulk Copy Shifts

**Endpoint**: `POST /api/shifts/bulk-copy`

**Auth**: Admin/Manager

**Request Body**:
```json
{
  "shiftIds": ["shift-id-1", "shift-id-2"],
  "targetWeekStart": "2025-11-30"
}
```

**Logic**:
- Copies shifts to the same day-of-week in the target week
- Example: Monday shift → Monday of target week
- Preserves all shift properties (time, location, employee, etc.)

**Response**:
```json
{
  "message": "2 shifts copied successfully"
}
```

### Bulk Delete Shifts

**Endpoint**: `POST /api/shifts/bulk-delete`

**Auth**: Admin/Manager

**Request Body**:
```json
{
  "shiftIds": ["shift-id-1", "shift-id-2"]
}
```

**Response**:
```json
{
  "message": "2 shifts deleted successfully"
}
```

---

## Shift Templates

### Get All Templates

**Endpoint**: `GET /api/shift-templates`

**Auth**: Admin/Manager

**Response**:
```json
[
  {
    "id": "template-id",
    "name": "Morning Shift",
    "startTime": "09:00",
    "endTime": "17:00",
    "color": "#3b82f6",
    "positionId": "position-id",
    "position": {
      "id": "position-id",
      "name": "Server"
    },
    "isActive": true,
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
]
```

### Create Template

**Endpoint**: `POST /api/shift-templates`

**Auth**: Admin only

**Request Body**:
```json
{
  "name": "Evening Shift",
  "startTime": "17:00",
  "endTime": "01:00",
  "color": "#ef4444",
  "positionId": "position-id"
}
```

**Response**: Created template object

### Update Template

**Endpoint**: `PUT /api/shift-templates/[id]`

**Auth**: Admin only

**Request Body**: Same as Create (all fields optional)

**Response**: Updated template object

### Delete Template

**Endpoint**: `DELETE /api/shift-templates/[id]`

**Auth**: Admin only

**Response**:
```json
{
  "message": "Template deleted successfully"
}
```

---

## Schedules

### Get Schedules

**Endpoint**: `GET /api/schedules`

**Auth**: Public (for published schedules)

**Query Parameters**:
- `weekStart` (optional): Filter by week start date
- `locationId` (optional): Filter by location

**Response**:
```json
[
  {
    "id": "schedule-id",
    "weekStart": "2025-11-23T00:00:00.000Z",
    "locationId": "location-id",
    "location": {
      "id": "location-id",
      "name": "Port Saint Lucie"
    },
    "isPublished": true,
    "publishedAt": "2025-11-22T10:00:00.000Z",
    "publishedBy": "admin-id"
  }
]
```

### Publish/Unpublish Schedule

**Endpoint**: `POST /api/schedules`

**Auth**: Admin/Manager

**Request Body**:
```json
{
  "weekStart": "2025-11-23",
  "locationId": "location-id",
  "action": "publish"  // or "unpublish"
}
```

**Effect**:
- **Publish**: Sets all shifts for that week/location to `PUBLISHED` status
- **Unpublish**: Sets all shifts back to `DRAFT` status

**Response**: Created/updated schedule object

---

## Time Off

### Get Time-Off Requests

**Endpoint**: `GET /api/time-off`

**Auth**: Role-dependent

**Query Parameters**:
- `status` (optional): PENDING, APPROVED, or DENIED
- `employeeId` (optional): Filter by employee (Admin/Manager only)
- `locationId` (optional): Filter by location (Admin/Manager only)
- `startDate` (optional): Filter by start date range
- `endDate` (optional): Filter by end date range

**Access Control**:
- **Employee**: Only their own requests
- **Manager**: Requests for their location
- **Admin**: All requests

**Response**:
```json
[
  {
    "id": "request-id",
    "employeeId": "employee-id",
    "employee": {
      "id": "employee-id",
      "name": "Employee Name",
      "locationId": "location-id"
    },
    "startDate": "2025-12-01T00:00:00.000Z",
    "endDate": "2025-12-03T00:00:00.000Z",
    "reason": "Vacation",
    "status": "PENDING",
    "createdAt": "2025-11-20T00:00:00.000Z"
  }
]
```

### Create Time-Off Request

**Endpoint**: `POST /api/time-off`

**Auth**: Employee/Admin/Manager

**Request Body**:
```json
{
  "startDate": "2025-12-01",
  "endDate": "2025-12-03",
  "reason": "Vacation"
}
```

**Note**: `employeeId` is automatically set from session

**Response**: Created time-off request object

### Update Time-Off Request

**Endpoint**: `PUT /api/time-off/[id]`

**Auth**: Admin/Manager (for status changes)

**Request Body**:
```json
{
  "status": "APPROVED"  // or "DENIED"
}
```

**Response**: Updated time-off request object

### Delete Time-Off Request

**Endpoint**: `DELETE /api/time-off/[id]`

**Auth**: Employee (own requests) or Admin/Manager

**Response**:
```json
{
  "message": "Time-off request deleted successfully"
}
```

---

## Error Handling

### Standard Error Response

```json
{
  "error": "Error message describing what went wrong"
}
```

### HTTP Status Codes

- **200**: Success
- **201**: Created
- **400**: Bad Request (validation error)
- **401**: Unauthorized (not logged in)
- **403**: Forbidden (insufficient permissions)
- **404**: Not Found
- **500**: Internal Server Error

### Common Errors

#### Authentication Required

```json
{
  "error": "Unauthorized"
}
```
**Status**: 401

#### Insufficient Permissions

```json
{
  "error": "Admin access required"
}
```
**Status**: 403

#### Validation Error

```json
{
  "error": "Missing required field: locationId"
}
```
**Status**: 400

#### Not Found

```json
{
  "error": "Employee not found"
}
```
**Status**: 404

---

## Rate Limiting

Currently, no rate limiting is implemented. Consider adding rate limiting in production using:
- [next-rate-limit](https://www.npmjs.com/package/next-rate-limit)
- API Gateway rate limiting
- Cloudflare rate limiting

---

## Pagination

Currently, no pagination is implemented. All endpoints return full result sets. For production with large datasets, consider adding:

**Query Parameters**:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50)

**Response**:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "totalPages": 3
  }
}
```

---

## Webhooks

Currently not implemented. Future consideration for:
- Shift published notifications
- Time-off request status changes
- Schedule changes

---

**[⬆ Back to README](./README.md)**