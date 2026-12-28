const dotenv = require('dotenv');
const Course = require('./models/Course');
const connectDB = require('./config/db');

dotenv.config();

const SCHOOL_STREAMS = [
  'General (Class 1-10)',
  'Science (PCM)',
  'Science (PCB)',
  'Science (PCMB)',
  'Commerce',
  'Arts / Humanities'
];

const catalog = [
  // ===================== SCHOOL BOARDS (Classes 1-12) =====================
  { name: 'CBSE', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Central Board of Secondary Education (Classes 1–12)' },
  { name: 'ICSE / ISC', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Council for the Indian School Certificate Examinations' },
  { name: 'UP Board (UPMSP)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Uttar Pradesh Madhyamik Shiksha Parishad' },
  { name: 'Maharashtra Board', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'MSBSHSE SSC & HSC' },
  { name: 'Bihar Board (BSEB)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Bihar School Examination Board' },
  { name: 'Rajasthan Board (RBSE)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Board of Secondary Education Rajasthan' },
  { name: 'MP Board (MPBSE)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Madhya Pradesh Board of Secondary Education' },
  { name: 'Tamil Nadu Board', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'TN State Board (Samacheer Kalvi)' },
  { name: 'Karnataka Board (KSEAB)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Karnataka SSLC & PUC' },
  { name: 'West Bengal Board', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'WBBSE & WBCHSE' },
  { name: 'Gujarat Board (GSEB)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Gujarat Secondary & Higher Secondary Education Board' },
  { name: 'Kerala Board (KBPE)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Kerala SSLC & Higher Secondary (DHSE)' },
  { name: 'Haryana Board (HBSE)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Board of School Education Haryana' },
  { name: 'Punjab Board (PSEB)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Punjab School Education Board' },
  { name: 'NIOS', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'National Institute of Open Schooling' },
  { name: 'IB (International Baccalaureate)', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'IB PYP, MYP & Diploma Programme' },
  { name: 'Cambridge IGCSE', category: 'school', stream: 'School Boards', levelLabel: 'Class', durationYears: 12, maxSemesters: 12, branches: SCHOOL_STREAMS, description: 'Cambridge International Examinations' },

  // ===================== ENGINEERING & TECHNOLOGY =====================
  { name: 'B.Tech', category: 'college', stream: 'Engineering & Technology', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['CSE', 'IT', 'AI & ML', 'Data Science', 'ECE', 'Electrical', 'Mechanical', 'Civil', 'Chemical', 'Biotechnology', 'Aerospace', 'Automobile'] },
  { name: 'B.E.', category: 'college', stream: 'Engineering & Technology', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['CSE', 'IT', 'ECE', 'Electrical', 'Mechanical', 'Civil', 'Instrumentation'] },
  { name: 'M.Tech', category: 'college', stream: 'Engineering & Technology', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['CSE', 'AI & Data Science', 'VLSI', 'Power Systems', 'Structural', 'Thermal', 'Cybersecurity'] },
  { name: 'Diploma / Polytechnic', category: 'college', stream: 'Engineering & Technology', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['Computer Science', 'Mechanical', 'Civil', 'Electrical', 'Electronics', 'Automobile'] },

  // ===================== COMPUTER APPLICATIONS & IT =====================
  { name: 'BCA', category: 'college', stream: 'Computer Applications & IT', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['General', 'AI & ML', 'Data Science', 'Cybersecurity', 'Cloud Computing', 'Web Development'] },
  { name: 'MCA', category: 'college', stream: 'Computer Applications & IT', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['General', 'AI & Data Science', 'Cloud & DevOps', 'Cybersecurity'] },
  { name: 'B.Sc Computer Science / IT', category: 'college', stream: 'Computer Applications & IT', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['Computer Science', 'Information Technology', 'Data Science', 'Cybersecurity'] },
  { name: 'M.Sc Computer Science / IT', category: 'college', stream: 'Computer Applications & IT', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Computer Science', 'Information Technology', 'Artificial Intelligence'] },

  // ===================== SCIENCE =====================
  { name: 'B.Sc', category: 'college', stream: 'Science', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Botany', 'Zoology', 'Microbiology', 'Biotechnology', 'Environmental Science', 'Statistics', 'Forensic Science'] },
  { name: 'M.Sc', category: 'college', stream: 'Science', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Physics', 'Chemistry', 'Mathematics', 'Biotechnology', 'Microbiology', 'Botany', 'Zoology', 'Statistics'] },

  // ===================== COMMERCE & FINANCE =====================
  { name: 'B.Com', category: 'college', stream: 'Commerce & Finance', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['General', 'Honours', 'Accounting & Finance', 'Banking & Insurance', 'Taxation', 'E-Commerce'] },
  { name: 'M.Com', category: 'college', stream: 'Commerce & Finance', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Accounting', 'Finance', 'Banking', 'Business Economics', 'International Business'] },
  { name: 'CA (Chartered Accountancy)', category: 'college', stream: 'Commerce & Finance', levelLabel: 'Stage', durationYears: 3, maxSemesters: 3, branches: ['Foundation', 'Intermediate', 'Final'] },
  { name: 'CS (Company Secretary)', category: 'college', stream: 'Commerce & Finance', levelLabel: 'Stage', durationYears: 3, maxSemesters: 3, branches: ['CSEET', 'Executive', 'Professional'] },
  { name: 'CMA (Cost & Management)', category: 'college', stream: 'Commerce & Finance', levelLabel: 'Stage', durationYears: 3, maxSemesters: 3, branches: ['Foundation', 'Intermediate', 'Final'] },

  // ===================== MANAGEMENT =====================
  { name: 'BBA', category: 'college', stream: 'Management', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['General', 'Finance', 'Marketing', 'HR', 'International Business', 'Business Analytics', 'Digital Marketing'] },
  { name: 'MBA', category: 'college', stream: 'Management', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Finance', 'Marketing', 'HR', 'Operations', 'IT & Systems', 'Business Analytics', 'International Business', 'Healthcare Management'] },
  { name: 'PGDM', category: 'college', stream: 'Management', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Finance', 'Marketing', 'HR', 'Analytics', 'Supply Chain'] },

  // ===================== ARTS & HUMANITIES =====================
  { name: 'B.A.', category: 'college', stream: 'Arts & Humanities', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['English', 'Hindi', 'History', 'Political Science', 'Economics', 'Sociology', 'Psychology', 'Geography', 'Philosophy', 'Public Administration'] },
  { name: 'M.A.', category: 'college', stream: 'Arts & Humanities', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['English', 'Hindi', 'History', 'Political Science', 'Economics', 'Sociology', 'Psychology', 'Geography'] },

  // ===================== MEDICAL & HEALTHCARE =====================
  { name: 'MBBS', category: 'college', stream: 'Medical & Healthcare', levelLabel: 'Year', durationYears: 5, maxSemesters: 5, branches: ['General Medicine'] },
  { name: 'BDS', category: 'college', stream: 'Medical & Healthcare', levelLabel: 'Year', durationYears: 4, maxSemesters: 4, branches: ['Dental Surgery'] },
  { name: 'B.Sc Nursing', category: 'college', stream: 'Medical & Healthcare', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['General Nursing'] },
  { name: 'BPT (Physiotherapy)', category: 'college', stream: 'Medical & Healthcare', levelLabel: 'Year', durationYears: 4, maxSemesters: 4, branches: ['Physiotherapy'] },
  { name: 'Paramedical / Allied Health', category: 'college', stream: 'Medical & Healthcare', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['BMLT', 'Radiology', 'Optometry', 'Operation Theatre'] },

  // ===================== PHARMACY =====================
  { name: 'D.Pharm', category: 'college', stream: 'Pharmacy', levelLabel: 'Year', durationYears: 2, maxSemesters: 2, branches: ['General'] },
  { name: 'B.Pharm', category: 'college', stream: 'Pharmacy', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['General', 'Pharmaceutics', 'Pharmacology'] },
  { name: 'M.Pharm', category: 'college', stream: 'Pharmacy', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Pharmaceutics', 'Pharmacology', 'Pharmaceutical Chemistry', 'Quality Assurance'] },

  // ===================== LAW =====================
  { name: 'LLB', category: 'college', stream: 'Law', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['General', 'Corporate Law', 'Criminal Law', 'Constitutional Law'] },
  { name: 'BA LLB (Integrated)', category: 'college', stream: 'Law', levelLabel: 'Semester', durationYears: 5, maxSemesters: 10, branches: ['Integrated Law'] },
  { name: 'LLM', category: 'college', stream: 'Law', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Constitutional Law', 'Corporate Law', 'Criminal Law', 'IPR'] },

  // ===================== EDUCATION =====================
  { name: 'D.El.Ed', category: 'college', stream: 'Education', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Elementary Education'] },
  { name: 'B.Ed', category: 'college', stream: 'Education', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['General', 'Science', 'Commerce', 'Arts'] },
  { name: 'M.Ed', category: 'college', stream: 'Education', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['General'] },

  // ===================== ARCHITECTURE, AGRICULTURE, HOSPITALITY, MEDIA =====================
  { name: 'B.Arch', category: 'college', stream: 'Architecture & Design', levelLabel: 'Semester', durationYears: 5, maxSemesters: 10, branches: ['Architecture'] },
  { name: 'B.Des', category: 'college', stream: 'Architecture & Design', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['Fashion Design', 'UI/UX Design', 'Graphic Design', 'Interior Design', 'Product Design'] },
  { name: 'B.Sc Agriculture', category: 'college', stream: 'Agriculture', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['General Agriculture', 'Horticulture', 'Agronomy'] },
  { name: 'M.Sc Agriculture', category: 'college', stream: 'Agriculture', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Agronomy', 'Genetics & Plant Breeding', 'Soil Science'] },
  { name: 'BHM (Hotel Management)', category: 'college', stream: 'Hospitality & Tourism', levelLabel: 'Semester', durationYears: 4, maxSemesters: 8, branches: ['Hotel Management', 'Culinary Arts', 'Tourism'] },
  { name: 'BJMC', category: 'college', stream: 'Media & Journalism', levelLabel: 'Semester', durationYears: 3, maxSemesters: 6, branches: ['Journalism', 'Mass Communication', 'Digital Media', 'Advertising & PR'] },
  { name: 'MJMC', category: 'college', stream: 'Media & Journalism', levelLabel: 'Semester', durationYears: 2, maxSemesters: 4, branches: ['Journalism', 'Broadcast Media', 'Public Relations'] },

  // ===================== COMPETITIVE & ENTRANCE EXAMS =====================
  { name: 'JEE Main & Advanced', category: 'competitive', stream: 'Engineering Entrance', levelLabel: 'Stage', durationYears: 2, maxSemesters: 2, branches: ['Physics', 'Chemistry', 'Mathematics'] },
  { name: 'NEET UG', category: 'competitive', stream: 'Medical Entrance', levelLabel: 'Stage', durationYears: 2, maxSemesters: 2, branches: ['Physics', 'Chemistry', 'Biology'] },
  { name: 'CUET UG / PG', category: 'competitive', stream: 'University Entrance', levelLabel: 'Stage', durationYears: 1, maxSemesters: 1, branches: ['General Test', 'Science Domain', 'Commerce Domain', 'Humanities Domain'] },
  { name: 'GATE', category: 'competitive', stream: 'Engineering Entrance', levelLabel: 'Stage', durationYears: 1, maxSemesters: 1, branches: ['CS & IT', 'DA', 'ECE', 'EE', 'ME', 'CE'] },
  { name: 'CAT / MBA Entrance', category: 'competitive', stream: 'Management Entrance', levelLabel: 'Stage', durationYears: 1, maxSemesters: 1, branches: ['VARC', 'DILR', 'Quantitative Aptitude'] },
  { name: 'UPSC CSE', category: 'competitive', stream: 'Government Exams', levelLabel: 'Stage', durationYears: 3, maxSemesters: 3, branches: ['Prelims', 'Mains (GS)', 'Optional Subjects', 'Interview'] },
  { name: 'SSC CGL / CHSL', category: 'competitive', stream: 'Government Exams', levelLabel: 'Stage', durationYears: 2, maxSemesters: 2, branches: ['Tier 1', 'Tier 2', 'General Awareness', 'Quant & Reasoning'] },
  { name: 'Banking (IBPS / SBI)', category: 'competitive', stream: 'Government Exams', levelLabel: 'Stage', durationYears: 2, maxSemesters: 2, branches: ['Prelims', 'Mains', 'Quantitative Aptitude', 'Reasoning', 'English', 'Banking Awareness'] }
];

const seedData = async () => {
  try {
    await connectDB();
    const ops = catalog.map((item) => ({
      updateOne: {
        filter: { name: item.name },
        update: { $set: item },
        upsert: true
      }
    }));
    const result = await Course.bulkWrite(ops);
    console.log(`Catalog synced: ${result.upsertedCount} added, ${result.modifiedCount} updated (${catalog.length} total).`);
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

seedData();
