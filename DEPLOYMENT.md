# 🚀 FuelFriend - Deployment Guide

## Vercel Auto Deploy Setup

### 1. Connect GitHub to Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import your GitHub repository: `rahmivinnn/Fuel-Friendly-Agent-Mobile`
4. Select branch: `cursor/buat-aplikasi-fullstack-berfungsi-84cb`

### 2. Configure Environment Variables

Set these environment variables in Vercel dashboard:

#### Required Variables:
```bash
NODE_ENV=production
DATABASE_URL=your_neon_or_planetscale_database_url
JWT_SECRET=your-super-secret-jwt-key-for-production
SESSION_SECRET=your-session-secret-key-for-production
```

#### Optional Variables:
```bash
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
SENDGRID_API_KEY=your_sendgrid_api_key
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
MAPBOX_ACCESS_TOKEN=your_mapbox_access_token
```

### 3. Database Setup

#### Option A: Neon (Recommended)
1. Go to [Neon Console](https://console.neon.tech/)
2. Create new project
3. Copy connection string to `DATABASE_URL`
4. Run migrations:
```bash
npm run db:push
```

#### Option B: PlanetScale
1. Go to [PlanetScale](https://planetscale.com/)
2. Create new database
3. Copy connection string to `DATABASE_URL`

### 4. Build Configuration

Vercel will automatically:
- Build the React frontend
- Build the Node.js server
- Deploy both as serverless functions

### 5. Custom Domain (Optional)

1. In Vercel dashboard, go to your project
2. Click "Domains"
3. Add your custom domain
4. Configure DNS records

## 🎯 Auto Deploy Features

- ✅ **Automatic builds** on every push to main branch
- ✅ **Preview deployments** for pull requests
- ✅ **Environment variables** management
- ✅ **Custom domains** support
- ✅ **Serverless functions** for API
- ✅ **Static hosting** for frontend

## 📱 Application URLs

After deployment, your app will be available at:
- **Production**: `https://your-app.vercel.app`
- **API**: `https://your-app.vercel.app/api`
- **Health Check**: `https://your-app.vercel.app/api/health`

## 🔧 Local Development

```bash
# Install dependencies
npm install

# Setup database
npx tsx server/setup-db.ts

# Start development server
npm run dev
```

## 🐛 Troubleshooting

### Common Issues:

1. **Build Fails**: Check environment variables are set
2. **Database Connection**: Verify `DATABASE_URL` is correct
3. **API Errors**: Check server logs in Vercel dashboard
4. **Frontend Not Loading**: Verify build output in Vercel

### Debug Commands:

```bash
# Check build locally
npm run vercel-build

# Test production build
npm run start

# Check environment variables
vercel env ls
```

## 📊 Monitoring

- **Vercel Analytics**: Built-in performance monitoring
- **Function Logs**: Available in Vercel dashboard
- **Error Tracking**: Automatic error reporting

## 🔄 CI/CD Pipeline

The repository is configured for:
- ✅ Automatic deployment on push to main
- ✅ Preview deployments for feature branches
- ✅ Environment-specific configurations
- ✅ Build optimization and caching

---

**🎉 Your FuelFriend app is now ready for production!**