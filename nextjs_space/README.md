# 🕒 Multi-Location Shift Scheduler

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue?style=for-the-badge&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-6.7-2D3748?style=for-the-badge&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-316192?style=for-the-badge&logo=postgresql)

A modern, full-featured employee shift scheduling system with multi-location support, role-based access control, and a beautiful neumorphic design.

[Demo](https://cbishift.abacusai.app) · [Report Bug](https://github.com/yourusername/shift-scheduler/issues) · [Request Feature](https://github.com/yourusername/shift-scheduler/issues)

</div>

---

## ✨ Features

### 🏢 Multi-Location Management
- **6 Pre-configured Locations**:
  - Port Saint Lucie
  - Ocala
  - Punta Gorda
  - Riviera Beach
  - Statesville
  - Florence
- Location-specific scheduling and employee management
- Cross-location access control for administrators

### 👥 Role-Based Access Control
- **Administrator**: Full system access across all locations
- **Manager**: Location-specific management capabilities
- **Employee**: Personal schedule viewing and time-off requests

### 📅 Advanced Scheduling
- **Weekly Calendar View**: Intuitive drag-and-drop interface
- **Pay Period Management**: Bi-weekly pay period tracking
- **Multiple View Modes**: Week, Pay Period (2 weeks), or Month view
- **Shift Templates**: Pre-defined shift configurations for quick scheduling
- **Bulk Operations**: Copy, move, and delete multiple shifts at once
- **Unassigned Shift Bank**: Store shifts for future assignment

### 🎨 Modern UI/UX
- **Neumorphic Design**: Soft, tactile interface with depth and shadows
- **Responsive Layout**: Mobile-friendly design
- **Real-time Updates**: Live calendar updates
- **Current Day Highlighting**: Visual indicators for today and current week

### 📱 Employee Features
- **Personal Dashboard**: View assigned shifts and hours
- **Coworker Visibility**: Optional team schedule viewing
- **Time-Off Requests**: Submit vacation and time-off requests
- **Floating Action Button**: Quick access to request forms

### 📊 Management Tools
- **Quick Stats Dashboard**: Employee count, shift totals, pending requests
- **Time-Off Management**: Approve/deny employee requests
- **Schedule Publishing**: Publish schedules for employee visibility
- **Employee Management**: Add, edit, and manage employee profiles
- **Profile Photos**: AWS S3 integration for employee photos

### 🌐 Public Schedule
- **Password-Free Access**: Public viewing page at `/public-schedule`
- **Location Selector**: View schedules for any location
- **Published Schedules Only**: Shows only approved schedules

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18.x or higher
- Yarn package manager
- PostgreSQL database
- AWS S3 account (for profile photos)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/shift-scheduler.git
   cd shift-scheduler/nextjs_space
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and configure:
   - `DATABASE_URL`: PostgreSQL connection string
   - `NEXTAUTH_SECRET`: Random secret for NextAuth
   - `NEXTAUTH_URL`: Your app URL
   - `AWS_BUCKET_NAME`: S3 bucket name
   - `AWS_FOLDER_PREFIX`: S3 folder prefix
   - AWS credentials (region, access keys)

4. **Set up the database**
   ```bash
   # Generate Prisma Client
   yarn prisma generate
   
   # Run migrations
   yarn prisma migrate deploy
   
   # Seed initial data
   yarn prisma db seed
   ```

5. **Start the development server**
   ```bash
   yarn dev
   ```

6. **Open your browser**
   Navigate to `http://localhost:3000`

---

## 🔑 Default Accounts

### Administrator
- **Email**: `admin@company.com`
- **Password**: `admin123`
- **Access**: All locations, full permissions

### Managers
| Location | Email | Password |
|----------|-------|----------|
| Port Saint Lucie | `manager.psl@company.com` | `manager123` |
| Ocala | `manager.ocala@company.com` | `manager123` |

### Employee
- **Email**: `employee1@company.com`
- **Password**: `password123`
- **Location**: Port Saint Lucie

---

## 📁 Project Structure

```
nextjs_space/
├── app/
│   ├── admin/
│   │   └── dashboard/          # Admin dashboard page
│   ├── api/
│   │   ├── auth/               # Authentication endpoints
│   │   ├── employees/          # Employee management API
│   │   ├── locations/          # Location management API
│   │   ├── positions/          # Position management API
│   │   ├── schedules/          # Schedule publishing API
│   │   ├── shifts/             # Shift management API
│   │   ├── shift-templates/    # Template management API
│   │   └── time-off/           # Time-off request API
│   ├── employee/
│   │   └── dashboard/          # Employee dashboard page
│   ├── login/                  # Login page
│   ├── public-schedule/        # Public schedule viewer
│   ├── globals.css             # Global styles + neumorphic classes
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # Landing page
├── components/
│   ├── admin/                  # Admin-specific components
│   ├── auth/                   # Authentication components
│   ├── calendar/               # Weekly calendar component
│   ├── employee/               # Employee-specific components
│   └── ui/                     # Reusable UI components
├── lib/
│   ├── auth.ts                 # NextAuth configuration
│   ├── aws-config.ts           # AWS S3 configuration
│   ├── db.ts                   # Prisma client
│   ├── s3.ts                   # S3 utility functions
│   ├── types.ts                # TypeScript types
│   └── utils.ts                # Utility functions
├── prisma/
│   └── schema.prisma           # Database schema
├── public/                     # Static assets
├── scripts/
│   └── seed.ts                 # Database seeding script
└── types/
    └── next-auth.d.ts          # NextAuth type extensions
```

---

## 🛠️ Technology Stack

### Frontend
- **Next.js 14.2**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Radix UI**: Accessible component primitives
- **React Hook Form**: Form management
- **Zod**: Schema validation
- **React Hot Toast**: Notification system

### Backend
- **Next.js API Routes**: Serverless API endpoints
- **Prisma 6.7**: Modern ORM
- **PostgreSQL**: Relational database
- **NextAuth 4.24**: Authentication solution
- **bcryptjs**: Password hashing

### Infrastructure
- **AWS S3**: File storage for profile photos
- **Vercel/Custom**: Deployment platform

---

## 📖 Documentation

- [Setup Guide](./SETUP.md) - Detailed installation and configuration
- [API Documentation](./API.md) - Complete API reference
- [Deployment Guide](./DEPLOYMENT.md) - Production deployment instructions

---

## 🎨 Design System

### Neumorphic UI
The app features a custom neumorphic design system with:
- **Soft shadows**: `neu-raised`, `neu-pressed`, `neu-flat`
- **Interactive elements**: `neu-button`, `neu-input`, `neu-toggle`
- **Containers**: `neu-card`, `neu-modal`
- **Scrollbars**: Custom styled with `neu-scrollbar`

### Color Palette
- **Primary**: Blue gradient
- **Background**: Soft gray (#f0f0f3)
- **Text**: Dark gray (#1f2937)
- **Accents**: Green (published), Yellow (draft), Orange (pending)

---

## 🔐 Security Features

- **Role-based access control**: Granular permissions by user role
- **Session management**: Secure JWT-based sessions
- **Password hashing**: bcrypt with salt rounds
- **CSRF protection**: Built-in NextAuth protection
- **Location isolation**: Managers restricted to assigned locations
- **API route protection**: Server-side authentication checks

---

## 📊 Database Schema

### Core Models
- **User**: Employee/manager/admin accounts with location assignment
- **Location**: Physical locations (6 facilities)
- **Position**: Job roles (Server, Cook, Bartender, etc.)
- **Shift**: Individual work shifts with employee, location, and time
- **ShiftTemplate**: Reusable shift configurations
- **Schedule**: Weekly schedule publication records
- **TimeOffRequest**: Employee time-off requests
- **UserLocationAccess**: Multi-location access for cross-location users

---

## 🚢 Deployment

### Environment Variables
Required for production:
```env
DATABASE_URL="postgresql://..."
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="https://yourdomain.com"
AWS_BUCKET_NAME="your-bucket"
AWS_REGION="us-east-1"
```

### Build Commands
```bash
# Build for production
yarn build

# Start production server
yarn start
```

### Current Deployment
- **Live URL**: https://cbishift.abacusai.app
- **Public Schedule**: https://cbishift.abacusai.app/public-schedule

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Next.js Team**: For the amazing framework
- **Vercel**: For deployment platform
- **Radix UI**: For accessible components
- **Prisma**: For the excellent ORM

---

## 📞 Support

For support, email support@yourcompany.com or open an issue on GitHub.

---

<div align="center">

**[⬆ Back to Top](#-multi-location-shift-scheduler)**

Made with ❤️ by Your Team

</div>