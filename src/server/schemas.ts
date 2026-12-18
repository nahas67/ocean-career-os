export const intakeResponseSchema = {
  type: 'object',
  properties: {
    assistantReply: {
      type: 'string',
      description: 'Brief plain-language summary of extracted updates or follow-up question for the user.',
    },
    profile: {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        location: { type: 'string' },
        links: {
          type: 'object',
          properties: {
            linkedin: { type: 'string' },
            github: { type: 'string' },
            portfolio: { type: 'string' },
          },
          required: ['linkedin', 'github', 'portfolio'],
        },
        headline: { type: 'string' },
        summary: { type: 'string' },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              company: { type: 'string' },
              role: { type: 'string' },
              startDate: { type: 'string' },
              endDate: { type: 'string' },
              location: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
              verifiedMetrics: { type: 'array', items: { type: 'string' } },
            },
            required: ['company', 'role', 'startDate', 'endDate', 'location', 'bullets', 'verifiedMetrics'],
          },
        },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              techStack: { type: 'array', items: { type: 'string' } },
              url: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
              verifiedMetrics: { type: 'array', items: { type: 'string' } },
            },
            required: ['name', 'techStack', 'url', 'bullets', 'verifiedMetrics'],
          },
        },
        education: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              institution: { type: 'string' },
              degree: { type: 'string' },
              startDate: { type: 'string' },
              endDate: { type: 'string' },
            },
            required: ['institution', 'degree', 'startDate', 'endDate'],
          },
        },
        skills: { type: 'array', items: { type: 'string' } },
        targetRoles: { type: 'array', items: { type: 'string' } },
        targetRegions: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'fullName',
        'email',
        'phone',
        'location',
        'links',
        'headline',
        'summary',
        'experience',
        'projects',
        'education',
        'skills',
        'targetRoles',
        'targetRegions',
      ],
    },
    qaEntries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'Snake-case key like notice_period, work_authorization, salary_expectation, relocation_ready.' },
          questionPattern: { type: 'string' },
          answer: { type: 'string' },
        },
        required: ['key', 'questionPattern', 'answer'],
      },
    },
  },
  required: ['assistantReply', 'profile', 'qaEntries'],
};

export const scoreJobResponseSchema = {
  type: 'object',
  properties: {
    eligibilityTag: {
      type: 'string',
      enum: ['GLOBAL_REMOTE', 'VISA_SPONSOR', 'LOCAL_ONLY', 'UNKNOWN'],
    },
    fitScore: {
      type: 'integer',
      minimum: 0,
      maximum: 100,
    },
    fitReason: {
      type: 'string',
      description: 'Concise 1-2 sentence rationale explaining eligibility and skill match.',
    },
    matchedSkills: { type: 'array', items: { type: 'string' } },
    missingSkills: { type: 'array', items: { type: 'string' } },
  },
  required: ['eligibilityTag', 'fitScore', 'fitReason', 'matchedSkills', 'missingSkills'],
};

export const tailorCvResponseSchema = {
  type: 'object',
  properties: {
    tailoredCvJson: {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        location: { type: 'string' },
        links: {
          type: 'object',
          properties: {
            linkedin: { type: 'string' },
            github: { type: 'string' },
            portfolio: { type: 'string' },
          },
          required: ['linkedin', 'github', 'portfolio'],
        },
        headline: { type: 'string' },
        summary: { type: 'string' },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              company: { type: 'string' },
              role: { type: 'string' },
              startDate: { type: 'string' },
              endDate: { type: 'string' },
              location: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['company', 'role', 'startDate', 'endDate', 'location', 'bullets'],
          },
        },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              techStack: { type: 'array', items: { type: 'string' } },
              url: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['name', 'techStack', 'url', 'bullets'],
          },
        },
        education: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              institution: { type: 'string' },
              degree: { type: 'string' },
              startDate: { type: 'string' },
              endDate: { type: 'string' },
            },
            required: ['institution', 'degree', 'startDate', 'endDate'],
          },
        },
        skills: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'fullName',
        'email',
        'phone',
        'location',
        'links',
        'headline',
        'summary',
        'experience',
        'projects',
        'education',
        'skills',
      ],
    },
    talkingPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 3 concise bullets summarizing what this tailored CV emphasizes for quick phone-screen call prep.',
    },
    draftedAnswers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          answer: { type: 'string' },
        },
        required: ['question', 'answer'],
      },
    },
  },
  required: ['tailoredCvJson', 'talkingPoints', 'draftedAnswers'],
};

export const classifyEmailResponseSchema = {
  type: 'object',
  properties: {
    category: {
      type: 'string',
      enum: ['INTERVIEW', 'ASSESSMENT', 'AUTO_ACK', 'REJECTION', 'OTP', 'OTHER'],
    },
    otpCode: {
      type: 'string',
      description: 'Extracted numeric/alphanumeric verification code if this is an OTP email, otherwise empty string.',
    },
    companyGuess: {
      type: 'string',
      description: 'Best guess of the hiring company name.',
    },
    confidenceReason: {
      type: 'string',
      description: 'Short 1-sentence reason for the classification.',
    },
  },
  required: ['category', 'otpCode', 'companyGuess', 'confidenceReason'],
};
