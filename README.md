# VaultPass Backend

A simple VaultPass backend built with Node.js, Express, MongoDB, and Mongoose.
This project includes secure authentication, role-based access control, account lockout protection, and suspicious activity logging.


2. Create a `.env` file with the required values (already included):

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/vaultpass
JWT_SECRET=supersecretjwtkey
JWT_EXPIRES_IN=1h

```

## API Routes

### Public
- `GET /api/public/message`
  - Response: `{ "message": "This route is public" }`

### Auth
- `POST /api/auth/register`
  - Request body: `{ "fullName", "email", "password", "role" }`
  - Roles: `user`, `moderator`, `admin`
  - Returns: JWT token and user data

- `POST /api/auth/login`
  - Request body: `{ "email", "password" }`
  - Returns: JWT token and user data

### User
- `GET /api/user/profile`
  - Protected route
  - Requires header: `Authorization: Bearer <token>`

### Moderator
- `GET /api/moderator/reports`
  - Protected route
  - Accessible by `moderator` and `admin`

### Admin
- `DELETE /api/admin/user/:id`
  - Protected route
  - Only `admin` can delete users
  - Admins cannot delete themselves

- `POST /api/admin/promote/:id`
  - Protected route
  - Only `admin` can promote users
  - Cannot promote another admin

## Notes

- JWT tokens expire after 1 hour.
- Accounts lock for 15 minutes after 5 failed logins within 10 minutes.
- Logs are stored in MongoDB for failed login attempts, forbidden access, and deleted accounts.
