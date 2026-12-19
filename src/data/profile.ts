// The only source of facts on the site. Every line comes from Ian's CV.
// Left out on purpose: phone, email, street address, references and their numbers.
export const profile = {
  name: 'Ian Vincent Geyrozaga',
  brand: 'IVincent',
  brandShort: 'IV',
  role: 'Analyst / Onboarding Specialist',
  intro: 'Six companies since 2018. Agent, trainer, team lead, analyst. Today he turns existing workflows into one standard procedure.',
  summary:
    'Analyst and onboarding specialist with BPO experience since 2018 in customer support, personal insurance, training, team leadership and process documentation. Trained agents and prospective team leads, monitored KPIs, and processed high-volume data entries with 99% accuracy.',
  buttons: { start: 'Start the drive', sum: '60-second version', cv: 'View CV' },
  driveHeading: 'Six stops, one road',
  skillsHeading: 'Skills, and where he earned them',
  gameHeading: 'Fix the procedure',
  gameText: 'Ian turns scattered steps into one standard procedure. These five are out of order. Put them right.',
  gameWin: 'Standardized in {n} seconds.',
  aboutHeading: 'What he’s looking for',
  about: 'An organization that recognizes hard work and trusts him with responsibility and challenge.',
  contactHeading: 'Flag him down',
  contactText: 'Write a short message. Ian replies by email.',
  location: 'Rizal, Philippines',
  timeZone: 'Asia/Manila',
  languages: ['English', 'Filipino'],
  linkedin: 'https://www.linkedin.com/in/ian-vincent-geyrozaga-87a347303',
};

export interface Job { id: string; company: string; role: string; start: string; end: string | null; points: string[]; note?: string }

// Oldest first, so the drive ends at today. The CV page reverses it.
export const jobs: Job[] = [
  { id: 'sitel', company: 'Sitel', role: 'Retention / Email / Chat Agent', start: '2018-04', end: '2019-04',
    points: ['Managed nationwide news distribution and addressed reader feedback directly', 'Built customer trust through clear communication and responsive support, contributing to improved retention'] },
  { id: 'concentrix', company: 'Concentrix', role: 'Subject Matter Expert / Assistant Team Leader / Trainer', start: '2019-06', end: '2022-08',
    points: ['Led and mentored a team focused on resolving customer queries on the first call', 'Trained prospective team leads for Sprint/T-Mobile', 'Provided hands-on guidance to raise team performance and service quality'] },
  { id: 'cognizant', company: 'Cognizant', role: 'Senior Process Executive / Trainer', start: '2022-07', end: '2024-09',
    points: ['Managed personal insurance accounts across auto, home and property portfolios', 'Coached teams to deliver customer interactions aligned with company goals', 'Taught methods for strengthening customer trust and improving retention'] },
  { id: 'infosys', company: 'Infosys', role: 'Process Specialist / Contact Center Team Lead', start: '2024-12', end: '2025-05',
    points: ['Managed daily operations, monitored KPIs and checked process compliance', 'Coached and developed team members and resolved escalations', 'Improved performance while maintaining service and quality standards'] },
  { id: 'microsourcing', company: 'MicroSourcing', role: 'Analyst', start: '2025-06', end: '2026-03', note: 'moved to ReSource Pro',
    points: ['Processed high-volume data entries with 99% accuracy', 'Evaluated business processes to identify inefficiencies', 'Trained and audited agents to verify compliance', 'Supported cross-departmental operations under tight deadlines'] },
  { id: 'resourcepro', company: 'ReSource Pro', role: 'Analyst / Onboarding Specialist', start: '2026-03', end: null,
    points: ['Analyze existing workflows and convert them into one standardized procedure format', 'Improve consistency and compliance across operational procedures', 'Support smoother transitions for new employees and accounts'] },
];

export const skills: { name: string; text: string; jobs: string[] }[] = [
  { name: 'Team supervision', text: 'Supervised teams and managed performance, first as assistant team leader, then as contact center team lead.', jobs: ['concentrix', 'infosys'] },
  { name: 'Coaching and mentoring', text: 'Developed agents and trained the people who would lead teams next.', jobs: ['concentrix', 'cognizant', 'infosys'] },
  { name: 'Hitting KPIs', text: 'Monitored the numbers and motivated teams to reach them.', jobs: ['infosys'] },
  { name: 'Procedure conversion', text: 'Converts non-standard procedures into one standard format.', jobs: ['resourcepro'] },
  { name: 'Communication', text: 'Built on email, chat and training work.', jobs: ['sitel', 'concentrix', 'cognizant'] },
  { name: 'Adaptability', text: 'Worked to tight deadlines across departments.', jobs: ['microsourcing', 'infosys'] },
  { name: 'Problem-solving', text: 'Resolved escalations and found inefficiencies in live processes.', jobs: ['infosys', 'microsourcing'] },
  { name: 'Insurance knowledge', text: 'Knows how personal and commercial insurance work.', jobs: ['cognizant'] },
];

export const cvSkills = skills.map((s) => `${s.name}: ${s.text.replace(/\.$/, '')}`);

export const stats = [
  { value: 2018, label: 'In BPO since', plain: true },
  { value: 6, label: 'Companies on the route' },
  { value: 99, suffix: '%', label: 'Data entry accuracy at MicroSourcing' },
];

export const summary60 =
  'Ian Vincent Geyrozaga is an analyst and onboarding specialist at ReSource Pro. He has worked in BPO since 2018, across customer support, personal insurance, training, team leadership and process work. At Infosys he managed daily operations and monitored KPIs. At MicroSourcing he processed high-volume data entries with 99% accuracy. He holds a BS in Office Administration, major in Medical Transcription, from the Polytechnic University of the Philippines, and speaks English and Filipino.';

export const education = {
  school: 'Polytechnic University of the Philippines',
  degree: 'BS Office Administration, major in Medical Transcription',
  year: 2019,
};

// A made-up office task for the sorting game. Not a client document.
export const gameSteps = [
  'Open the shared inbox and find the new request.',
  'Check that every field on the form is filled in.',
  'If a field is missing, reply and ask for it.',
  'Once the form is complete, log it in the tracker.',
  'After logging it, tell the team lead if it is urgent.',
];

const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const month = (d: string | null) => (d ? `${M[+d.slice(5) - 1]} ${d.slice(0, 4)}` : 'now');
export const range = (j: { start: string; end: string | null }) => `${month(j.start)} – ${j.end ? month(j.end) : 'Present'}`;
