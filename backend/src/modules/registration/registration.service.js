import crypto from 'crypto';
import { eventRepository } from '../event/event.repository.js';
import { formatEvent } from '../event/event.service.js';
import { organizationRepository } from '../organization/organization.repository.js';
import { landingPageRepository } from '../landingPage/landingPage.repository.js';
import { buildDefaultLandingPage } from '../landingPage/landingPage.templates.js';
import { formatLandingPage } from '../landingPage/landingPage.service.js';
import { registrationFormRepository } from '../registrationForm/registrationForm.repository.js';
import {
  buildDefaultRegistrationFields,
  formatRegistrationForm
} from '../registrationForm/registrationForm.service.js';
import { validateDynamicSubmission } from '../registrationForm/registrationForm.dynamicValidator.js';
import { ticketCategoryRepository } from '../ticketCategory/ticketCategory.repository.js';
import { formatTicketCategory } from '../ticketCategory/ticketCategory.service.js';
import { registrationRepository } from './registration.repository.js';
import { uploadImageAsset } from '../../config/cloudinary.js';
import { sendRegistrationConfirmationEmail } from '../../config/mailer.js';
import { ApiError } from '../../utils/ApiError.js';

const generateRegistrationCode = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EF-${datePart}-${randPart}`;
};

const getTicketAvailabilityStatus = (ticket, eventRemainingSeats, now = new Date()) => {
  const start = new Date(ticket.registrationStartDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(ticket.registrationEndDate);
  end.setHours(23, 59, 59, 999);

  const ticketRemaining = Math.max(0, ticket.capacity - (ticket.registeredCount || 0));
  const effectiveRemaining =
    eventRemainingSeats !== null
      ? Math.min(ticketRemaining, eventRemainingSeats)
      : ticketRemaining;

  if (now < start) return { availability: 'not_started', effectiveRemaining };
  if (now > end) return { availability: 'ended', effectiveRemaining };
  if (effectiveRemaining <= 0) return { availability: 'sold_out', effectiveRemaining: 0 };
  return { availability: 'available', effectiveRemaining };
};

const extractParticipantIdentity = (fields, sanitized) => {
  const nameField =
    fields.find((f) => f.key === 'full_name' || f.key === 'name') ||
    fields.find((f) => f.type === 'short_text');
  const emailField =
    fields.find((f) => f.key === 'email') ||
    fields.find((f) => f.type === 'email');
  const phoneField =
    fields.find((f) => f.key === 'phone') ||
    fields.find((f) => f.type === 'phone');

  const participantName = nameField ? String(sanitized[nameField.key] || '').trim() : '';
  const participantEmail = emailField
    ? String(sanitized[emailField.key] || '').trim().toLowerCase()
    : '';
  const participantPhone = phoneField ? String(sanitized[phoneField.key] || '').trim() : '';

  return {
    participantName: participantName || 'Participant',
    participantEmail,
    participantPhone
  };
};

export const registrationService = {
  async getPublicEventBundle(slug) {
    const event = await eventRepository.findBySlug(slug);
    if (!event || event.status !== 'published') {
      throw new ApiError(404, 'Event not found or is not currently published');
    }

    const organization = await organizationRepository.findById(event.organizationId);
    if (!organization || !organization.isActive) {
      throw new ApiError(404, 'This event is currently unavailable');
    }

    const [lpDoc, formDoc, ticketDocs] = await Promise.all([
      landingPageRepository.findByEventId(event._id),
      registrationFormRepository.findByEventId(event._id),
      ticketCategoryRepository.findPublicActiveByEvent(event._id)
    ]);

    const landingPage = lpDoc
      ? formatLandingPage(lpDoc, event._id, event.organizationId)
      : formatLandingPage(
          buildDefaultLandingPage(event, 'modern_conference'),
          event._id,
          event.organizationId
        );

    const registrationForm = formDoc
      ? formatRegistrationForm(formDoc, event._id, event.organizationId)
      : formatRegistrationForm(
          { fields: buildDefaultRegistrationFields() },
          event._id,
          event.organizationId
        );

    const eventRemainingSeats =
      event.maxCapacity != null
        ? Math.max(0, event.maxCapacity - (event.registeredCount || 0))
        : null;

    const now = new Date();
    const tickets = ticketDocs.map((ticket) => {
      const formatted = formatTicketCategory(ticket);
      const { availability, effectiveRemaining } = getTicketAvailabilityStatus(
        ticket,
        eventRemainingSeats,
        now
      );
      return {
        ...formatted,
        availability,
        remainingSeats: effectiveRemaining
      };
    });

    return {
      event: {
        ...formatEvent(event),
        remainingSeats: eventRemainingSeats
      },
      organization: {
        id: organization._id.toString(),
        name: organization.name,
        slug: organization.slug,
        logoUrl: organization.logo?.url || ''
      },
      landingPage,
      registrationForm,
      tickets
    };
  },

  async registerParticipant(slug, body, files = []) {
    const event = await eventRepository.findBySlug(slug);
    if (!event || event.status !== 'published') {
      throw new ApiError(404, 'Event not found or is not published');
    }

    const organization = await organizationRepository.findById(event.organizationId);
    if (!organization || !organization.isActive) {
      throw new ApiError(404, 'This event is currently unavailable');
    }

    if (!event.isRegistrationOpen) {
      throw new ApiError(400, 'Registrations are currently closed for this event');
    }

    const ticketCategoryId = body.ticketCategoryId;
    if (!ticketCategoryId) {
      throw new ApiError(400, 'Please select a ticket category');
    }

    const submissionKey = body.submissionKey ? String(body.submissionKey).trim() : null;
    if (submissionKey) {
      const dupSubmission = await registrationRepository.findBySubmissionKey(
        event._id,
        submissionKey
      );
      if (dupSubmission) {
        throw new ApiError(409, 'This registration has already been submitted');
      }
    }

    const ticket = await ticketCategoryRepository.findOneByEventAndOrg(
      ticketCategoryId,
      event._id,
      event.organizationId
    );
    if (!ticket || !ticket.isActive) {
      throw new ApiError(400, 'Selected ticket category is unavailable');
    }

    const now = new Date();
    const start = new Date(ticket.registrationStartDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(ticket.registrationEndDate);
    end.setHours(23, 59, 59, 999);

    if (now < start) {
      throw new ApiError(400, 'Registration for this ticket category has not started yet');
    }
    if (now > end) {
      throw new ApiError(400, 'Registration for this ticket category has ended');
    }

    let rawResponses = body.responses;
    if (typeof rawResponses === 'string') {
      try {
        rawResponses = JSON.parse(rawResponses);
      } catch {
        throw new ApiError(400, 'Invalid form responses format');
      }
    }

    const formDoc = await registrationFormRepository.findByEventId(event._id);
    const fields = formDoc?.fields?.length
      ? [...formDoc.fields].sort((a, b) => a.order - b.order)
      : buildDefaultRegistrationFields();

    const uploadedFilesByKey = {};
    const attachments = [];
    const allowedFileKeys = new Set(
      fields.filter((f) => f.type === 'file').map((f) => f.key)
    );

    for (const file of files) {
      if (!allowedFileKeys.has(file.fieldname)) {
        throw new ApiError(400, `Unexpected file field "${file.fieldname}"`);
      }
      const uploaded = await uploadImageAsset(
        file,
        `eventflow/registrations/${event._id}`,
        'auto'
      );
      uploadedFilesByKey[file.fieldname] = uploaded.url;
      attachments.push({
        fieldKey: file.fieldname,
        originalName: file.originalname,
        url: uploaded.url,
        publicId: uploaded.publicId
      });
    }

    const validation = validateDynamicSubmission(
      fields,
      rawResponses || {},
      uploadedFilesByKey
    );
    if (!validation.valid) {
      throw new ApiError(400, 'Validation failed', validation.errors);
    }

    const { participantName, participantEmail, participantPhone } =
      extractParticipantIdentity(fields, validation.sanitized);

    if (participantEmail) {
      const existingByEmail = await registrationRepository.findDuplicateByEmail(
        event._id,
        participantEmail
      );
      if (existingByEmail) {
        throw new ApiError(
          409,
          'This email address is already registered for this event'
        );
      }
    }

    // Atomic seat reservation: ticket category first, then event-level limit
    const reservedTicket = await registrationRepository.atomicallyReserveTicketSeat(
      ticketCategoryId,
      event._id
    );
    if (!reservedTicket) {
      throw new ApiError(409, 'Selected ticket category is sold out');
    }

    const reservedEvent = await registrationRepository.atomicallyReserveEventSeat(event._id);
    if (!reservedEvent) {
      await registrationRepository.releaseTicketSeat(ticketCategoryId);
      throw new ApiError(409, 'Event registration capacity has been reached');
    }

    let createdRegistration;
    try {
      createdRegistration = await registrationRepository.create({
        organizationId: event.organizationId,
        eventId: event._id,
        ticketCategoryId: ticket._id,
        ticketCategoryName: ticket.name,
        registrationCode: generateRegistrationCode(),
        participantName,
        participantEmail: participantEmail || 'not-provided@unknown.local',
        participantPhone,
        responses: validation.sanitized,
        attachments,
        status: 'confirmed',
        submissionKey
      });
    } catch (error) {
      await Promise.all([
        registrationRepository.releaseTicketSeat(ticketCategoryId),
        registrationRepository.releaseEventSeat(event._id)
      ]);
      throw error;
    }

    const emailResult = await sendRegistrationConfirmationEmail({
      to: participantEmail,
      participantName,
      eventTitle: event.title,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      ticketCategoryName: ticket.name,
      registrationCode: createdRegistration.registrationCode,
      organizerName: event.organizerDetails?.name || organization.name
    });

    return {
      registration: {
        id: createdRegistration._id.toString(),
        registrationCode: createdRegistration.registrationCode,
        participantName: createdRegistration.participantName,
        participantEmail: createdRegistration.participantEmail,
        participantPhone: createdRegistration.participantPhone,
        ticketCategoryName: createdRegistration.ticketCategoryName,
        responses: createdRegistration.responses,
        status: createdRegistration.status,
        createdAt: createdRegistration.createdAt
      },
      event: formatEvent(event),
      emailSent: emailResult.sent
    };
  },

  async getConfirmationByCode(registrationCode) {
    const reg = await registrationRepository.findByCode(registrationCode);
    if (!reg) {
      throw new ApiError(404, 'Registration confirmation not found');
    }

    return {
      registration: {
        id: reg._id.toString(),
        registrationCode: reg.registrationCode,
        participantName: reg.participantName,
        participantEmail: reg.participantEmail,
        participantPhone: reg.participantPhone,
        ticketCategoryName: reg.ticketCategoryName,
        responses: reg.responses,
        status: reg.status,
        createdAt: reg.createdAt
      },
      event: reg.eventId
        ? {
            id: reg.eventId._id?.toString(),
            title: reg.eventId.title,
            slug: reg.eventId.slug,
            eventDate: reg.eventId.eventDate,
            startTime: reg.eventId.startTime,
            endTime: reg.eventId.endTime,
            venue: reg.eventId.venue,
            mode: reg.eventId.mode,
            organizerDetails: reg.eventId.organizerDetails
          }
        : null
    };
  }
};
