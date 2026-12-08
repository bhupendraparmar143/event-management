# MongoDB Database Design & Architecture Decisions

All 7 MongoDB collections are implemented using Mongoose with strict validation, timestamps (`createdAt`, `updatedAt`), and multi-tenant compound indexes.

## Entity Relationship Diagram

```
Organization (1) ──────< Event (N)
                            ├── (1) LandingPage        (eventId, organizationId)
                            ├── (1) RegistrationForm   (eventId, organizationId)
                            ├── (N) TicketCategory     (eventId, organizationId)
                            └── (N) Registration       (eventId, organizationId, ticketCategoryId)

PlatformAdmin (standalone collection, separate JWT auth domain)
```

## Key Architectural Decisions

1. **Database-Level Multi-Tenant Isolation (`organizationId`)**:
   - Every organization-owned collection (`Event`, `LandingPage`, `RegistrationForm`, `TicketCategory`, `Registration`) stores `organizationId` directly.
   - All authenticated organization queries filter on `{ _id, organizationId: req.user.organizationId }` (or `{ eventId, organizationId }`) at the Mongoose/MongoDB layer, never trusting `organizationId` from the request body or URL.

2. **Decoupled Event Configuration Collections**:
   - `LandingPage`, `RegistrationForm`, and `TicketCategory` live in separate collections linked by `eventId` + `organizationId`.
   - Keeping landing page section configs and dynamic form schemas separate keeps `Event` dashboard/list queries fast and lightweight.
   - Keeping `TicketCategory` separate enables atomic per-ticket seat updates without lock contention across categories.

3. **Atomic Overbooking Prevention (Standalone & Replica-Set Compatible)**:
   - Participant registrations atomically reserve seats using conditional `findOneAndUpdate` with `$expr: { $lt: ['$registeredCount', '$capacity'] }` on `TicketCategory`, followed by conditional atomic `$inc` on `Event.registeredCount` against `maxCapacity`.
   - If either reservation or document insertion fails, compensating `$inc: -1` rollbacks release the reserved count immediately.

4. **Strict Separation of Platform Admin Auth**:
   - `PlatformAdmin` resides in its own collection and issues JWTs with `role: 'admin'`. Organization tokens (`role: 'organization'`) cannot access admin routes, and deactivated organizations (`isActive: false`) are blocked immediately in `authenticateOrganization` and hidden from public event routes.

## Collections & Indexes

### 1. `Organization`
- **Fields**: `name`, `slug` (unique), `email` (unique), `phone`, `passwordHash` (`select: false`), `logo` (`{ url, publicId }`), `description`, `isActive`, `lastLoginAt`, `createdAt`, `updatedAt`.
- **Indexes**: `email` (unique), `slug` (unique), `{ isActive: 1, createdAt: -1 }`.

### 2. `PlatformAdmin`
- **Fields**: `name`, `email` (unique), `passwordHash` (`select: false`), `role`, `isActive`, `lastLoginAt`, `createdAt`, `updatedAt`.
- **Indexes**: `email` (unique).

### 3. `Event`
- **Fields**: `organizationId` (ref `Organization`), `title`, `slug` (unique), `description`, `category`, `eventDate`, `startTime`, `endTime`, `mode` (`online` | `offline`), `venue`, `organizerDetails`, `contactInfo`, `banner`, `logo`, `maxCapacity`, `registeredCount`, `status` (`draft` | `published` | `cancelled` | `taken_down`), `isRegistrationOpen`, `publishedAt`, `takedownReason`, `createdAt`, `updatedAt`.
- **Indexes**: `slug` (unique), `{ organizationId: 1, eventDate: -1 }`, `{ organizationId: 1, status: 1, eventDate: 1 }`, `{ status: 1, eventDate: 1 }`.

### 4. `LandingPage`
- **Fields**: `organizationId`, `eventId` (unique), `templateId`, `hero`, `highlights`, `sections` (`id`, `type`, `title`, `visible`, `order`, `data`), `theme` (`primaryColor`, `accentColor`, `backgroundColor`, `surfaceColor`, `textColor`, `fontFamily`, `layoutStyle`, `heroStyle`, `buttonRadius`), `createdAt`, `updatedAt`.
- **Indexes**: `{ eventId: 1 }` (unique), `{ organizationId: 1, eventId: 1 }`.

### 5. `RegistrationForm`
- **Fields**: `organizationId`, `eventId` (unique), `fields` (`key`, `label`, `type`, `placeholder`, `helpText`, `required`, `options`, `validation` `{ minLength, maxLength, min, max }`, `order`), `createdAt`, `updatedAt`.
- **Indexes**: `{ eventId: 1 }` (unique), `{ organizationId: 1, eventId: 1 }`.

### 6. `TicketCategory`
- **Fields**: `organizationId`, `eventId`, `name`, `description`, `capacity`, `registeredCount`, `registrationStartDate`, `registrationEndDate`, `isActive`, `createdAt`, `updatedAt`.
- **Indexes**: `{ eventId: 1, isActive: 1 }`, `{ organizationId: 1, eventId: 1 }`.

### 7. `Registration`
- **Fields**: `organizationId`, `eventId`, `ticketCategoryId`, `ticketCategoryName`, `registrationCode` (unique), `participantName`, `participantEmail`, `participantPhone`, `responses`, `attachments`, `status`, `submissionKey`, `createdAt`, `updatedAt`.
- **Indexes**: `registrationCode` (unique), `{ organizationId: 1, createdAt: -1 }`, `{ organizationId: 1, eventId: 1, createdAt: -1 }`, `{ eventId: 1, participantEmail: 1, ticketCategoryId: 1 }`, `{ eventId: 1, submissionKey: 1 }` (unique partial index).
