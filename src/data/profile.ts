// The only source of facts on the site. Every claim comes from Ian's CV.
// Left out on purpose: phone, email, street address, references and their numbers.
export const profile = {
  name: 'Ian Vincent Geyrozaga',
  // Trade name. 'IV' is the logo, 'IVincent' is the written name. Not a registered trademark, so no ™ or ®.
  brand: 'IVincent',
  brandShort: 'IV',
  // Ian has not confirmed the VA direction yet. Change this one line if he prefers another title.
  role: 'Virtual assistant for insurance and back-office teams',
  headline: 'Hand me the messy process. I’ll write the clean one.',
  intro:
    'I have worked in BPO operations since 2018 as an agent, trainer, team lead and analyst. Now I turn scattered workflows into procedures a new hire can follow.',
  location: 'Rizal, Philippines',
  timeZone: 'Asia/Manila',
  languages: ['English', 'Filipino'],
  linkedin: 'https://www.linkedin.com/in/ian-vincent-geyrozaga-87a347303',
};

// A made-up office task, labelled "Sample" on the page. Not a real client document.
export const heroSample = {
  label: 'Sample',
  before:
    'ok so when a new request comes in check the inbox first, also the form has to be complete?? if not email them back. then log it. oh and tell the team lead if it is urgent',
  after: [
    'Open the shared inbox and find the new request.',
    'Check that every field on the form is filled in.',
    'If a field is missing, reply and ask for it.',
    'Log the complete request in the tracker.',
    'If it is urgent, tell the team lead.',
  ],
};

export const services = [
  {
    id: 'procedures',
    title: 'Process documentation',
    task: 'Write or clean up our procedures',
    text: 'Rewrite loose instructions into one standard format, so the work is done the same way each time.',
    proof: 'Converts client procedures into a standard format at ReSource Pro.',
  },
  {
    id: 'insurance',
    title: 'Insurance back office',
    task: 'Support our insurance accounts',
    text: 'Back-office support from someone who knows how personal and commercial insurance work.',
    proof: 'Worked on auto, home and property accounts at Cognizant.',
  },
  {
    id: 'training',
    title: 'Onboarding and training',
    task: 'Train or onboard new people',
    text: 'Get new hires working to the procedure, then coach them where they get stuck.',
    proof: 'Trained prospective team leads on the Sprint/T-Mobile account at Concentrix.',
  },
  {
    id: 'data',
    title: 'Data entry and quality checks',
    task: 'Handle data entry and checking',
    text: 'High-volume entry, record upkeep and audits of finished work.',
    proof: 'Processed high-volume data entry at 99% accuracy at MicroSourcing.',
  },
  {
    id: 'support',
    title: 'Email and chat support',
    task: 'Answer customers by email or chat',
    text: 'Clear replies, proper follow-up and careful handling of complaints.',
    proof: 'Started as a retention, email and chat agent at Sitel.',
  },
];

export const experience = [
  { company: 'ReSource Pro', role: 'Analyst / Onboarding Specialist', start: '2026-03', end: null,
    text: 'Reviews existing workflows and converts them into standardized procedures. Helps new employees and new accounts get started.' },
  { company: 'MicroSourcing', role: 'Analyst', start: '2025-06', end: '2026-03',
    text: 'Found inefficiencies in existing processes, trained and audited agents, and kept records current. Moved to ReSource Pro in March 2026.' },
  { company: 'Infosys', role: 'Process Specialist / Contact Center Team Lead', start: '2024-12', end: '2025-05',
    text: 'Ran daily operations, coached team members, tracked KPIs, checked compliance and handled escalations.' },
  { company: 'Cognizant', role: 'Senior Process Executive / Trainer', start: '2022-07', end: '2024-09',
    text: 'Worked on personal insurance accounts across auto, home and property. Coached teams on customer trust and retention.' },
  { company: 'Concentrix', role: 'Subject Matter Expert / Assistant Team Leader / Trainer', start: '2019-06', end: '2022-08',
    text: 'Led and mentored a team focused on resolving customer queries on the first call. Trained future team leads for Sprint/T-Mobile.' },
  { company: 'Sitel', role: 'Retention / Email / Chat Agent', start: '2018-04', end: '2019-04',
    text: 'Handled reader feedback and support for a nationwide news distribution account.' },
];

export const education = {
  school: 'Polytechnic University of the Philippines',
  degree: 'BS Office Administration, major in Medical Transcription',
  year: 2019,
};
