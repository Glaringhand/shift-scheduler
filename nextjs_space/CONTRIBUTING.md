# Contributing to Shift Scheduler

Thank you for your interest in contributing to the Multi-Location Shift Scheduler! This document provides guidelines for contributing to the project.

---

## 📋 Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [How to Contribute](#how-to-contribute)
3. [Development Setup](#development-setup)
4. [Coding Standards](#coding-standards)
5. [Commit Messages](#commit-messages)
6. [Pull Request Process](#pull-request-process)

---

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inclusive environment for all contributors.

### Our Standards

**Positive behaviors include:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community

**Unacceptable behaviors include:**
- Harassment, trolling, or insulting comments
- Personal or political attacks
- Publishing others' private information
- Any conduct that could be considered inappropriate in a professional setting

---

## How to Contribute

### Reporting Bugs

Before creating bug reports, please check existing issues to avoid duplicates.

**When filing a bug report, include:**
- Clear, descriptive title
- Steps to reproduce the behavior
- Expected vs. actual behavior
- Screenshots (if applicable)
- Environment details (OS, browser, Node version)

**Example:**
```markdown
**Bug**: Schedule not displaying for employees

**Steps to reproduce:**
1. Log in as employee (employee1@company.com)
2. Navigate to dashboard
3. Calendar shows no shifts

**Expected:** Calendar shows assigned shifts for the week
**Actual:** Empty calendar displayed

**Environment:**
- OS: macOS 14.0
- Browser: Chrome 120
- Node: 18.17.0
```

### Suggesting Features

**Feature requests should include:**
- Clear problem statement
- Proposed solution
- Alternative solutions considered
- Additional context or mockups

### Code Contributions

1. **Fork the repository**
2. **Create a feature branch** from `develop` (or `main` if no develop branch)
3. **Make your changes** with clear, concise commits
4. **Test thoroughly** - ensure all tests pass
5. **Submit a pull request**

---

## Development Setup

### Prerequisites

- Node.js 18.x or higher
- Yarn package manager
- PostgreSQL database
- AWS S3 account (for testing file uploads)

### Setup Steps

1. **Fork and clone**
   ```bash
   git clone https://github.com/YOUR-USERNAME/shift-scheduler.git
   cd shift-scheduler/nextjs_space
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env
   # Edit .env with your local credentials
   ```

4. **Initialize database**
   ```bash
   yarn prisma generate
   yarn prisma migrate dev
   yarn prisma db seed
   ```

5. **Run development server**
   ```bash
   yarn dev
   ```

---

## Coding Standards

### TypeScript

- **Enable strict mode** - no `any` types unless absolutely necessary
- **Use interfaces** for object shapes
- **Type all function parameters and returns**

**Good:**
```typescript
interface Shift {
  id: string;
  employeeId: string;
  date: Date;
}

function createShift(data: Partial<Shift>): Promise<Shift> {
  // Implementation
}
```

**Avoid:**
```typescript
function createShift(data: any): any {
  // Implementation
}
```

### React Components

- **Functional components** with hooks (no class components)
- **Named exports** for components
- **Props interface** for all components

**Example:**
```typescript
interface ShiftCardProps {
  shift: Shift;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ShiftCard({ shift, onEdit, onDelete }: ShiftCardProps) {
  // Component logic
}
```

### File Organization

```
components/
├── admin/           # Admin-only components
├── employee/        # Employee-only components
├── calendar/        # Shared calendar components
└── ui/              # Reusable UI primitives
```

### Naming Conventions

- **Components**: PascalCase (e.g., `ShiftModal.tsx`)
- **Utilities**: camelCase (e.g., `formatDate.ts`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_SHIFTS`)
- **Files**: kebab-case or PascalCase based on content

### Code Style

- **Formatting**: Use Prettier (configured in project)
- **Linting**: Follow ESLint rules
- **Line length**: Maximum 100 characters
- **Indentation**: 2 spaces

**Run before committing:**
```bash
yarn lint
yarn tsc --noEmit  # Type check
```

---

## Commit Messages

### Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, no logic change)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Test additions or corrections
- `chore`: Build process or tool changes

### Examples

**Feature:**
```
feat(shifts): add bulk copy functionality

- Allow copying multiple shifts at once
- Preserve shift properties (time, employee, location)
- Add UI for selecting target week

Closes #42
```

**Bug fix:**
```
fix(calendar): correct day-of-week alignment in copy

When copying shifts to a new week, shifts now maintain their
day-of-week rather than using date offset.

Fixes #57
```

**Documentation:**
```
docs(readme): add setup instructions for AWS S3

Include step-by-step guide for:
- Creating S3 bucket
- Configuring IAM user
- Setting environment variables
```

---

## Pull Request Process

### Before Submitting

1. **Update documentation** if needed
2. **Add tests** for new features
3. **Ensure all tests pass**
   ```bash
   yarn test        # If tests exist
   yarn build       # Must succeed
   yarn tsc --noEmit
   ```
4. **Update CHANGELOG.md** (if exists)
5. **Rebase on latest main/develop**

### PR Description Template

```markdown
## Description
Brief summary of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Tested locally
- [ ] Added/updated tests
- [ ] All tests pass

## Screenshots (if applicable)
[Add screenshots here]

## Related Issues
Closes #XX
Related to #YY

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-reviewed code
- [ ] Commented complex code sections
- [ ] Updated documentation
- [ ] No new warnings generated
- [ ] Added tests that prove fix/feature works
```

### Review Process

1. **Automated checks** must pass (CI/CD if configured)
2. **At least one approval** from maintainer required
3. **Address review comments** or explain disagreements
4. **Squash commits** if multiple small commits for one feature
5. **Maintainers will merge** approved PRs

---

## Development Workflow

### Branch Strategy

```
main/master (production-ready)
  ↑
develop (integration branch)
  ↑
feature/[feature-name]
fix/[bug-name]
```

### Creating a Feature Branch

```bash
# From develop branch
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/add-bulk-delete

# Make changes and commit
git add .
git commit -m "feat(shifts): add bulk delete functionality"

# Push to your fork
git push origin feature/add-bulk-delete
```

### Keeping Your Fork Updated

```bash
# Add upstream remote (one-time)
git remote add upstream https://github.com/ORIGINAL-OWNER/shift-scheduler.git

# Fetch and merge updates
git checkout develop
git fetch upstream
git merge upstream/develop
git push origin develop
```

---

## Testing Guidelines

### Manual Testing Checklist

**For shift-related changes:**
- [ ] Create shift
- [ ] Edit shift
- [ ] Delete shift
- [ ] Copy shift(s)
- [ ] Drag and drop
- [ ] Publish schedule

**For employee-related changes:**
- [ ] Create employee
- [ ] Edit employee profile
- [ ] Upload profile photo
- [ ] Assign location
- [ ] Time-off request flow

**For all changes:**
- [ ] Test as Admin
- [ ] Test as Manager
- [ ] Test as Employee
- [ ] Test on mobile view
- [ ] Check console for errors

### Automated Tests (if added)

```bash
yarn test
yarn test:watch   # Watch mode
yarn test:coverage  # Coverage report
```

---

## Getting Help

- **Documentation**: Check [README.md](./README.md), [SETUP.md](./SETUP.md)
- **Issues**: Search existing issues or create new one
- **Discussions**: Use GitHub Discussions for questions
- **Discord/Slack**: [Add community links if available]

---

## Recognition

Contributors will be recognized in:
- `CONTRIBUTORS.md` file
- Release notes for significant contributions
- Project README (for major features)

---

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to make shift scheduling better for everyone! 🎉
