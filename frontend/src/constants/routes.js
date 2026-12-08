export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  SETTINGS: '/dashboard/settings',
  EVENTS: '/dashboard/events',
  EVENT_CREATE: '/dashboard/events/new',
  EVENT_DETAIL: '/dashboard/events/:eventId',
  EVENT_EDIT: '/dashboard/events/:eventId/edit',
  EVENT_LANDING_BUILDER: '/dashboard/events/:eventId/landing-page',
  EVENT_FORM_BUILDER: '/dashboard/events/:eventId/registration-form',
  EVENT_TICKETS: '/dashboard/events/:eventId/tickets',
  PUBLIC_EVENT: '/event/:slug',
  PUBLIC_CONFIRMATION: '/event/:slug/confirmation/:registrationCode',
  ADMIN_LOGIN: '/admin/login',
  ADMIN_DASHBOARD: '/admin'
};

export const buildEventRoute = (pattern, eventId) =>
  pattern.replace(':eventId', eventId);
