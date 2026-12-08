const TEMPLATE_THEMES = {
  modern_conference: {
    primaryColor: '#4f46e5',
    accentColor: '#0ea5e9',
    backgroundColor: '#f8fafc',
    surfaceColor: '#ffffff',
    textColor: '#0f172a',
    fontFamily: 'Inter',
    layoutStyle: 'modern',
    heroStyle: 'banner',
    buttonRadius: 'rounded-lg'
  },
  tech_workshop: {
    primaryColor: '#2563eb',
    accentColor: '#14b8a6',
    backgroundColor: '#f1f5f9',
    surfaceColor: '#ffffff',
    textColor: '#0f172a',
    fontFamily: 'Space Grotesk',
    layoutStyle: 'classic',
    heroStyle: 'split',
    buttonRadius: 'rounded-lg'
  },
  community_meetup: {
    primaryColor: '#7c3aed',
    accentColor: '#f59e0b',
    backgroundColor: '#fafafa',
    surfaceColor: '#ffffff',
    textColor: '#18181b',
    fontFamily: 'Poppins',
    layoutStyle: 'minimal',
    heroStyle: 'centered',
    buttonRadius: 'rounded-full'
  }
};

export const buildDefaultLandingPage = (event, templateId = 'modern_conference') => {
  const theme = TEMPLATE_THEMES[templateId] || TEMPLATE_THEMES.modern_conference;
  const formattedDate = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : 'Upcoming Date';

  const sections = [
    {
      id: 'sec-about',
      type: 'about',
      title: 'About the Event',
      visible: true,
      order: 0,
      data: {
        description: event.description || '',
        imageUrl: ''
      }
    },
    {
      id: 'sec-schedule',
      type: 'schedule',
      title: 'Event Schedule',
      visible: true,
      order: 1,
      data: {
        items: [
          {
            time: `${event.startTime || '09:00'}`,
            title: 'Check-in & Welcome Keynote',
            speaker: event.organizerDetails?.name || 'Host Team',
            description: 'Opening remarks and event overview.'
          },
          {
            time: `${event.endTime || '17:00'}`,
            title: 'Closing Remarks & Networking',
            speaker: event.organizerDetails?.name || 'Host Team',
            description: 'Wrap-up Q&A and community networking.'
          }
        ]
      }
    },
    {
      id: 'sec-speakers',
      type: 'speakers',
      title: 'Speakers & Guests',
      visible: true,
      order: 2,
      data: {
        items: [
          {
            name: event.organizerDetails?.name || 'Featured Speaker',
            role: 'Keynote Speaker',
            company: event.category || 'Organizer',
            bio: event.organizerDetails?.bio || 'Industry practitioner sharing practical insights.',
            photoUrl: ''
          }
        ]
      }
    },
    {
      id: 'sec-sponsors',
      type: 'sponsors',
      title: 'Sponsors & Partners',
      visible: templateId === 'modern_conference',
      order: 3,
      data: {
        items: [
          {
            name: 'Community Partner',
            tier: 'Gold Sponsor',
            logoUrl: '',
            websiteUrl: ''
          }
        ]
      }
    },
    {
      id: 'sec-venue',
      type: 'venue',
      title: 'Venue Details',
      visible: true,
      order: 4,
      data: {
        venueName: event.mode === 'online' ? 'Online Event' : event.venue || 'Main Venue',
        address: event.venue || '',
        instructions:
          event.mode === 'online'
            ? 'Joining details will be included in your confirmation email.'
            : 'Please bring your registration ID for check-in at the venue.',
        mapLink: ''
      }
    },
    {
      id: 'sec-faqs',
      type: 'faqs',
      title: 'Frequently Asked Questions',
      visible: true,
      order: 5,
      data: {
        items: [
          {
            question: 'Is registration free?',
            answer: 'Yes, all tickets for this event are free. Please register in advance to reserve your seat.'
          },
          {
            question: 'How do I receive my ticket?',
            answer: 'You will receive a confirmation screen with your registration ID and a confirmation email immediately upon submitting.'
          }
        ]
      }
    },
    {
      id: 'sec-contact',
      type: 'contact',
      title: 'Contact Information',
      visible: true,
      order: 6,
      data: {
        email: event.contactInfo?.email || '',
        phone: event.contactInfo?.phone || '',
        note: `Hosted by ${event.organizerDetails?.name || 'Event Organizer'}`
      }
    }
  ];

  return {
    templateId,
    hero: {
      heading: event.title || 'Event Title',
      subheading: `${formattedDate} · ${event.startTime || '09:00'} – ${event.endTime || '17:00'} · ${event.venue || ''}`,
      bannerUrl: event.banner?.url || '',
      ctaText: 'Register Now'
    },
    highlights: [
      {
        id: 'hl-1',
        title: `${event.category || 'Featured'} Sessions`,
        description: 'Curated talks, interactive sessions, and practical takeaways.'
      },
      {
        id: 'hl-2',
        title: event.mode === 'online' ? 'Live Online Access' : 'In-Person Experience',
        description:
          event.mode === 'online'
            ? 'Join seamlessly from anywhere with live Q&A.'
            : 'Connect face-to-face with speakers and fellow attendees.'
      },
      {
        id: 'hl-3',
        title: 'Instant Confirmation',
        description: 'Zero-cost registration with instant digital pass and ID.'
      }
    ],
    sections,
    theme
  };
};
