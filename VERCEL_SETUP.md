# 🚀 Setup Vercel Auto Deploy - Langkah demi Langkah

## 📋 Prerequisites
- ✅ GitHub repository sudah di-push
- ✅ Akun Vercel (gratis)
- ✅ Database production (Neon/PlanetScale)

## 🔗 Langkah 1: Connect GitHub ke Vercel

### 1.1 Login ke Vercel
1. Buka [vercel.com](https://vercel.com)
2. Login dengan GitHub account
3. Authorize Vercel untuk akses GitHub

### 1.2 Import Repository
1. Klik **"New Project"**
2. Pilih **"Import Git Repository"**
3. Pilih repository: `rahmivinnn/Fuel-Friendly-Agent-Mobile`
4. Pilih branch: `cursor/buat-aplikasi-fullstack-berfungsi-84cb`

## ⚙️ Langkah 2: Configure Project Settings

### 2.1 Build Settings
- **Framework Preset**: Other
- **Root Directory**: `./` (default)
- **Build Command**: `npm run vercel-build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### 2.2 Environment Variables
Set variables berikut di Vercel dashboard:

```bash
# Required
NODE_ENV=production
DATABASE_URL=your_database_url_here
JWT_SECRET=your-super-secret-jwt-key-change-this
SESSION_SECRET=your-session-secret-key-change-this

# Optional
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
SENDGRID_API_KEY=your_sendgrid_api_key
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
MAPBOX_ACCESS_TOKEN=your_mapbox_access_token
```

## 🗄️ Langkah 3: Setup Database Production

### 3.1 Neon Database (Recommended)
1. Buka [console.neon.tech](https://console.neon.tech)
2. Sign up/login
3. Create new project: `fuel-friendly-agent`
4. Copy connection string
5. Paste ke `DATABASE_URL` di Vercel

### 3.2 Run Database Migrations
```bash
# Set DATABASE_URL first
export DATABASE_URL="your_neon_connection_string"

# Run migrations
npm run db:push
```

## 🚀 Langkah 4: Deploy

### 4.1 Deploy dari Vercel Dashboard
1. Klik **"Deploy"** di Vercel dashboard
2. Tunggu build process selesai
3. Aplikasi akan live di URL yang diberikan

### 4.2 Deploy dari Command Line (Optional)
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

## ✅ Langkah 5: Verify Deployment

### 5.1 Test Endpoints
```bash
# Health check
curl https://your-app.vercel.app/api/health

# Fuel stations
curl https://your-app.vercel.app/api/fuel-stations

# Frontend
# Buka https://your-app.vercel.app di browser
```

### 5.2 Check Logs
1. Buka Vercel dashboard
2. Pilih project
3. Klik **"Functions"** tab
4. Lihat logs untuk debugging

## 🔄 Langkah 6: Setup Auto Deploy

### 6.1 GitHub Integration
- ✅ Auto deploy sudah aktif
- ✅ Setiap push ke branch akan trigger deploy
- ✅ Preview deployments untuk pull requests

### 6.2 Custom Domain (Optional)
1. Di Vercel dashboard, klik **"Domains"**
2. Add custom domain
3. Configure DNS di provider domain

## 📊 Monitoring & Analytics

### 6.1 Vercel Analytics
- Built-in performance monitoring
- Real user metrics
- Core Web Vitals

### 6.2 Function Logs
- Real-time function logs
- Error tracking
- Performance metrics

## 🐛 Troubleshooting

### Common Issues:

1. **Build Failed**
   - Check environment variables
   - Verify build command
   - Check function logs

2. **Database Connection Error**
   - Verify DATABASE_URL
   - Check database permissions
   - Test connection locally

3. **API Not Working**
   - Check function logs
   - Verify routes configuration
   - Test endpoints individually

4. **Frontend Not Loading**
   - Check build output
   - Verify static files
   - Check routing configuration

### Debug Commands:
```bash
# Test build locally
npm run vercel-build

# Test production build
npm run start

# Check environment
vercel env ls
```

## 🎉 Success!

Setelah setup selesai, aplikasi Anda akan:
- ✅ Auto deploy setiap push ke GitHub
- ✅ Tersedia di URL Vercel
- ✅ Database terhubung ke production
- ✅ Monitoring dan analytics aktif

**URL Aplikasi**: `https://your-app.vercel.app`
**GitHub Repository**: `rahmivinnn/Fuel-Friendly-Agent-Mobile`

---

**🚀 Aplikasi FuelFriend siap production dengan auto deploy!**