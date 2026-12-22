// Starter content for the Career Counselling module that is NOT part of the Career Counselling India reference
// project (which has no questionnaire and no resource list). Administrators can edit, unpublish or delete all of it.

/**
 * Interest explorer: an informal self-reflection questionnaire. Each option adds points to one or more career areas
 * (category ids from referenceData.js). It is not a validated psychometric test, and the app says so wherever it is shown.
 */
export const STARTER_QUESTIONS = [
  ['Which school activity do you enjoy the most?', [
    ['Solving maths problems or puzzles', { engineering: 2, science: 1, commerce: 1 }],
    ['Doing experiments in the science lab', { science: 2, medical: 1, agriculture: 1 }],
    ['Debates, elocution or writing essays', { law: 2, humanities: 2 }],
    ['Drawing, crafts or decorating for events', { design: 3 }],
    ['Sports, NCC or scouts', { defence: 3, education: 1 }],
  ]],
  ['Which subject would you choose to study more of?', [
    ['Mathematics / Computer Science', { engineering: 2, science: 1, commerce: 1 }],
    ['Biology', { medical: 3, agriculture: 1, science: 1 }],
    ['Accountancy / Economics / Business Studies', { commerce: 3, management: 1 }],
    ['History / Political Science / Languages', { humanities: 2, law: 2 }],
    ['Art / Music', { design: 2, humanities: 1 }],
  ]],
  ['On a free afternoon you would rather…', [
    ['Build, fix or take apart a gadget', { engineering: 2, skills: 2 }],
    ['Read about the human body, animals or plants', { medical: 2, science: 1, agriculture: 1 }],
    ['Plan a small business or sell something', { management: 2, commerce: 2 }],
    ['Watch the news and discuss what is happening', { humanities: 2, law: 1 }],
    ['Cook for or host friends and family', { hospitality: 3 }],
  ]],
  ['Which of these problems would you most like to help solve?', [
    ['People who cannot get medical care', { medical: 3 }],
    ['Farmers losing crops to bad weather', { agriculture: 3, science: 1 }],
    ['People who cannot get justice', { law: 3 }],
    ['Children who do not get a good education', { education: 3, humanities: 1 }],
    ['Slow or unsafe technology and infrastructure', { engineering: 3 }],
  ]],
  ['Which working day sounds best to you?', [
    ['In a hospital or clinic with patients', { medical: 3 }],
    ['In an office, working with numbers and reports', { commerce: 2, management: 1 }],
    ['In a studio, creating designs and layouts', { design: 3 }],
    ['Outdoors or in the field, on the move', { defence: 2, agriculture: 1, hospitality: 1 }],
    ['In a laboratory, testing ideas', { science: 3 }],
  ]],
  ['How do you prefer to learn?', [
    ['By doing it with my hands', { skills: 3, engineering: 1 }],
    ['By reading and thinking it through', { science: 1, humanities: 2, law: 1 }],
    ['By talking it over with people', { education: 2, management: 1, hospitality: 1 }],
    ['By making something visual', { design: 2 }],
  ]],
  ['Which role do you usually take in a group project?', [
    ['The leader who divides the work', { management: 2, defence: 1 }],
    ['The one who does the calculations and checks', { commerce: 2, engineering: 1 }],
    ['The one who explains it to everyone', { education: 2, humanities: 1 }],
    ['The one who makes it look good', { design: 2 }],
    ['The one who researches the facts', { science: 1, law: 1, humanities: 1 }],
  ]],
  ['Which of these would make you proudest?', [
    ['Saving someone\'s life', { medical: 3, defence: 1 }],
    ['Designing a building or a product people love', { design: 2, engineering: 1 }],
    ['Winning a case in court', { law: 3 }],
    ['Starting a successful company', { management: 3, commerce: 1 }],
    ['Discovering something new', { science: 3 }],
  ]],
  ['How do you feel about long years of study?', [
    ['Happy to study 5+ years for the right career', { medical: 2, science: 1, law: 1 }],
    ['I want a degree in 3–4 years', { commerce: 1, engineering: 1, humanities: 1, management: 1 }],
    ['I would like to start earning soon with a job-ready skill', { skills: 3, hospitality: 1 }],
    ['Not sure yet', {}],
  ]],
  ['Which of these places would you like to work in?', [
    ['A hotel, airline or resort', { hospitality: 3 }],
    ['A farm, forest or research station', { agriculture: 3 }],
    ['The armed forces', { defence: 3 }],
    ['A school or university', { education: 3 }],
    ['A factory, workshop or construction site', { skills: 2, engineering: 2 }],
  ]],
  ['What do friends usually come to you for?', [
    ['Help with maths or computers', { engineering: 2, commerce: 1 }],
    ['Advice when they are unwell or upset', { medical: 1, humanities: 1, education: 1 }],
    ['Settling an argument fairly', { law: 2 }],
    ['Ideas for a poster, outfit or room', { design: 2 }],
    ['Organising a trip or an event', { hospitality: 2, management: 1 }],
  ]],
  ['Which statement sounds most like you?', [
    ['I like rules, order and accuracy', { commerce: 2, law: 1 }],
    ['I like discipline and physical challenge', { defence: 3 }],
    ['I like asking "why?" about everything', { science: 2, humanities: 1 }],
    ['I like helping people learn', { education: 3 }],
    ['I like making things work better', { engineering: 2, skills: 1 }],
  ]],
];

/** Official portals and regulators students commonly need. Links are to the official sites. */
export const STARTER_RESOURCES = [
  ['National Testing Agency (NTA)', 'https://nta.ac.in', 'Conducts JEE Main, NEET-UG, CUET-UG, UGC NET and other national entrance exams.', 'Entrance exams', null],
  ['JoSAA counselling', 'https://josaa.nic.in', 'Joint seat allocation for IITs, NITs, IIITs and other government-funded technical institutes.', 'Admissions & counselling', 'engineering'],
  ['Medical Counselling Committee (MCC)', 'https://mcc.nic.in', 'All-India quota counselling for MBBS, BDS and medical PG seats.', 'Admissions & counselling', 'medical'],
  ['National Scholarship Portal', 'https://scholarships.gov.in', 'One place to apply for central and state government scholarships.', 'Scholarships', null],
  ['National Career Service', 'https://www.ncs.gov.in', 'Government of India portal for career guidance, jobs and skill courses.', 'Career guidance', null],
  ['SWAYAM', 'https://swayam.gov.in', 'Free online courses from Indian universities and institutes.', 'Free learning', null],
  ['NIOS', 'https://www.nios.ac.in', 'National Institute of Open Schooling: Class 10 and 12 through open schooling.', 'School education', 'school'],
  ['University Grants Commission (UGC)', 'https://www.ugc.gov.in', 'Regulator for universities; check that a university is recognised.', 'Regulators', null],
  ['AICTE', 'https://www.aicte-india.org', 'Approves engineering, management, pharmacy and other technical institutes.', 'Regulators', 'engineering'],
  ['National Medical Commission (NMC)', 'https://www.nmc.org.in', 'Regulator for medical education; list of approved medical colleges.', 'Regulators', 'medical'],
  ['Bar Council of India', 'https://www.barcouncilofindia.org', 'Regulator for legal education and approved law colleges.', 'Regulators', 'law'],
  ['ICAI', 'https://www.icai.org', 'The Institute of Chartered Accountants of India: CA registration and exams.', 'Professional bodies', 'commerce'],
];
