// The only source of facts on the site. Every line comes from Ian's CV.
// Left out on purpose: phone, email, street address, references and their numbers.
export const profile = {
  name: 'Ian Vincent Geyrozaga',
  brand: 'IVincent',
  brandShort: 'IV',
  role: 'Analyst / Onboarding Specialist',
  intro: 'In BPO since 2018: agent, trainer, assistant team leader, team lead and now analyst.',
  objective:
    'To enhance my professional skills, capabilities and knowledge in an organization that recognizes the value of hard work and trusts me with responsibilities and challenges.',
  location: 'Rizal, Philippines',
  timeZone: 'Asia/Manila',
  languages: ['English', 'Filipino'],
  linkedin: 'https://www.linkedin.com/in/ian-vincent-geyrozaga-87a347303',
};

export interface Job { id: string; company: string; role: string; start: string; end: string | null; points: string[] }

// Oldest first, so the drive ends at today. The CV page reverses it.
export const jobs: Job[] = [
  { id: 'sitel', company: 'Sitel', role: 'Retention / Email / Chat Agent', start: '2018-04', end: '2019-04',
    points: ['Managed nationwide news distribution and answered reader feedback directly.', 'Built trust through clear, responsive support that helped retention and satisfaction.'] },
  { id: 'concentrix', company: 'Concentrix', role: 'Subject Matter Expert / Assistant Team Leader / Trainer', start: '2019-06', end: '2022-08',
    points: ['Led and mentored a team while making sure queries were resolved on the first call.', 'Trained prospective team leads for Sprint/T-Mobile and gave hands-on guidance.'] },
  { id: 'cognizant', company: 'Cognizant', role: 'Senior Process Executive / Trainer', start: '2022-07', end: '2024-09',
    points: ['Managed personal insurance accounts across auto, home and property.', 'Coached teams on customer trust, retention and service quality.'] },
  { id: 'infosys', company: 'Infosys', role: 'Process Specialist / Contact Center Team Lead', start: '2024-12', end: '2025-05',
    points: ['Managed daily operations, coached team members and monitored KPIs.', 'Checked process compliance, handled escalations and drove improvements.'] },
  { id: 'microsourcing', company: 'MicroSourcing', role: 'Analyst', start: '2025-06', end: '2026-03',
    points: ['Evaluated business processes to find inefficiencies. Trained and audited agents.', 'Processed high-volume data entries with 99% accuracy. Moved to ReSource Pro.'] },
  { id: 'resourcepro', company: 'ReSource Pro', role: 'Analyst / Onboarding Specialist', start: '2026-03', end: null,
    points: ['Analyzes existing workflows and converts them into standardized procedures.', 'Makes the transition smoother for new employees and accounts.'] },
];

export const skills: { name: string; text: string; jobs: string[] }[] = [
  { name: 'Team supervision', text: 'Team supervision and performance management, from assistant team leader to contact center team lead.', jobs: ['concentrix', 'infosys'] },
  { name: 'Coaching and mentoring', text: 'Coaching for skill development, including training people to become team leads.', jobs: ['concentrix', 'cognizant', 'infosys'] },
  { name: 'Hitting KPIs', text: 'Motivating teams to reach their KPIs and watching the numbers every day.', jobs: ['infosys'] },
  { name: 'Procedure conversion', text: 'Turning non-standard procedures into one standard format.', jobs: ['resourcepro'] },
  { name: 'Communication', text: 'Strong communication and presentation skills, built on email, chat and training work.', jobs: ['sitel', 'concentrix', 'cognizant'] },
  { name: 'Adaptability', text: 'Working under tight deadlines in fast-paced environments.', jobs: ['microsourcing', 'infosys'] },
  { name: 'Problem-solving', text: 'Problem-solving and decision-making, from escalations to finding inefficiencies.', jobs: ['infosys', 'microsourcing'] },
  { name: 'Insurance knowledge', text: 'Deep knowledge of how personal and commercial insurance work.', jobs: ['cognizant'] },
];

export const cvSkills = [
  'Team supervision and performance management', 'Coaching and mentoring for skill development', 'Motivating teams to achieve KPIs',
  'Converting procedures into a standard format', 'Strong communication and presentation skills', 'Adaptability in fast-paced environments',
  'Problem-solving and decision-making', 'Deep knowledge of personal and commercial insurance',
];

export const stats = [
  { value: 2018, label: 'Working in BPO since', plain: true },
  { value: 6, label: 'Companies on the route' },
  { value: 99, suffix: '%', label: 'Data entry accuracy at MicroSourcing' },
];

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
