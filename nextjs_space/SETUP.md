# 📋 Setup Guide

Complete setup instructions for the Multi-Location Shift Scheduler application.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development Setup](#local-development-setup)
3. [Database Configuration](#database-configuration)
4. [AWS S3 Configuration](#aws-s3-configuration)
5. [Environment Variables](#environment-variables)
6. [Running the Application](#running-the-application)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

- **Node.js**: Version 18.x or higher
  ```bash
  node --version  # Should be 18.x or higher
  ```

- **Yarn**: Package manager
  ```bash
  npm install -g yarn
  yarn --version
  ```

- **PostgreSQL**: Version 14 or higher
  ```bash
  psql --version
  ```

- **Git**: For version control
  ```bash
  git --version
  ```

### Required Accounts

- **AWS Account**: For S3 file storage (profile photos)
- **Database**: PostgreSQL instance (local or hosted)

---

## Local Development Setup

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/shift-scheduler.git
cd shift-scheduler/nextjs_space
```

### 2. Install Dependencies

```bash
yarn install
```

This will install all required packages including:
- Next.js 14.2
- Prisma 6.7
- NextAuth 4.24
- Tailwind CSS
- And all other dependencies

---

## Database Configuration

### Option 1: Local PostgreSQL

#### Install PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download from [postgresql.org](https://www.postgresql.org/download/windows/)

#### Create Database

```bash
# Connect to PostgreSQL
psql postgres

# Create database
CREATE DATABASE shift_scheduler;

# Create user (optional)
CREATE USER scheduler_user WITH PASSWORD 'your_password';

# Grant privileges
GRANT ALL PRIVILEGES ON DATABASE shift_scheduler TO scheduler_user;

# Exit
\q
```

#### Connection String

```
DATABASE_URL="postgresql://scheduler_user:your_password@localhost:5432/shift_scheduler?schema=public"
```

### Option 2: Hosted Database

Popular options:
- **Supabase** (free tier available): [supabase.com](https://supabase.com)
- **Railway**: [railway.app](https://railway.app)
- **Neon**: [neon.tech](https://neon.tech)
- **AWS RDS**
- **Heroku Postgres**

Each provider will give you a connection string to use.

---

## AWS S3 Configuration

### 1. Create S3 Bucket

1. Log in to [AWS Console](https://console.aws.amazon.com)
2. Navigate to S3
3. Click "Create bucket"
4. **Bucket name**: `your-shift-scheduler-bucket`
5. **Region**: Choose your preferred region (e.g., `us-east-1`)
6. **Block Public Access**: Keep all boxes checked (recommended)
7. Click "Create bucket"

### 2. Create IAM User

1. Navigate to IAM → Users
2. Click "Add users"
3. **User name**: `shift-scheduler-s3-user`
4. **Access type**: Programmatic access
5. Click "Next: Permissions"
6. Attach policy: `AmazonS3FullAccess` (or create custom policy)
7. Click through to "Create user"
8. **Save credentials**: `Access key ID` and `Secret access key`

### 3. Configure CORS (Optional)

If you need browser uploads:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
    "ExposeHeaders": []
  }
]
```

---

## Environment Variables

### 1. Create .env File

```bash
cp .env.example .env
```

### 2. Configure Variables

Edit `.env` with your values:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/shift_scheduler?schema=public"

# NextAuth
NEXTAUTH_SECRET="your-random-secret-key-min-32-chars"
NEXTAUTH_URL="http://localhost:3000"

# AWS S3
AWS_BUCKET_NAME="your-shift-scheduler-bucket"
AWS_FOLDER_PREFIX="uploads/"
AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-access-key-id"
AWS_SECRET_ACCESS_KEY="your-secret-access-key"
```

### Generate NEXTAUTH_SECRET

```bash
# Using openssl
openssl rand -base64 32

# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## Running the Application

### 1. Generate Prisma Client

```bash
yarn prisma generate
```

### 2. Run Migrations

```bash
yarn prisma migrate deploy
```

Or to create and apply migrations:

```bash
yarn prisma migrate dev
```

### 3. Seed the Database

```bash
yarn prisma db seed
```

This creates:
- 6 locations (Port Saint Lucie, Ocala, etc.)
- Admin account
- 2 Manager accounts
- Sample employee accounts
- Sample positions (Server, Cook, etc.)
- Sample shift templates
- Sample shifts for current week

### 4. Start Development Server

```bash
yarn dev
```

The app will be available at `http://localhost:3000`

### 5. Verify Installation

1. **Navigate to**: `http://localhost:3000`
2. **Login with**:
   - Email: `admin@company.com`
   - Password: `admin123`
3. **Check**:
   - Dashboard loads
   - Locations appear in dropdown
   - Calendar displays
   - No console errors

---

## Database Management

### Prisma Studio (GUI)

```bash
yarn prisma studio
```

Opens at `http://localhost:5555` - browse and edit data visually.

### Reset Database

**⚠️ Warning: This deletes all data!**

```bash
yarn prisma migrate reset
```

This will:
1. Drop the database
2. Create a new database
3. Run all migrations
4. Run seed script

### View Database Schema

```bash
yarn prisma db pull  # Pull from database
yarn prisma db push  # Push to database (without migrations)
```

---

## Build for Production

```bash
# Build the app
yarn build

# Start production server
yarn start
```

---

## Troubleshooting

### Database Connection Issues

**Error**: `Can't reach database server`

**Solutions**:
1. Check PostgreSQL is running: `pg_isready`
2. Verify connection string in `.env`
3. Check firewall/network settings
4. Ensure database exists: `psql -l`

### Prisma Issues

**Error**: `Environment variable not found: DATABASE_URL`

**Solution**: Ensure `.env` file exists and has correct syntax

**Error**: `Migration failed`

**Solution**:
```bash
# Reset and try again
yarn prisma migrate reset
yarn prisma migrate deploy
```

### AWS S3 Issues

**Error**: `Access Denied`

**Solutions**:
1. Verify IAM user has S3 permissions
2. Check bucket name is correct
3. Verify AWS credentials in `.env`
4. Check bucket region matches `AWS_REGION`

### Port Already in Use

**Error**: `Port 3000 is already in use`

**Solution**:
```bash
# Find and kill process
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 yarn dev
```

### Node Modules Issues

```bash
# Clean install
rm -rf node_modules yarn.lock
yarn install
```

### TypeScript Errors

```bash
# Check for errors
yarn tsc --noEmit

# Restart TypeScript server in VSCode
# Cmd+Shift+P → "TypeScript: Restart TS Server"
```

---

## Development Tools

### Recommended VSCode Extensions

- **Prisma**: Syntax highlighting for schema files
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Tailwind CSS IntelliSense**: Tailwind autocomplete
- **TypeScript**: Enhanced TypeScript support

### Useful Commands

```bash
# Lint code
yarn lint

# Type check
yarn tsc --noEmit

# Format code (if prettier configured)
npx prettier --write .

# View all scripts
cat package.json | grep scripts -A 10
```

---

## Next Steps

1. Read [API Documentation](./API.md) for endpoint details
2. Review [Deployment Guide](./DEPLOYMENT.md) for production setup
3. Customize locations in `prisma/seed.ts`
4. Update branding and colors in `app/globals.css`
5. Add your company logo to `public/`

---

## Getting Help

- **GitHub Issues**: [Report bugs or request features](https://github.com/yourusername/shift-scheduler/issues)
- **Documentation**: Check README.md and other docs
- **Prisma Docs**: [prisma.io/docs](https://www.prisma.io/docs)
- **Next.js Docs**: [nextjs.org/docs](https://nextjs.org/docs)

---

**[⬆ Back to README](./README.md)**