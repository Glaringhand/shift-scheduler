# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned
- Mobile app version
- Email notifications for shift changes
- SMS reminders for upcoming shifts
- Shift swap requests between employees
- Advanced analytics and reporting
- Export schedules to PDF/CSV
- Integration with payroll systems
- Dark mode support

---

## [1.0.0] - 2025-11-27

### Added
- **Multi-Location Support**: Full support for 6 locations (Port Saint Lucie, Ocala, Punta Gorda, Riviera Beach, Statesville, Florence)
- **Role-Based Access Control**: Three user roles (Admin, Manager, Employee) with granular permissions
- **Weekly Calendar Interface**: Drag-and-drop scheduling with neumorphic design
- **Shift Management**:
  - Create, edit, delete shifts
  - Shift templates with auto-fill
  - Multi-select and bulk operations
  - Drag-and-drop shift assignment
  - Copy shifts between weeks
- **Employee Management**:
  - Profile management with photo upload (AWS S3)
  - Position assignment
  - Location assignment
  - Password reset functionality
- **Time-Off Request System**:
  - Employee request submission
  - Admin/Manager approval workflow
  - Calendar integration for pending requests
- **Public Schedule Viewer**: Password-free access to published schedules
- **Schedule Publishing**: Publish/unpublish schedules per location and week
- **Authentication**: Secure login with NextAuth and JWT tokens
- **Pay Period Tracking**: 14-day pay periods with visual indicators
- **Location Filtering**: Filter employees and shifts by location
- **Coworker View**: Employees can view team schedules at their location
- **Responsive Design**: Mobile-friendly neumorphic UI
- **API Documentation**: Comprehensive API docs with examples

### Technical Features
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Storage**: AWS S3 for profile photos
- **Authentication**: NextAuth v4 with JWT
- **UI Library**: Tailwind CSS with custom neumorphic components
- **Form Validation**: React Hook Form with Zod
- **State Management**: React hooks and context

### Security
- Role-based route protection
- API authentication and authorization
- Secure password hashing with bcrypt
- Environment variable protection
- CSRF protection
- Input sanitization

### Documentation
- Comprehensive README with setup instructions
- API documentation (API.md + PDF)
- Deployment guide (DEPLOYMENT.md + PDF)
- Setup guide (SETUP.md)
- Contributing guidelines (CONTRIBUTING.md)
- MIT License

---

## Version History

### [0.9.0] - Beta Release
- Initial beta version with core scheduling features
- Single-location support
- Basic admin and employee roles
- Simple calendar interface

### [0.5.0] - Alpha Release
- Proof of concept
- Basic shift creation and viewing
- User authentication

---

## Migration Guides

### Migrating to 1.0.0
No migration needed for new installations. This is the initial stable release.

---

## Breaking Changes

None for version 1.0.0 (initial release).

---

## Contributors

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

---

## Links

- **Live Application**: https://cbishift.abacusai.app
- **Repository**: https://github.com/Glaringhand/shift-scheduler
- **Issues**: https://github.com/Glaringhand/shift-scheduler/issues
- **Discussions**: https://github.com/Glaringhand/shift-scheduler/discussions

---

[Unreleased]: https://github.com/Glaringhand/shift-scheduler/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Glaringhand/shift-scheduler/releases/tag/v1.0.0
