# Authentication & User Management API

A secure RESTful API built with **Node.js, Express.js, and MongoDB**. This project provides authentication, user management, Google OAuth authentication, email verification, password recovery, refresh token rotation, and profile photo uploads.

## Features

### Authentication & Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based access token authentication.
- Role-based access control (Admin and User).
- Protected routes using authentication middleware.
- Password change detection to invalidate older access tokens.
- Google OAuth 2.0 authentication using Passport.js.
- Automatic account creation for new Google users.
- Google accounts can set a local password and subsequently use email/password login.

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
- Set a password for Google-authenticated accounts.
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
- Documentation configuration through environment variables.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB | Database |
| Mongoose | ODM |
| JWT (jsonwebtoken) | Access token authentication |
| bcrypt | Password hashing |
| Passport Google OAuth 2.0 | Google authentication |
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
│   ├── env.js
│   └── passport.js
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

Configure the variables required by your `src/config/env.js`, including the following categories:

```env
NODE_ENV=development
PORT=3000

MONGODB_URI=your_mongodb_connection_string

JWT_ACCESS_SECRET=your_access_token_secret
JWT_ACCESS_EXPIRES_IN=15m

CLIENT_URL=http://localhost:3000

ENABLE_DOCS=true

EMAIL_HOST=your_smtp_host
EMAIL_PORT=your_smtp_port
EMAIL_USERNAME=your_email_username
EMAIL_PASSWORD=your_email_password
EMAIL_FROM=your_sender_email

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
```

Make sure the variable names match the ones defined in your actual `src/config/env.js`.

**Important:**
- Never commit your `.env` file.
- Use strong, randomly generated secrets.
- Configure your SMTP credentials before testing email features.
- Configure Google OAuth credentials in Google Cloud Console.
- Add the callback URL to the authorized redirect URIs in Google Cloud Console.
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
| POST | `/login` | Login using email and password |
| POST | `/verify-email` | Verify email address |
| POST | `/resend-verification` | Resend verification email |
| POST | `/forgot-password` | Request password reset |
| POST | `/reset-password` | Reset password |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Logout and revoke refresh token |
| GET | `/google` | Start Google OAuth authentication |
| GET | `/google/callback` | Handle Google OAuth callback |
| PATCH | `/set-password` | Set a password for a Google account |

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

It includes the documented authentication, user management, and Google OAuth endpoints, as well as JWT Bearer authentication support.

To enable or disable Swagger documentation, configure:

```env
ENABLE_DOCS=true
```

Set it to `false` in production unless public documentation is intentionally required.

## Authentication Flows

### Email and Password Authentication

1. A user registers using the signup endpoint.
2. The server hashes the password and creates the user account.
3. A verification email is sent to the registered email address.
4. The user verifies their email using the verification token.
5. The user logs in and receives an access token.
6. A refresh token is issued in an HTTP-only cookie.
7. Protected endpoints require a valid access token.
8. When the access token expires, the refresh endpoint issues a new access token and rotates the refresh token.
9. Logout revokes the refresh token.

### Google OAuth Authentication

1. The user opens the Google authentication endpoint.
2. The server redirects the user to Google.
3. The user authenticates and grants the requested permissions.
4. Google redirects back to the configured callback endpoint.
5. The server checks the Google profile and verified email.
6. A new account is created if the Google account has not been registered before.
7. The server issues an access token and an HTTP-only refresh token cookie.

### Setting a Password for Google Accounts

1. A Google-authenticated user accesses the protected Set Password endpoint.
2. The user submits a new password and confirmation.
3. The server validates the input and checks that the account does not already have a password.
4. The password is hashed using bcrypt before being stored.
5. Existing refresh tokens are revoked.
6. The user is required to log in again.

Google accounts retain their Google authentication provider even after setting a local password.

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
- Mongoose query filters are sanitized.
- Sensitive user fields are excluded from API responses.
- Secrets and credentials are managed through environment variables.

## License

Released under the [MIT License](LICENSE).

Built by **Nayra Soliman**.

---

*This project was developed as a backend learning project focused on authentication, security, OAuth integration, and REST API development.*
