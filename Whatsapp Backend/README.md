# Donation System App - Backend

A comprehensive backend system for a donation platform that connects donors with NGOs (Non-Governmental Organizations). Built with Express.js, TypeScript, and PostgreSQL, this system facilitates monetary donations, item donations, and real-time communication between donors and NGOs.

## 📋 Project Overview

The Donation System Backend is a full-featured REST API that enables:
- **User Management**: Donors and NGOs with role-based access control
- **Donation Management**: Monetary and item-based donations with campaign support
- **Real-time Messaging**: Socket.io-based messaging between donors and NGOs
- **Payment Processing**: Stripe integration for secure payment handling
- **Push Notifications**: Firebase Cloud Messaging (FCM) for mobile and web notifications
- **Leaderboard System**: Track and reward top donors
- **Complaint Management**: Handle user complaints and feedback
- **File Management**: Cloudinary integration for document/image uploads
- **Email Notifications**: SMTP-based email delivery

## 🚀 Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript
- **Framework**: Express.js 5.x
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: Socket.io 4.x
- **Authentication**: JWT (JSON Web Tokens)
- **Password Security**: Bcrypt
- **Payment**: Stripe
- **Cloud Storage**: Cloudinary
- **Push Notifications**: Firebase Admin SDK
- **Email**: Nodemailer with SMTP
- **API Documentation**: Swagger/OpenAPI
- **Deployment**: Render.com

## 📁 Project Structure

```
.
├── src/
│   ├── api/
│   │   ├── controllers/        # Request handlers
│   │   ├── routes/             # API endpoint definitions
│   │   ├── services/           # Business logic
│   │   ├── middleware/         # Authentication, validation
│   │   ├── handlers/           # Special handlers (webhooks, etc.)
│   │   ├── docs/               # OpenAPI/Swagger documentation
│   │   ├── interfaces/         # TypeScript interfaces
│   │   ├── types/              # Type definitions
│   │   └── utils/              # Utility functions
│   ├── prisma/
│   │   └── prisma.client.ts    # Prisma client instance
│   ├── scripts/
│   │   └── clearReactions.ts   # Database cleanup scripts
│   ├── index.ts                # Application entry point
│   └── socket.ts               # Socket.io configuration
├── prisma/
│   ├── schema.prisma           # Database schema
│   ├── migrations/             # Database migrations
│   ├── seed.ts                 # Seeding script
│   └── erd/                    # Entity relationship diagrams
├── package.json
├── tsconfig.json
├── nodemon.json
└── vercel.json
```

## 🗄️ Database Models

### Core Models

- **User**: Base user account with role (Donor, NGO, Admin)
- **Donor**: Profile information for donors
- **NGO**: Profile and compliance information for organizations
- **Address**: Donor addresses for deliveries
- **DevicePushToken**: Push notification tokens for mobile apps

### Donation Models

- **Donation**: Individual monetary/item donations
- **OngoingDonation**: Long-term donation transactions
- **NGODonationAd**: Campaign/fundraising ads from NGOs
- **DonorAd**: Items donors want to donate
- **Subscription**: Recurring donation subscriptions
- **Payment**: Payment records (Stripe, Easypaisa, JazzCash)

### Communication Models

- **Messages**: Direct messages between donors and NGOs
- **MessageReply**: Nested replies to messages
- **MessageReaction**: Emoji reactions to messages
- **Notifications**: User notifications
- **Complaint**: User complaints and feedback

### Supporting Models

- **Favorites**: Donor's favorite NGOs
- **Leaderboard**: Top donor rankings
- **NGODocuments**: Compliance documents (registration, CNIC, etc.)
- **OTP**: Email verification codes
- **ResetOTP**: Password reset tokens
- **TempUser**: Temporary user accounts during registration

## 🔧 Installation & Setup

### Prerequisites

- Node.js 18+
- PostgreSQL database
- npm or yarn package manager
- Environment variables configured (see `.env.example`)

### Installation Steps

```bash
# Clone the repository
git clone <repository-url>
cd Donation-System-App-Backend

# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Set up environment variables
# Create a .env file in the root directory with required variables:
# DATABASE_URL=postgresql://user:password@localhost:5432/donation_system
# JWT_SECRET=your_jwt_secret_key
# STRIPE_SECRET_KEY=your_stripe_secret
# CLOUDINARY_API_KEY=your_cloudinary_key
# FIREBASE_PROJECT_ID=your_firebase_project
# And other environment variables...

# Run migrations
npm run prisma:migrate

# Seed the database (optional)
npm run prisma:seed
```

## 🚀 Running the Application

### Development

```bash
npm run dev
```

Starts the server in development mode with hot reloading via ts-node-dev. Server runs on `http://localhost:3000` by default.

### Production

```bash
# Build TypeScript
npm run build

# Start the application
npm start
```

### Other Commands

```bash
# Generate Prisma Client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Deploy migrations to production
npm run prisma:deploy

# Open Prisma Studio (database GUI)
npm run prisma:studio

# Seed database with initial data
npm run prisma:seed

# Clear all message reactions from database
npm clear:reactions

# Vercel build
npm run vercel-build
```

## 📚 API Documentation

API documentation is available via Swagger/OpenAPI at `/api-docs` when the server is running.

### Main API Routes

- **`/auth`** - Authentication (register, login, logout)
- **`/user`** - User profile management
- **`/donor`** - Donor-specific endpoints
- **`/ngo`** - NGO profile and management
- **`/donation`** - Donation transactions
- **`/donationCaseDocument`** - Campaign documents
- **`/donorAd`** - Item donation ads
- **`/ngoDonationAd`** - NGO campaigns
- **`/payment`** - Payment processing & webhooks
- **`/subscription`** - Recurring donations
- **`/message`** - Messaging endpoints
- **`/notification`** - Notifications
- **`/address`** - Donor addresses
- **`/favourites`** - Favorite NGOs
- **`/complaints`** - Complaint management
- **`/leaderboard`** - Donor rankings
- **`/ongoing-donation`** - Active donation tracking
- **`/device-tokens`** - Push notification tokens

## 🔐 Authentication & Authorization

- **JWT-based Authentication**: Uses JSON Web Tokens for stateless authentication
- **Role-Based Access Control**: Three roles - Donor, NGO, and Admin
- **Password Security**: Bcrypt hashing with salt
- **OTP Verification**: Email-based OTP for account verification and password reset
- **Token Refresh**: Support for token refresh mechanisms

## 💳 Payment Integration

- **Stripe**: Primary payment gateway for credit/debit cards
- **Webhook Handling**: Secure Stripe webhook processing for payment events

## 📱 Real-time Features

- **Socket.io**: Real-time messaging and notifications
- **Firebase Cloud Messaging (FCM)**: Push notifications to mobile devices
- **Presence Tracking**: Online status for users
- **Message Status**: Sent, Delivered, Read status tracking

## 📧 Email & Notifications

- **Nodemailer**: SMTP-based email delivery (Gmail)
- **Firebase Admin SDK**: Push notifications to mobile and web devices
- **Notification Types**:
  - Donation received
  - New campaigns
  - Campaign updates
  - Message notifications
  - Complaint status updates
  - Ad responses

## 📤 File Upload & Storage

- **Cloudinary**: Cloud storage for images and documents
- **Multer**: File upload middleware
- Supported document types: Registration certificates, CNIC, bank statements, utility bills, tax exemption certificates, bank proof documents, etc.
- Supported donation items: Food, Medicine, Clothes, Books, Money

## 📊 Database Migrations

The project uses Prisma Migrate for database version control. Migration files are stored in `prisma/migrations/`.

**Key migration features**:
- User fields expansion (donor/NGO specific)
- Cascade delete relationships
- NGO document handling
- Message system with replies and reactions
- Complaint management
- Push notification device tokens
- OTP and email verification
- Comprehensive NGO document and field management

## 🌐 Enum Types

- **Role**: Donor, NGO, Admin
- **DonationStatus**: PENDING, COMPLETED, CANCELLED, IN_TRANSIT
- **DonationItem**: Money, Food, Medicine, Clothes, Books
- **DonationFrequency**: Daily, Weekly, Monthly, Yearly
- **MessageStatus**: Sent, Delivered, Read
- **MessageType**: TEXT, IMAGE, VIDEO, FILE, LINK
- **PaymentMethod**: Card, Easypaisa, JazzCash
- **NotificationType**: DONATION_RECEIVED, NEW_CAMPAIGN, CAMPAIGN_UPDATE, AD_RESPONSE, MESSAGE, COMPLAINT_UPDATE, etc.
- **Cause**: MASJID, FOOD, FLOOD, HOSPITAL, EDUCATION, MEDICINE, ORPHAN, OLD_AGE, BLOOD, ANIMAL, SHELTER, MARRIAGE, OTHERS
- **NGODocumentType**: RegistrationCertificate, CNIC, BankStatement, UtilityBill, FBRTaxExemptionCertificate, ZakatCertification, BankDetailsProof

## 🛠️ Middleware

- **CORS**: Cross-Origin Resource Sharing configuration for all origins
- **Express JSON/URL Encoded**: Body parsing with 50mb limit
- **Stripe Webhook**: Raw body parsing for webhook signature verification
- **Socket.io**: WebSocket middleware for real-time communication

## 🔍 Development Tools

- **Swagger/OpenAPI**: API documentation and testing at `/api-docs`
- **Prisma Studio**: Database GUI for development
- **Prisma ERD Generator**: Entity relationship diagram generation
- **Prisma JSON Schema Generator**: JSON schema generation from Prisma schema

## 🚨 Error Handling

- Global error handlers for unhandled rejections and exceptions
- Comprehensive logging with timestamps
- User-friendly error messages
- Validation error responses

## 📦 Dependencies

### Core Framework
- `express` - Web framework
- `cors` - Cross-origin requests

### Database & ORM
- `@prisma/client` - Database client
- `prisma` - Database ORM

### Authentication & Security
- `jsonwebtoken` - JWT handling
- `bcrypt` - Password hashing

### Payment & External Services
- `stripe` - Payment processing
- `cloudinary` - File storage
- `firebase-admin` - Push notifications
- `nodemailer` - Email delivery

### Real-time Communication
- `socket.io` - WebSocket library

### Utilities
- `dotenv` - Environment variables
- `multer` - File uploads
- `slugify` - URL slug generation

### Documentation
- `swagger-jsdoc` - Swagger documentation
- `swagger-ui-express` - Swagger UI

## 📝 Environment Variables

Create a `.env` file in the root directory (see `.env.example` for template):

```env
# Database Configuration
DATABASE_URL=postgresql://postgres:admin@localhost:5432/DonationSystem?schema=public

# JWT Authentication
JWT_SECRET=supersecretkey1234567890

# Cloudinary File Storage
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name

# Email Service (Gmail SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_specific_password
SMTP_FROM=your_email@gmail.com

# Firebase Cloud Messaging
FIREBASE_CONFIG='{"type":"service_account","project_id":"your_project_id",...}'

# Stripe Payment Processing
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

## 🚀 Deployment

### Render Deployment (Active)

The application is currently deployed on **Render.com**.

**Deployment Steps:**
1. Connect your GitHub repository to Render
2. Create a new Web Service
3. Configure environment variables in Render dashboard
4. Set build command: `npm run build`
5. Set start command: `npm start`
6. Connect PostgreSQL database (Render Postgres or external)
7. Deploy and monitor

**Key Render Configuration:**
- Auto-deploys on push to main branch
- Environment variables securely managed in Render dashboard
- Persistent PostgreSQL database connection
- Automatic HTTPS certificate

### Vercel Deployment (Alternative)

The application is also configured for **Vercel** deployment:

- `vercel.json` - Vercel deployment configuration
- Environment variables configured via platform dashboard
- Database hosted on PostgreSQL (e.g., Render PostgreSQL)

```bash
npm run vercel-build
```

## 📊 Database Diagrams

Entity relationship diagrams are generated in `prisma/erd/erd.svg`:

```bash
npm run prisma:generate
```

## 🔄 Process Flow Examples

### Donation Flow
1. Donor creates account and verifies email
2. Donor views NGO campaigns or creates item donation ads
3. NGO or another donor responds to the donation
4. Payment processed through Stripe/Easypaisa/JazzCash
5. Donation recorded and notifications sent
6. Leaderboard updated if monetary donation

### Message Flow
1. Donor/NGO initiates conversation
2. Messages sent through Socket.io in real-time
3. Message status tracked (Sent → Delivered → Read)
4. Support for message replies and emoji reactions
5. Messages can be edited or deleted (soft delete)

### NGO Onboarding
1. NGO registers with email
2. Completes profile with organization details
3. Uploads compliance documents (CNIC, registration, etc.)
4. Admin reviews and verifies
5. NGO approved and can create campaigns

## 🤝 Contributing

Guidelines for contributing to this project:

1. Create a feature branch
2. Make your changes
3. Ensure migrations are created for schema changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

ISC License

## 👥 Support & Contact

For support, please contact the development team or open an issue in the repository.

---

**Last Updated**: January 2026  
**Version**: 1.0.0
