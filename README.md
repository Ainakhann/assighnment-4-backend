# Secure Connect and Communication Platform

**BCA Lab 4 Assignment** — A clean, beginner-friendly backend platform built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **JWT**, **bcrypt**, **dotenv**, **Socket.IO**, **Node.js EventEmitter**, and a simple **HTML/CSS/Vanilla JS** test interface.

---

## Project Structure

```text
├── config/
│   └── db.js                  # MongoDB connection using Mongoose
├── controllers/
│   ├── adminController.js     # Admin-only endpoints (users, notes, stats, events)
│   ├── authController.js      # Register & Login with bcrypt + JWT
│   ├── noteController.js      # Notes CRUD with ownership validation
│   └── userController.js      # Protected user profile controller
├── events/
│   └── appEvents.js           # Node.js EventEmitter & activity listeners
├── middleware/
│   ├── authMiddleware.js      # Verifies "Bearer <token>" (401 missing, 403 invalid)
│   └── roleMiddleware.js      # RBAC middleware for 'user' and 'admin' roles
├── models/
│   ├── Message.js             # Chat message Mongoose schema
│   ├── Note.js                # Personal note Mongoose schema
│   └── User.js                # User Mongoose schema
├── public/
│   ├── app.js                 # Vanilla JS frontend (Fetch API + Socket.IO)
│   ├── index.html             # Simple UI for testing all features
│   └── style.css              # Clean styling
├── routes/
│   ├── adminRoutes.js         # /api/admin/*
│   ├── authRoutes.js          # /api/auth/*
│   ├── chatRoutes.js          # /api/chat/*
│   ├── noteRoutes.js          # /api/notes/*
│   └── userRoutes.js          # /api/users/*
├── scripts/
│   └── createAdmin.js         # CLI script to create/promote an Admin safely
├── socket/
│   └── chatSocket.js          # Socket.IO real-time chat + JWT handshake auth
├── .env.example               # Sample environment configuration
├── package.json
└── server.js                  # Application entry point
```

---

## Setup Instructions

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` (a default `.env` is already included for local testing) and make sure MongoDB is running locally or update `MONGO_URI` with your MongoDB Atlas connection string:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/secure_connect_db
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRES_IN=1d
   ```

3. **Start the server**
   ```bash
   npm start
   ```
   Open `http://localhost:5000` in your browser to use the built-in HTML/JS testing dashboard, or test with Postman / Thunder Client / `curl`.

4. **Create an Admin account (for RBAC testing)**
   Because the public `/api/auth/register` route always forces `role: "user"`, use the helper script to create or promote an admin:
   ```bash
   node scripts/createAdmin.js AdminUser admin@example.com admin123
   ```

---

## API Endpoints

### 1. Authentication (Public)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` (or `/api/auth/signup`) | Register a new user (`username`, `email`, `password`). Hashes password with `bcrypt`, assigns `role: "user"`. |
| `POST` | `/api/auth/login` | Authenticate with `email` and `password`, returns JWT token. |

### 2. Protected User Profile (Requires `Authorization: Bearer <token>`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/users/profile` | Returns the logged-in user's profile (`401` if no token, `403` if invalid). |
| `PUT` | `/api/users/profile` | Updates the logged-in user's `username`. |

### 3. Secure Notes API (Requires JWT + Ownership Check)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/notes` | Create a new personal note (`title`, `content`). |
| `GET` | `/api/notes` | List all notes belonging to the logged-in user. |
| `GET` | `/api/notes/:id` | Get a single note by ID (only if owned by the logged-in user). |
| `PUT` | `/api/notes/:id` | Update a note by ID (only if owned by the logged-in user). |
| `DELETE` | `/api/notes/:id` | Delete a note by ID (only if owned by the logged-in user). |

### 4. Real-Time Chat (Socket.IO + Protected History API)
| Type | Name / Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/chat/messages?room=general` | Fetch last 50 saved messages in a room (JWT protected). |
| Socket | `joinRoom` | Join/switch rooms (`general`, `study`, `announcements`). |
| Socket | `chatMessage` | Send a chat message `{ room, text }` (JWT verified on handshake). |
| Socket | `typing` | Broadcast typing indicator to other users in the room. |

### 5. Admin Routes (Requires JWT + `admin` role)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/users` | View all registered users (passwords excluded). |
| `GET` | `/api/admin/notes` | View all notes across all users. |
| `GET` | `/api/admin/stats` | View counts + recent `EventEmitter` audit logs. |
| `DELETE` | `/api/admin/users/:id` | Delete a user and their notes. |

---

## Key Concepts to Explain in Practical Viva

1. **Password Security (`bcrypt`)**: Passwords are salted and hashed with `bcrypt.genSalt(10)` and `bcrypt.hash()` before storing in MongoDB; login verifies using `bcrypt.compare()`.
2. **JWT Authentication (`jsonwebtoken`)**: On login, the server signs a token containing `{ id, username, email, role }` using `process.env.JWT_SECRET`. Protected routes use `verifyToken` middleware to check `Authorization: Bearer <token>`, returning `401` when missing and `403` when invalid/expired.
3. **Role-Based Access Control (RBAC)**: Signup always assigns `role: "user"`. The `authorizeRoles('admin')` middleware blocks normal users from admin routes with `403 Forbidden`.
4. **Ownership Authorization**: In `noteController.js`, `findOwnedNote()` checks `note.user.toString() === req.user._id.toString()` so users cannot read, edit, or delete other users' notes.
5. **Event-Driven Architecture (`EventEmitter`)**: `events/appEvents.js` uses Node's built-in `EventEmitter` to emit and log events (`user:registered`, `user:login`, `note:created`, `note:updated`, `note:deleted`, `chat:message`, `access:denied`).
6. **Real-Time Communication (`Socket.IO`)**: `socket/chatSocket.js` authenticates every WebSocket connection using the user's JWT before allowing room chat and broadcasts messages in real time.
