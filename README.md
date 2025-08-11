# FuelFriend Authentication Backend

Backend autentikasi lengkap untuk aplikasi FuelFriend dengan Node.js, Express, PostgreSQL, dan Google OAuth 2.0.

## 🚀 Fitur

- ✅ Login dengan email/nomor telepon dan password
- ✅ Login dengan Google OAuth 2.0  
- ✅ Registrasi pengguna baru
- ✅ Autentikasi JWT dengan middleware
- ✅ Hash password dengan bcrypt
- ✅ Validasi input dengan Zod
- ✅ Database PostgreSQL dengan Drizzle ORM
- ✅ Error handling dan response format konsisten

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL database
- Google OAuth 2.0 credentials (opsional untuk Google login)

## 🛠️ Setup & Installation

### 1. Clone dan Install Dependencies

```bash
# Dependencies sudah terinstall di project ini
npm install
```

### 2. Environment Variables

Copy file `.env.example` ke `.env` dan sesuaikan konfigurasi:

```bash
cp .env.example .env
```

Edit file `.env`:

```env
# Database Configuration
DATABASE_URL=postgresql://...
PGHOST=...
PGPORT=...
PGUSER=...
PGPASSWORD=...
PGDATABASE=...

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d

# Google OAuth (opsional)
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### 3. Database Setup

Database schema sudah otomatis di-push. Jika perlu re-sync:

```bash
npm run db:push
```

### 4. Start Server

```bash
npm run dev
```

Server akan berjalan di `http://localhost:5000`

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Registrasi pengguna baru | ❌ |
| POST | `/api/auth/login` | Login dengan email/phone | ❌ |
| POST | `/api/auth/google-login` | Login dengan Google OAuth | ❌ |
| GET | `/api/auth/me` | Dapatkan data user saat ini | ✅ |
| POST | `/api/auth/logout` | Logout (client-side) | ✅ |

### Utility Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/health` | Health check server | ❌ |
| GET | `/api/protected` | Contoh protected route | ✅ |
| GET | `/api/users/profile` | Profile pengguna | ✅ |

## 🧪 Testing dengan Postman

### 1. Registrasi Pengguna

```
POST /api/auth/register
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+6281234567890",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 1,
      "fullName": "John Doe",
      "email": "john@example.com",
      "phone": "+6281234567890"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### 2. Login

```
POST /api/auth/login
Content-Type: application/json

{
  "identifier": "john@example.com",
  "password": "password123"
}
```

### 3. Google Login

```
POST /api/auth/google-login
Content-Type: application/json

{
  "idToken": "google-id-token-here"
}
```

### 4. Akses Protected Route

```
GET /api/auth/me
Authorization: Bearer your-jwt-token-here
```

### 5. Health Check

```
GET /api/health
```

## 🔐 Google OAuth Setup

### 1. Buat Google OAuth 2.0 Credentials

1. Pergi ke [Google Cloud Console](https://console.cloud.google.com/)
2. Buat project baru atau pilih project existing
3. Enable Google+ API
4. Buat OAuth 2.0 Client ID
5. Tambahkan authorized domains
6. Copy Client ID ke environment variable

### 2. Frontend Integration

Untuk frontend React, gunakan library seperti `@google-cloud/oauth2`:

```javascript
// Frontend example
const handleGoogleLogin = async (googleResponse) => {
  const response = await fetch('/api/auth/google-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: googleResponse.credential })
  });
  
  const data = await response.json();
  if (data.success) {
    localStorage.setItem('token', data.data.token);
    // Redirect ke dashboard
  }
};
```

## 🚀 Deployment

### Deploy di Cloud Platform
1. Set up PostgreSQL database
2. Configure environment variables
3. Deploy aplikasi ke platform pilihan

### Deploy di Platform Lain

**Heroku:**
```bash
heroku create your-app-name
heroku addons:create heroku-postgresql
heroku config:set JWT_SECRET=your-secret
git push heroku main
```

**Railway:**
```bash
railway login
railway init
railway add postgresql
railway deploy
```

**Vercel/Netlify:**
- Deploy hanya frontend
- Backend perlu platform terpisah seperti Railway/Heroku

## 🔧 Database Schema

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE,
  password TEXT,
  full_name TEXT,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  google_id TEXT UNIQUE,
  profile_image TEXT,
  is_email_verified BOOLEAN DEFAULT false,
  is_phone_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## 🛡️ Security Features

- ✅ Password hashing dengan bcrypt (12 rounds)
- ✅ JWT dengan expiration
- ✅ Input validation dengan Zod
- ✅ SQL injection protection dengan Drizzle ORM
- ✅ Error handling yang tidak expose sensitive data
- ✅ CORS configuration
- ✅ Rate limiting (dapat ditambahkan)

## 📝 Response Format

Semua API response menggunakan format konsisten:

**Success Response:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // response data here
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error message",
  "errors": [
    // validation errors (optional)
  ]
}
```

## 🐛 Troubleshooting

### Common Issues:

1. **JWT Secret Error**: Pastikan `JWT_SECRET` di environment variables
2. **Database Connection**: Check `DATABASE_URL` dan koneksi PostgreSQL  
3. **Google OAuth Error**: Verify `GOOGLE_CLIENT_ID` dan domain authorization
4. **CORS Issues**: Tambahkan domain frontend ke CORS config

### Development Tips:

- Use Postman collection untuk testing
- Check server logs untuk debugging
- Validate JWT tokens di [jwt.io](https://jwt.io)
- Test Google OAuth di development dengan localhost

## 📚 Dependencies

- **express**: Web framework
- **jsonwebtoken**: JWT authentication
- **bcryptjs**: Password hashing
- **google-auth-library**: Google OAuth verification
- **drizzle-orm**: Database ORM
- **zod**: Input validation
- **validator**: Additional validation utilities

## 🤝 Contributing

1. Fork repository
2. Create feature branch
3. Make changes
4. Add tests
5. Submit pull request

---

**🎉 Backend authentication sudah siap digunakan!**

Test semua endpoint dan sesuaikan dengan kebutuhan frontend aplikasi FuelFriend Anda.