# FuelFriend Deployment Guide

## Overview
FuelFriend is a comprehensive enterprise-grade fuel delivery platform with React Native mobile app and Express backend, ready for professional deployment on any cloud platform.

## System Requirements

### Backend Requirements
- **Node.js**: 18+ (recommended: 20+)
- **PostgreSQL**: 14+ (recommended: 15+)
- **Memory**: Minimum 2GB RAM (recommended: 4GB+)
- **Storage**: Minimum 10GB (recommended: 50GB+ for logs and backups)

### Frontend Requirements  
- **React Native**: Expo SDK 51+
- **Mobile Platforms**: iOS 13+, Android 8+ (API level 26+)

## Environment Configuration

### Required Environment Variables
```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@host:port/database
PGHOST=your-postgres-host
PGPORT=5432
PGUSER=your-postgres-user  
PGPASSWORD=your-postgres-password
PGDATABASE=your-database-name

# Application Configuration
NODE_ENV=production
PORT=5000
JWT_SECRET=your-super-secure-jwt-secret-key-here
JWT_EXPIRES_IN=7d

# Security Configuration
BCRYPT_ROUNDS=12
SESSION_SECRET=your-session-secret-key
CORS_ORIGIN=https://your-frontend-domain.com

# Email Service (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-email-password

# External APIs (Optional)
MAPBOX_ACCESS_TOKEN=your-mapbox-token
STRIPE_SECRET_KEY=your-stripe-secret-key
```

### Optional Environment Variables
```bash
# File Upload Configuration
MAX_FILE_SIZE=10485760  # 10MB
ALLOWED_FILE_TYPES=jpg,jpeg,png,pdf,doc,docx

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring & Logging  
LOG_LEVEL=info
ENABLE_REQUEST_LOGGING=true
ENABLE_PERFORMANCE_MONITORING=true
```

## Deployment Platforms

### 1. Railway Deployment

#### Step 1: Prepare Repository
```bash
git clone your-fuelfriend-repo
cd fuelfriend
```

#### Step 2: Railway Setup
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and initialize
railway login
railway init

# Add PostgreSQL database
railway add postgresql
```

#### Step 3: Configure Environment
```bash
# Set environment variables
railway variables set NODE_ENV=production
railway variables set JWT_SECRET=your-jwt-secret
# ... (add all required variables)
```

#### Step 4: Deploy
```bash
railway deploy
```

### 2. Heroku Deployment

#### Step 1: Heroku Setup
```bash
# Install Heroku CLI and login
heroku login

# Create application
heroku create your-fuelfriend-app

# Add PostgreSQL
heroku addons:create heroku-postgresql:mini
```

#### Step 2: Configure Environment
```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-jwt-secret
# ... (add all required variables)
```

#### Step 3: Deploy
```bash
git push heroku main
```

### 3. DigitalOcean App Platform

#### Step 1: App Platform Setup
1. Connect your GitHub repository
2. Configure build and run commands:
   - **Build Command**: `npm ci && npm run build`
   - **Run Command**: `npm start`

#### Step 2: Database Setup
1. Create Managed PostgreSQL database
2. Configure environment variables with database credentials

#### Step 3: Environment Configuration
Add all required environment variables in App Platform dashboard

### 4. AWS EC2 Deployment

#### Step 1: EC2 Instance Setup
```bash
# Launch Ubuntu 22.04 LTS instance
# Configure security groups (ports 22, 80, 443, 5000)

# Connect to instance
ssh -i your-key.pem ubuntu@your-ec2-ip
```

#### Step 2: Install Dependencies
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 for process management
sudo npm install -g pm2

# Install Nginx for reverse proxy
sudo apt install nginx -y

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y
```

#### Step 3: Application Setup
```bash
# Clone repository
git clone your-fuelfriend-repo
cd fuelfriend

# Install dependencies
npm ci --production

# Build application
npm run build

# Configure environment variables
cp .env.example .env
nano .env  # Edit with your values
```

#### Step 4: Database Setup
```bash
# Configure PostgreSQL
sudo -u postgres createuser --superuser fuelfriend
sudo -u postgres createdb fuelfriend
sudo -u postgres psql -c "ALTER USER fuelfriend PASSWORD 'your-password';"

# Run migrations
npm run db:push
```

#### Step 5: Process Management
```bash
# Start application with PM2
pm2 start ecosystem.config.js --env production

# Configure PM2 to start on boot
pm2 startup
pm2 save
```

#### Step 6: Nginx Configuration
```nginx
# /etc/nginx/sites-available/fuelfriend
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site and restart Nginx
sudo ln -s /etc/nginx/sites-available/fuelfriend /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 5. Docker Deployment

#### Dockerfile
```dockerfile
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --production

# Copy application code
COPY . .

# Build application
RUN npm run build

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1

# Start application
CMD ["npm", "start"]
```

#### Docker Compose
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:password@db:5432/fuelfriend
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=fuelfriend
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped

volumes:
  postgres_data:
```

## Mobile App Deployment

### iOS Deployment

#### Step 1: Expo Build
```bash
cd mobile
npx expo install --fix
npx expo build:ios --type archive
```

#### Step 2: App Store Connect
1. Upload archive to App Store Connect
2. Configure app metadata
3. Submit for review

### Android Deployment

#### Step 1: Expo Build
```bash
cd mobile
npx expo build:android --type app-bundle
```

#### Step 2: Google Play Console
1. Upload AAB file to Play Console
2. Configure store listing
3. Release to production

## Post-Deployment Configuration

### 1. SSL Certificate Setup
```bash
# Install Certbot for Let's Encrypt
sudo apt install certbot python3-certbot-nginx

# Generate SSL certificate
sudo certbot --nginx -d your-domain.com
```

### 2. Monitoring Setup
```bash
# Configure PM2 monitoring
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
```

### 3. Backup Configuration
```bash
# Configure automated database backups
crontab -e

# Add backup cron job (daily at 2 AM)
0 2 * * * pg_dump fuelfriend > /backups/fuelfriend-$(date +\%Y\%m\%d).sql
```

### 4. Security Hardening
```bash
# Configure firewall
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw enable

# Disable root SSH
sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl restart ssh
```

## Performance Optimization

### 1. Database Optimization
```sql
-- Create indexes for better performance
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_agents_location ON agents USING GIST(location);
```

### 2. Application Caching
```javascript
// Redis caching configuration
const redis = require('redis');
const client = redis.createClient({
  host: 'your-redis-host',
  port: 6379
});
```

### 3. CDN Configuration
- Configure CloudFlare or AWS CloudFront
- Enable static asset caching
- Enable gzip compression

## Troubleshooting

### Common Issues

#### 1. Database Connection Issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check database connections
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"

# Restart PostgreSQL if needed
sudo systemctl restart postgresql
```

#### 2. Memory Issues
```bash
# Check memory usage
free -h
top -p $(pgrep -d',' node)

# Restart application if needed
pm2 restart all
```

#### 3. SSL Certificate Issues
```bash
# Renew certificates
sudo certbot renew --dry-run

# Check certificate status
sudo certbot certificates
```

### Logging and Monitoring
```bash
# View application logs
pm2 logs

# View system logs
sudo journalctl -u nginx
sudo tail -f /var/log/postgresql/postgresql-*.log
```

## Security Checklist

- [ ] Environment variables configured securely
- [ ] Database credentials are unique and strong
- [ ] JWT secrets are cryptographically secure
- [ ] HTTPS/SSL certificates are installed and valid
- [ ] Firewall is properly configured
- [ ] Database backups are automated and tested
- [ ] Application updates are scheduled
- [ ] Security monitoring is enabled
- [ ] Rate limiting is configured
- [ ] Input validation is comprehensive
- [ ] CORS is properly configured
- [ ] File upload security is implemented

## Maintenance

### Regular Tasks
- **Daily**: Monitor application logs and performance
- **Weekly**: Review security alerts and update dependencies
- **Monthly**: Test backup restoration procedures
- **Quarterly**: Security audit and penetration testing

### Update Procedures
```bash
# Update application
git pull origin main
npm ci
npm run build
pm2 reload all

# Update system packages
sudo apt update && sudo apt upgrade -y
```

---

**FuelFriend is now ready for enterprise deployment with comprehensive monitoring, security, and scalability features.**