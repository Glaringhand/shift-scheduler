# 🚀 Deployment Guide

Complete guide for deploying the Multi-Location Shift Scheduler to production.

---

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Database Setup](#database-setup)
4. [AWS S3 Setup](#aws-s3-setup)
5. [Deployment Platforms](#deployment-platforms)
6. [Post-Deployment](#post-deployment)
7. [Monitoring & Maintenance](#monitoring--maintenance)

---

## Pre-Deployment Checklist

### Code Review

- [ ] All features tested locally
- [ ] No console errors in browser
- [ ] TypeScript compilation successful: `yarn tsc --noEmit`
- [ ] Production build successful: `yarn build`
- [ ] All environment variables documented
- [ ] Sensitive data removed from code

### Security

- [ ] Strong `NEXTAUTH_SECRET` generated
- [ ] AWS credentials secured (not in code)
- [ ] Database credentials secured
- [ ] CORS configured properly
- [ ] API routes have authentication checks
- [ ] SQL injection prevention (Prisma handles this)
- [ ] XSS prevention in place

### Performance

- [ ] Images optimized
- [ ] Unnecessary console.log() removed
- [ ] Database indexes added (if needed)
- [ ] Caching strategy considered

---

## Environment Configuration

### Production Environment Variables

Create `.env.production` file:

```env
# Database (Production)
DATABASE_URL="postgresql://user:password@host:5432/database?schema=public&sslmode=require"

# NextAuth
NEXTAUTH_SECRET="your-production-secret-min-32-chars-CHANGE-THIS"
NEXTAUTH_URL="https://yourdomain.com"

# AWS S3 (Production)
AWS_BUCKET_NAME="your-production-bucket"
AWS_FOLDER_PREFIX="prod-uploads/"
AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-production-access-key"
AWS_SECRET_ACCESS_KEY="your-production-secret-key"

# Optional: Node Environment
NODE_ENV="production"
```

### Generate Secure Secrets

```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Or using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## Database Setup

### Recommended Providers

1. **Supabase** (Recommended for beginners)
   - Free tier available
   - Built-in connection pooling
   - Automatic backups
   - [supabase.com](https://supabase.com)

2. **Neon**
   - Serverless PostgreSQL
   - Pay-as-you-go pricing
   - [neon.tech](https://neon.tech)

3. **Railway**
   - Simple deployment
   - Free tier
   - [railway.app](https://railway.app)

4. **AWS RDS**
   - Enterprise solution
   - Full control
   - Higher cost

### Migration Steps

#### 1. Create Production Database

```bash
# Using Supabase example
# 1. Create project at supabase.com
# 2. Copy connection string
# 3. Update .env.production
```

#### 2. Run Migrations

```bash
# Set production database URL
export DATABASE_URL="your-production-database-url"

# Generate Prisma client
yarn prisma generate

# Deploy migrations
yarn prisma migrate deploy

# Seed production data (optional)
yarn prisma db seed
```

#### 3. Verify Connection

```bash
# Test connection
yarn prisma db pull

# View data (optional)
yarn prisma studio
```

### Database Best Practices

1. **Enable SSL**: Always use SSL in production
   ```
   DATABASE_URL="postgresql://...?sslmode=require"
   ```

2. **Connection Pooling**: Use PgBouncer or Supabase pooler
   ```
   DATABASE_URL="postgresql://...?pgbouncer=true&connection_limit=10"
   ```

3. **Backups**: Enable automatic backups
   - Supabase: Automatic daily backups
   - AWS RDS: Configure automated backups
   - Manual: `pg_dump` regular exports

4. **Monitoring**: Set up alerts for:
   - Connection limits
   - Query performance
   - Disk space

---

## AWS S3 Setup

### Production Bucket

#### 1. Create Bucket

```bash
# Using AWS CLI
aws s3 mb s3://your-production-bucket --region us-east-1
```

Or via AWS Console:
1. Navigate to S3
2. Create bucket
3. Name: `your-production-bucket`
4. Region: `us-east-1` (or preferred)
5. Block all public access: **Enabled**

#### 2. Configure Bucket Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowAppAccess",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::YOUR-ACCOUNT-ID:user/shift-scheduler-prod"
      },
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::your-production-bucket/*"
    }
  ]
}
```

#### 3. Create IAM User

```bash
# Create user
aws iam create-user --user-name shift-scheduler-prod

# Attach policy
aws iam put-user-policy --user-name shift-scheduler-prod \
  --policy-name S3Access \
  --policy-document file://s3-policy.json

# Create access keys
aws iam create-access-key --user-name shift-scheduler-prod
```

#### 4. Set Lifecycle Rules (Optional)

```json
{
  "Rules": [
    {
      "Id": "DeleteOldProfilePhotos",
      "Filter": {
        "Prefix": "prod-uploads/old/"
      },
      "Status": "Enabled",
      "Expiration": {
        "Days": 90
      }
    }
  ]
}
```

### S3 Best Practices

1. **Separate Buckets**: Use different buckets for dev/staging/prod
2. **Versioning**: Enable for important files
3. **Encryption**: Enable default encryption (AES-256)
4. **Access Logs**: Enable S3 access logging
5. **CloudFront**: Consider CDN for faster delivery

---

## Deployment Platforms

### Option 1: Vercel (Recommended)

#### Advantages
- Zero-config deployment
- Automatic HTTPS
- CDN included
- Free tier available
- Built for Next.js

#### Steps

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Login**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   cd nextjs_space
   vercel --prod
   ```

4. **Configure Environment Variables**
   - Go to Vercel Dashboard
   - Select project → Settings → Environment Variables
   - Add all production variables from `.env.production`

5. **Custom Domain** (Optional)
   - Domains tab → Add domain
   - Configure DNS records

#### Vercel Configuration

Create `vercel.json`:

```json
{
  "framework": "nextjs",
  "buildCommand": "yarn build",
  "devCommand": "yarn dev",
  "installCommand": "yarn install",
  "regions": ["iad1"],
  "env": {
    "DATABASE_URL": "@database-url",
    "NEXTAUTH_SECRET": "@nextauth-secret"
  }
}
```

### Option 2: Railway

#### Advantages
- Simple setup
- Database included
- Free tier
- One-click deploy

#### Steps

1. **Connect GitHub**
   - Go to [railway.app](https://railway.app)
   - Sign in with GitHub
   - Connect repository

2. **Configure Service**
   ```
   Build Command: yarn build
   Start Command: yarn start
   ```

3. **Add Environment Variables**
   - In Railway dashboard
   - Add all production variables

4. **Add PostgreSQL**
   - New → Database → PostgreSQL
   - Copy connection string to `DATABASE_URL`

### Option 3: Custom VPS (Advanced)

#### Requirements
- Ubuntu 22.04 LTS
- 2GB RAM minimum
- Node.js 18+
- Nginx
- PM2 or systemd

#### Steps

1. **Setup Server**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt install -y nodejs
   
   # Install Yarn
   npm install -g yarn
   
   # Install PM2
   npm install -g pm2
   ```

2. **Clone and Build**
   ```bash
   git clone https://github.com/yourusername/shift-scheduler.git
   cd shift-scheduler/nextjs_space
   yarn install
   yarn build
   ```

3. **Configure PM2**
   
   Create `ecosystem.config.js`:
   ```javascript
   module.exports = {
     apps: [{
       name: 'shift-scheduler',
       script: 'yarn',
       args: 'start',
       env: {
         NODE_ENV: 'production',
         PORT: 3000
       }
     }]
   };
   ```
   
   Start app:
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

4. **Configure Nginx**
   
   Create `/etc/nginx/sites-available/shift-scheduler`:
   ```nginx
   server {
     listen 80;
     server_name yourdomain.com;
     
     location / {
       proxy_pass http://localhost:3000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
       proxy_cache_bypass $http_upgrade;
     }
   }
   ```
   
   Enable site:
   ```bash
   sudo ln -s /etc/nginx/sites-available/shift-scheduler /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

5. **SSL with Let's Encrypt**
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.com
   ```

---

## Post-Deployment

### Verification Checklist

- [ ] App loads at production URL
- [ ] Login works with test accounts
- [ ] Database connections working
- [ ] File uploads to S3 working
- [ ] All pages accessible
- [ ] No console errors
- [ ] Mobile responsive
- [ ] Public schedule page accessible

### Test Accounts

1. **Admin Login**
   - Email: `admin@company.com`
   - Password: Change in production!

2. **Manager Login**
   - Test location-specific access

3. **Employee Login**
   - Test personal dashboard
   - Test time-off requests

### Performance Testing

```bash
# Load testing with Apache Bench
ab -n 1000 -c 10 https://yourdomain.com/

# Or use Lighthouse
npx lighthouse https://yourdomain.com/ --view
```

### Security Hardening

1. **Change Default Passwords**
   ```sql
   UPDATE "User" SET password = 'new-hashed-password' WHERE email = 'admin@company.com';
   ```

2. **Review User Accounts**
   - Remove test accounts
   - Verify roles are correct

3. **Configure Security Headers**
   
   Add to `next.config.js`:
   ```javascript
   module.exports = {
     async headers() {
       return [
         {
           source: '/:path*',
           headers: [
             { key: 'X-Frame-Options', value: 'DENY' },
             { key: 'X-Content-Type-Options', value: 'nosniff' },
             { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
           ],
         },
       ];
     },
   };
   ```

---

## Monitoring & Maintenance

### Application Monitoring

#### Recommended Services

1. **Vercel Analytics** (if using Vercel)
   - Built-in performance monitoring
   - Free with Vercel deployment

2. **Sentry**
   - Error tracking
   - Free tier available
   - [sentry.io](https://sentry.io)

3. **LogRocket**
   - Session replay
   - Error tracking
   - [logrocket.com](https://logrocket.com)

#### Setup Sentry

```bash
yarn add @sentry/nextjs
```

Create `sentry.client.config.js`:
```javascript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

### Database Monitoring

- **Query Performance**: Monitor slow queries
- **Connection Pool**: Watch for connection exhaustion
- **Disk Space**: Set alerts for 80% usage
- **Backup Status**: Verify daily backups

### Uptime Monitoring

#### Free Services

1. **UptimeRobot**
   - 5-minute checks
   - Email/SMS alerts
   - [uptimerobot.com](https://uptimerobot.com)

2. **Pingdom**
   - Free tier available
   - [pingdom.com](https://www.pingdom.com)

3. **Better Uptime**
   - Modern interface
   - [betteruptime.com](https://betteruptime.com)

### Regular Maintenance

#### Weekly
- [ ] Check error logs
- [ ] Review uptime reports
- [ ] Check disk space

#### Monthly
- [ ] Update dependencies: `yarn upgrade-interactive`
- [ ] Review security advisories: `yarn audit`
- [ ] Database backup verification
- [ ] Performance review

#### Quarterly
- [ ] Security audit
- [ ] User feedback review
- [ ] Feature usage analysis
- [ ] Capacity planning

### Backup Strategy

#### Database Backups

```bash
# Daily backup script
#!/bin/bash
DATE=$(date +"%Y%m%d")
pg_dump $DATABASE_URL > backup-$DATE.sql

# Upload to S3
aws s3 cp backup-$DATE.sql s3://your-backup-bucket/database/

# Keep only last 30 days
find . -name "backup-*.sql" -mtime +30 -delete
```

Schedule with cron:
```cron
0 2 * * * /path/to/backup-script.sh
```

#### File Backups

- S3 versioning enabled
- Cross-region replication (optional)
- Lifecycle policies for old files

---

## Rollback Procedures

### Quick Rollback (Vercel)

```bash
# List deployments
vercel ls

# Rollback to specific deployment
vercel rollback [deployment-url]
```

### Database Rollback

```bash
# Restore from backup
psql $DATABASE_URL < backup-20251120.sql

# Or revert migration
yarn prisma migrate resolve --rolled-back "migration_name"
```

---

## Troubleshooting Production

### App Won't Start

1. Check environment variables
2. Verify database connection
3. Check build logs
4. Ensure dependencies installed

### Database Connection Issues

1. Verify `DATABASE_URL` format
2. Check connection limits
3. Test from local machine:
   ```bash
   psql $DATABASE_URL
   ```

### S3 Upload Failures

1. Verify AWS credentials
2. Check bucket permissions
3. Verify bucket exists
4. Check region configuration

### Performance Issues

1. Enable caching
2. Add database indexes
3. Optimize images
4. Use CDN for static assets

---

## Scaling Considerations

### Horizontal Scaling

- **Vercel**: Automatic scaling
- **VPS**: Add load balancer + multiple instances
- **Database**: Use read replicas

### Caching Strategy

```javascript
// Next.js revalidation
export const revalidate = 60; // seconds

// Or manual caching
import { cache } from 'react';
```

### CDN Configuration

- Use Vercel Edge Network (automatic)
- Or CloudFront for S3 files
- Cache static assets aggressively

---

## Cost Optimization

### Free Tier Limits

- **Vercel**: 100GB bandwidth/month
- **Supabase**: 500MB database, 1GB file storage
- **AWS S3**: 5GB storage, 20k GET requests

### Cost Monitoring

- Set up AWS budgets
- Monitor Vercel usage dashboard
- Review database size monthly

---

**[⬆ Back to README](./README.md)**