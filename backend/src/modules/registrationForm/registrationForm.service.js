import { eventRepository } from '../event/event.repository.js';
import { registrationFormRepository } from './registrationForm.repository.js';
import { ApiError } from '../../utils/ApiError.js';

export const buildDefaultRegistrationFields = () => [
  {
    key: 'full_name',
    label: 'Full Name',
    type: 'short_text',
    placeholder: 'Enter your full name',
    helpText: '',
    required: true,
    options: [],
    validation: { minLength: 2, maxLength: 100, min: null, max: null },
    order: 0
  },
  {
    key: 'email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'you@example.com',
    helpText: 'Confirmation and ticket details will be sent here.',
    required: true,
    options: [],
    validation: { minLength: null, maxLength: null, min: null, max: null },
    order: 1
  },
  {
    key: 'phone',
    label: 'Phone Number',
    type: 'phone',
    placeholder: '+91 98765 43210',
    helpText: '',
    required: true,
    options: [],
    validation: { minLength: null, maxLength: null, min: null, max: null },
    order: 2
  }
];

export const formatRegistrationForm = (doc, eventId, organizationId) => ({
  id: doc._id ? doc._id.toString() : null,
  eventId: eventId.toString(),
  organizationId: organizationId.toString(),
  fields: [...(doc.fields || [])].sort((a, b) => a.order - b.order),
  createdAt: doc.createdAt || null,
  updatedAt: doc.updatedAt || null
});

export const registrationFormService = {
  async getForEvent(organizationId, eventId) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    let form = await registrationFormRepository.findByEventAndOrg(eventId, organizationId);
    if (!form) {
      form = await registrationFormRepository.upsertByEventAndOrg(
        eventId,
        organizationId,
        buildDefaultRegistrationFields()
      );
    }

    return formatRegistrationForm(form, eventId, organizationId);
  },

  async saveForEvent(organizationId, eventId, fields) {
    const event = await eventRepository.findOneByOrg(eventId, organizationId);
    if (!event) {
      throw new ApiError(404, 'Event not found');
    }

    const normalized = [...fields]
      .sort((a, b) => a.order - b.order)
      .map((field, index) => ({
        ...field,
        order: index
      }));

    const saved = await registrationFormRepository.upsertByEventAndOrg(
      eventId,
      organizationId,
      normalized
    );

    return formatRegistrationForm(saved, eventId, organizationId);
  }
};
