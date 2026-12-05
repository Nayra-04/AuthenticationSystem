# Authentication & User Management API

A secure RESTful API built with **Node.js, Express.js, and MongoDB**. This project provides authentication, user management, email verification, password recovery, refresh token rotation, and profile photo uploads.

## Features

### Authentication & Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based access token authentication.
- Role-based access control (Admin and User).
- Protected routes using authentication middleware.
- Password change detection to invalidate older access tokens.

### Refresh Token Management
- Secure, opaque refresh tokens generated using cryptographically secure random values.
- SHA-256 hashing before storing refresh tokens in the database.
- Refresh token rotation.
- Refresh token reuse detection.
- Token family revocation.
- HTTP-only refresh token cookies.
- Secure logout and token revocation.

### Email Management
- Email verification after registration.
- Resend verification email.
- Secure email change with verification.
- Password reset using time-limited tokens.
- Email notifications through Nodemailer.

### User Management
- Get the authenticated user's profile.
- Update profile information.
- Change password after verifying the current password.
- Update profile photo.
- Admin-only endpoint for retrieving users.

### Profile Photo Upload
- Image uploads using Multer.
- In-memory file storage.
- Image processing and resizing using Sharp.
- JPEG output with optimized quality.
- File type and size restrictions.

### Security
- Helmet security headers.
- CORS configuration.
- Request body size limits.
- Rate limiting on sensitive endpoints.
- Mongoose query filter sanitization.
- Input validation using Zod.
- Centralized error handling.
- Environment variable configuration.
- Sensitive fields excluded from user responses.

### API Documentation
- OpenAPI 3.0 specification.
- Interactive API documentation using Swagger UI.
- JWT Bearer authentication support.
- API testing directly through Swagger UI.
- Documentation enabled or disabled through environment configuration.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB | Database |
| Mongoose | ODM |
| JWT (jsonwebtoken) | Access token authentication |
| bcrypt | Password hashing |
| Multer | File uploads |
| Sharp | Image processing |
| Nodemailer | Email delivery |
| Zod | Request validation |
| Helmet | HTTP security headers |
| CORS | Cross-origin configuration |
| express-rate-limit | Rate limiting |
| Swagger UI Express | API documentation |
| YAML | OpenAPI specification parsing |
| Morgan | HTTP request logging |
| Cookie Parser | Cookie handling |

## Project Structure

```text
src/
├── config/
│   └── env.js
├── controllers/
│   ├── authController.js
│   └── userController.js
├── docs/
│   ├── openapi.yaml
│   └── swagger.js
├── middleware/
│   ├── authMiddleware.js
│   ├── errorMiddleware.js
│   ├── uploadMiddleware.js
│   └── rateLimiters.js
├── models/
│   ├── userModel.js
│   ├── refreshTokenModel.js
│   └── verificationTokenModel.js
├── routes/
│   ├── authRoutes.js
│   └── userRoutes.js
├── utils/
│   ├── email.js
│   ├── AppError.js
│   └── catchAsync.js
├── validators/
│   ├── authValidator.js
│   └── validateMiddleware.js
├── public/
│   └── img/
│       └── users/
├── app.js
└── server.js
```

*Note: Adjust the structure above if your actual project contains additional files or different filenames.*

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/Nayra-04/AuthenticationSystem.git
cd AuthenticationSystem
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Use the following template:

```env
NODE_ENV=development
PORT=3000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_access_token_secret
JWT_EXPIRES_IN=15m

CLIENT_URL=http://localhost:3000

ENABLE_DOCS=true

EMAIL_HOST=your_smtp_host
EMAIL_PORT=your_smtp_port
EMAIL_USERNAME=your_email_username
EMAIL_PASSWORD=your_email_password
EMAIL_FROM=your_sender_email
```

Make sure to use the exact environment variable names defined in your `src/config/env.js`.

**Important:**
- Never commit your `.env` file.
- Use strong, randomly generated secrets.
- Configure your SMTP credentials before testing email features.
- Use a separate frontend URL if your frontend runs on a different port.

### 4. Start the server

Use your configured development script:

```bash
npm run dev
```

Or your production script:

```bash
npm start
```

## API Endpoints

Base URL:

```text
http://localhost:3000
```

### Authentication Routes

Base path: `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/signup` | Register a new user |
| POST | `/login` | Login |
| POST | `/verify-email` | Verify email address |
| POST | `/resend-verification` | Resend verification email |
| POST | `/forgot-password` | Request password reset |
| POST | `/reset-password` | Reset password |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Logout and revoke refresh token |

### User Routes

Base path: `/api/users`

All user routes require authentication.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/me` | Authenticated | Get current user profile |
| GET | `/` | Admin | Get all users |
| PATCH | `/change-password` | Authenticated | Change password |
| PATCH | `/update-me` | Authenticated | Update profile information |
| PATCH | `/update-photo` | Authenticated | Upload profile photo |

## API Documentation

Interactive API documentation is available through Swagger UI.

When documentation is enabled, visit:

```text
http://localhost:3000/api-docs
```

The documentation is defined in:

```text
src/docs/openapi.yaml
```

To enable or disable Swagger documentation:

```env
ENABLE_DOCS=true
```

Set it to `false` in production unless public documentation is intentionally required.

## Authentication Flow

1. A user registers using the signup endpoint.
2. The server hashes the password and creates the user account.
3. A verification email is sent to the registered email address.
4. The user verifies their email using the verification token.
5. The user logs in and receives an access token.
6. A refresh token is issued in an HTTP-only cookie.
7. Protected endpoints require a valid access token.
8. When the access token expires, the refresh endpoint issues a new access token and rotates the refresh token.
9. Logout revokes the refresh token.

## Error Handling

The API uses centralized error-handling middleware to provide consistent error responses.

Common HTTP status codes include:

| Status Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Bad request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Resource not found |
| 409 | Conflict |
| 429 | Too many requests |
| 500 | Internal server error |

## Security Considerations

- Passwords are never stored in plain text.
- Refresh tokens are stored as SHA-256 hashes.
- Access tokens are signed using a server-side secret.
- Refresh token cookies use HTTP-only settings.
- Sensitive endpoints are rate-limited.
- User input is validated before reaching controllers.
- Secrets and credentials are managed through environment variables.

## License

Released under the [MIT License](LICENSE).

Built by **Nayra Soliman**.

---

*This project was developed as a backend learning project focused on authentication, security, and REST API development.*
