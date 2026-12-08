import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Organization } from '../modules/organization/organization.model.js';
import { PlatformAdmin } from '../modules/admin/admin.model.js';
import { Event } from '../modules/event/event.model.js';
import { LandingPage } from '../modules/landingPage/landingPage.model.js';
import { buildDefaultLandingPage } from '../modules/landingPage/landingPage.templates.js';
import { RegistrationForm } from '../modules/registrationForm/registrationForm.model.js';
import { TicketCategory } from '../modules/ticketCategory/ticketCategory.model.js';
import { Registration } from '../modules/registration/registration.model.js';

const offsetDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const runSeed = async () => {
  await connectDatabase();
  console.log('Connected to MongoDB for seeding...');

  // 1. Seed Platform Admin
  const adminEmail = 'admin@eventflow.io';
  let admin = await PlatformAdmin.findOne({ email: adminEmail });
  if (!admin) {
    admin = await PlatformAdmin.create({
      name: 'EventFlow Super Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash('Admin@12345', 12),
      isActive: true
    });
    console.log('Created Platform Admin:', adminEmail);
  } else {
    console.log('Platform Admin already exists:', adminEmail);
  }

  // 2. Seed Demo Organization
  const orgEmail = 'demo@acme-events.org';
  let org = await Organization.findOne({ email: orgEmail });
  if (!org) {
    org = await Organization.create({
      name: 'Acme Tech Community',
      slug: 'acme-tech-community',
      email: orgEmail,
      phone: '+91 98765 43210',
      passwordHash: await bcrypt.hash('DemoOrg@123', 12),
      description:
        'A developer community hosting technical summits, hands-on workshops, and networking meetups.',
      isActive: true
    });
    console.log('Created Demo Organization:', orgEmail);
  } else {
    console.log('Demo Organization already exists:', orgEmail);
  }

  // 3. Seed Sample Published Event: TechFest 2027
  const sampleSlug = 'techfest-2027';
  let event = await Event.findOne({ slug: sampleSlug });
  if (!event) {
    event = await Event.create({
      organizationId: org._id,
      title: 'TechFest 2027',
      slug: sampleSlug,
      description:
        'Join 500+ engineers, product builders, and architects for a full day of technical deep dives, live demos, and interactive workshops.',
      category: 'Conference',
      eventDate: offsetDate(30),
      startTime: '09:30',
      endTime: '17:30',
      mode: 'offline',
      venue: 'Bengaluru International Convention Centre, Hall A',
      organizerDetails: {
        name: 'Acme Tech Community',
        bio: 'Empowering software builders through open community learning.'
      },
      contactInfo: {
        email: 'demo@acme-events.org',
        phone: '+91 98765 43210'
      },
      maxCapacity: 300,
      registeredCount: 2,
      status: 'published',
      isRegistrationOpen: true,
      publishedAt: new Date()
    });

    const defaultLp = buildDefaultLandingPage(event.toObject(), 'modern_conference');
    await LandingPage.create({
      organizationId: org._id,
      eventId: event._id,
      ...defaultLp
    });

    await RegistrationForm.create({
      organizationId: org._id,
      eventId: event._id,
      fields: [
        {
          key: 'full_name',
          label: 'Full Name',
          type: 'short_text',
          placeholder: 'Enter your full name',
          required: true,
          validation: { minLength: 2, maxLength: 100 },
          order: 0
        },
        {
          key: 'email',
          label: 'Email Address',
          type: 'email',
          placeholder: 'you@company.com',
          required: true,
          order: 1
        },
        {
          key: 'phone',
          label: 'Phone Number',
          type: 'phone',
          placeholder: '+91 98765 43210',
          required: true,
          order: 2
        },
        {
          key: 'organization_or_college',
          label: 'Company / College',
          type: 'short_text',
          placeholder: 'Where do you work or study?',
          required: false,
          order: 3
        },
        {
          key: 'role',
          label: 'Primary Role',
          type: 'dropdown',
          required: true,
          options: ['Software Engineer', 'Student', 'Product Manager', 'Architect', 'Other'],
          order: 4
        }
      ]
    });

    const generalTicket = await TicketCategory.create({
      organizationId: org._id,
      eventId: event._id,
      name: 'General Pass',
      description: 'Full access to all keynote sessions, tracks, and expo booths.',
      capacity: 200,
      registeredCount: 2,
      registrationStartDate: offsetDate(-2),
      registrationEndDate: offsetDate(29),
      isActive: true
    });

    await TicketCategory.create({
      organizationId: org._id,
      eventId: event._id,
      name: 'Student Pass',
      description: 'Complimentary pass for university students and fresh graduates.',
      capacity: 100,
      registeredCount: 0,
      registrationStartDate: offsetDate(-2),
      registrationEndDate: offsetDate(29),
      isActive: true
    });

    await Registration.create([
      {
        organizationId: org._id,
        eventId: event._id,
        ticketCategoryId: generalTicket._id,
        ticketCategoryName: generalTicket.name,
        registrationCode: 'EF-DEMO-100001',
        participantName: 'Aarav Mehta',
        participantEmail: 'aarav.mehta@example.com',
        participantPhone: '+91 98111 22334',
        responses: {
          full_name: 'Aarav Mehta',
          email: 'aarav.mehta@example.com',
          phone: '+91 98111 22334',
          organization_or_college: 'CloudScale Labs',
          role: 'Software Engineer'
        },
        status: 'confirmed'
      },
      {
        organizationId: org._id,
        eventId: event._id,
        ticketCategoryId: generalTicket._id,
        ticketCategoryName: generalTicket.name,
        registrationCode: 'EF-DEMO-100002',
        participantName: 'Sneha Nair',
        participantEmail: 'sneha.nair@example.com',
        participantPhone: '+91 98222 33445',
        responses: {
          full_name: 'Sneha Nair',
          email: 'sneha.nair@example.com',
          phone: '+91 98222 33445',
          organization_or_college: 'NIT Surathkal',
          role: 'Architect'
        },
        status: 'confirmed'
      }
    ]);

    console.log('Seeded sample event: /event/' + sampleSlug);
  } else {
    console.log('Sample event already exists: /event/' + sampleSlug);
  }

  await disconnectDatabase();
  console.log('Seed completed successfully.');
};

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase().catch(() => null);
  process.exit(1);
});
