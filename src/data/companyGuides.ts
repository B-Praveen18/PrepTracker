/**
 * Built-in guides for companies that commonly hire freshers in India.
 *
 * These describe the usual shape of each company's fresher hiring: the roles, the typical rounds, what they
 * focus on and how to prepare. Test patterns, cut-offs and packages change every hiring season, so the guides
 * deliberately avoid exact section counts and salary figures; the UI always points to the official careers page.
 */
export interface CompanyGuide {
  id: string;
  name: string;
  type: 'service' | 'product';
  /** One-line summary of how they hire freshers. */
  summary: string;
  roles: string[];
  rounds: string[];
  focus: string[];
  tips: string[];
  careersUrl: string;
}

export const COMPANY_GUIDES: readonly CompanyGuide[] = [
  {
    id: 'tcs',
    name: 'TCS',
    type: 'service',
    summary: 'Hires most freshers through the TCS National Qualifier Test (NQT); your score decides which role you are considered for.',
    roles: ['Ninja', 'Digital', 'Prime'],
    rounds: [
      'TCS NQT online test: aptitude (numerical, verbal, reasoning), then advanced aptitude and coding',
      'Technical interview: programming basics, OOP, DBMS, your projects',
      'Managerial and HR interview (often combined)',
    ],
    focus: ['Aptitude speed', 'Basic coding', 'OOP', 'DBMS and SQL', 'Projects', 'Communication'],
    tips: [
      'Strong aptitude scores matter: practise timed quant and reasoning sets.',
      'Coding questions are usually array, string and math based; practise writing full programs, not just functions.',
      'Higher roles (Digital, Prime) need a better coding performance in the advanced section.',
      'Be ready to explain your final-year or main project end to end.',
    ],
    careersUrl: 'https://www.tcs.com/careers',
  },
  {
    id: 'infosys',
    name: 'Infosys',
    type: 'service',
    summary: 'Campus drives and coding contests (such as HackWithInfy) lead to different roles; coding strength decides the higher ones.',
    roles: ['Systems Engineer', 'Digital Specialist Engineer', 'Specialist Programmer'],
    rounds: [
      'Online test: aptitude, logical reasoning, verbal, pseudocode and puzzles',
      'For Specialist Programmer / Digital Specialist Engineer: a harder coding assessment',
      'Technical interview: DSA basics, OOP, DBMS, projects',
      'HR interview',
    ],
    focus: ['Reasoning and puzzles', 'Pseudocode tracing', 'DSA for higher roles', 'OOP', 'DBMS'],
    tips: [
      'Practise pseudocode / output-prediction questions: they are a common part of the test.',
      'For Specialist Programmer, prepare Medium and some Hard DSA (DP, graphs, greedy).',
      'Know one language deeply (Java, Python or C++) and be ready to justify your choices.',
    ],
    careersUrl: 'https://www.infosys.com/careers/',
  },
  {
    id: 'wipro',
    name: 'Wipro',
    type: 'service',
    summary: 'Fresher hiring through the Elite National Talent Hunt (NTH) style assessment, with a higher-tier track for strong performers.',
    roles: ['Project Engineer', 'Higher-tier roles for top performers'],
    rounds: [
      'Online assessment: aptitude, reasoning, verbal, a short written essay, and coding',
      'Technical interview: programming, OOP, DBMS, OS basics, projects',
      'HR interview',
    ],
    focus: ['Aptitude', 'Essay writing', 'Basic coding', 'CS fundamentals', 'Communication'],
    tips: [
      'Practise writing a short, structured essay in English within a time limit.',
      'Coding problems are usually easy to medium; aim to pass all test cases.',
      'Revise OS and DBMS basics for the technical round.',
    ],
    careersUrl: 'https://careers.wipro.com/',
  },
  {
    id: 'hcltech',
    name: 'HCLTech',
    type: 'service',
    summary: 'Campus and off-campus drives for graduate engineer roles, with an online test followed by interviews.',
    roles: ['Graduate Engineer Trainee', 'Software Engineer (fresher)'],
    rounds: [
      'Online test: aptitude, reasoning, verbal and technical MCQs (sometimes coding)',
      'Technical interview: programming, OOP, DBMS, networking basics, projects',
      'HR interview',
    ],
    focus: ['Aptitude', 'Technical MCQs', 'OOP', 'DBMS', 'Computer networks basics'],
    tips: [
      'Technical MCQs often cover C/Java output questions, OS, DBMS and networks: revise all four.',
      'Be clear about your project and the technologies you used.',
    ],
    careersUrl: 'https://careers.hcltech.com/',
  },
  {
    id: 'accenture',
    name: 'Accenture',
    type: 'service',
    summary: 'Hires freshers as associate software engineers through a multi-part online assessment and a single interview.',
    roles: ['Associate Software Engineer', 'Advanced Associate Software Engineer'],
    rounds: [
      'Cognitive and technical assessment: aptitude, reasoning, English, pseudocode, and basics such as networking and cloud',
      'Coding assessment',
      'Communication assessment (spoken English)',
      'Interview: technical and HR together',
    ],
    focus: ['Aptitude', 'Pseudocode', 'Cloud and networking basics', 'Coding', 'Spoken English'],
    tips: [
      'The communication round checks spoken English: practise speaking clearly and reading aloud.',
      'Revise basics of cloud, networking and common office tools; they appear in the technical section.',
      'Practise easy-to-medium coding problems in your strongest language.',
    ],
    careersUrl: 'https://www.accenture.com/in-en/careers',
  },
  {
    id: 'cognizant',
    name: 'Cognizant',
    type: 'service',
    summary: 'Fresher hiring through the GenC family of programmes; harder assessments lead to higher tracks.',
    roles: ['GenC', 'GenC Next', 'GenC Pro', 'GenC Elevate'],
    rounds: [
      'Online assessment: aptitude, reasoning and English; coding for higher tracks',
      'Technical interview: programming, OOP, DBMS, SQL, projects',
      'HR interview',
    ],
    focus: ['Aptitude', 'Coding for higher tracks', 'SQL', 'OOP', 'Projects'],
    tips: [
      'For GenC Next and above, practise medium DSA and SQL queries.',
      'Know your resume thoroughly: interviewers often go deep into one project.',
    ],
    careersUrl: 'https://careers.cognizant.com/india-en/',
  },
  {
    id: 'capgemini',
    name: 'Capgemini',
    type: 'service',
    summary: 'Hires freshers as analysts through game-based and written assessments followed by interviews.',
    roles: ['Analyst', 'Senior Analyst'],
    rounds: [
      'Online assessment: pseudocode, English, game-based aptitude, behavioural questions and a short essay',
      'Technical interview: programming, OOP, DBMS, projects',
      'HR interview',
    ],
    focus: ['Pseudocode', 'Game-based aptitude', 'English and essay', 'OOP', 'DBMS'],
    tips: [
      'Game-based aptitude tests reward speed and pattern spotting: try practice games beforehand.',
      'Practise pseudocode tracing and short essays.',
    ],
    careersUrl: 'https://www.capgemini.com/in-en/careers/',
  },
  {
    id: 'techmahindra',
    name: 'Tech Mahindra',
    type: 'service',
    summary: 'Campus drives with an aptitude-heavy test, written English and psychometric questions, then interviews.',
    roles: ['Associate Software Engineer'],
    rounds: [
      'Online test: aptitude, reasoning, verbal, technical basics, essay and psychometric questions',
      'Technical interview',
      'HR interview',
    ],
    focus: ['Aptitude', 'English writing', 'CS fundamentals', 'Communication'],
    tips: [
      'Answer psychometric questions honestly and consistently.',
      'Revise CS fundamentals (OOP, DBMS, OS, networks) for the technical round.',
    ],
    careersUrl: 'https://careers.techmahindra.com/',
  },
  {
    id: 'ltimindtree',
    name: 'LTIMindtree',
    type: 'service',
    summary: 'Fresher hiring through an online test with aptitude and coding, followed by technical and HR interviews.',
    roles: ['Graduate Engineer Trainee'],
    rounds: [
      'Online test: aptitude, reasoning, verbal and coding',
      'Technical interview: programming, OOP, DBMS, projects',
      'HR interview',
    ],
    focus: ['Aptitude', 'Coding', 'OOP', 'DBMS', 'Projects'],
    tips: ['Practise easy-to-medium coding problems and SQL basics.', 'Prepare a crisp explanation of your main project.'],
    careersUrl: 'https://www.ltimindtree.com/careers/',
  },
  {
    id: 'zoho',
    name: 'Zoho',
    type: 'product',
    summary: 'Known for a coding-heavy process that tests problem solving and building working programs, not just theory.',
    roles: ['Member Technical Staff', 'Software Developer'],
    rounds: [
      'Written test: aptitude and programming (output prediction, often in C)',
      'Basic programming round: write working programs for given problems',
      'Advanced programming round: build a small application or system (for example a booking or management system)',
      'Technical interviews',
      'HR interview',
    ],
    focus: ['Strong programming logic', 'C and Java basics', 'OOP design', 'DSA (arrays, strings, patterns)', 'Building small apps'],
    tips: [
      'Practise output-prediction questions in C: pointers, loops and operators.',
      'Build small console applications end to end (railway booking, library, ATM) using classes and clean code.',
      'They value skill and logic heavily, so practise writing complete programs without an IDE.',
    ],
    careersUrl: 'https://www.zoho.com/careers/',
  },
  {
    id: 'freshworks',
    name: 'Freshworks',
    type: 'product',
    summary: 'Product company hiring through coding assessments and technical interviews focused on DSA and fundamentals.',
    roles: ['Software Engineer (fresher)'],
    rounds: ['Online coding assessment', 'Technical interviews: DSA, problem solving, CS fundamentals', 'Hiring manager / HR interview'],
    focus: ['DSA', 'Problem solving', 'OOP', 'DBMS', 'Projects'],
    tips: ['Practise Medium DSA problems under time limits.', 'Be ready to discuss design choices in your projects.'],
    careersUrl: 'https://www.freshworks.com/company/careers/',
  },
  {
    id: 'amazon',
    name: 'Amazon',
    type: 'product',
    summary: 'SDE hiring through an online assessment and several interviews that mix DSA with questions based on its Leadership Principles.',
    roles: ['SDE intern', 'SDE 1 (new graduate)'],
    rounds: [
      'Online assessment: DSA coding problems plus a work-style survey',
      'Technical interviews: DSA (arrays, trees, graphs, DP) and problem solving',
      'Behavioural questions on the Leadership Principles in each interview',
    ],
    focus: ['Medium-Hard DSA', 'Clean code and complexity analysis', 'Leadership Principles stories', 'Basic design'],
    tips: [
      'Prepare 6-8 stories in STAR format mapped to the Leadership Principles.',
      'Practise explaining your approach out loud and analysing time and space complexity.',
      'Cover trees, graphs, heaps and DP at Medium level and above.',
    ],
    careersUrl: 'https://www.amazon.jobs/',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    type: 'product',
    summary: 'Campus hiring through a coding assessment and several technical interviews focused on problem solving.',
    roles: ['Software Engineer intern', 'Software Engineer (new graduate)'],
    rounds: [
      'Online coding assessment',
      'Technical interviews: DSA, problem solving, sometimes basic design',
      'Final round with a senior engineer or manager',
    ],
    focus: ['Medium-Hard DSA', 'Problem solving', 'OOP and design basics', 'CS fundamentals'],
    tips: [
      'Think aloud and test your code with edge cases during interviews.',
      'Practise linked lists, trees, graphs and DP; be ready for follow-up variations.',
    ],
    careersUrl: 'https://careers.microsoft.com/',
  },
];

/** Finds the guide for a tracked company by name (case-insensitive, ignores spaces and punctuation). */
export function findGuide(companyName: string): CompanyGuide | undefined {
  const key = companyName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (key.length < 3) return undefined;
  return COMPANY_GUIDES.find((g) => {
    const gk = g.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    return key === gk || key.startsWith(gk) || gk.startsWith(key) || (g.id === 'hcltech' && key.startsWith('hcl'));
  });
}
