/**
 * Raw seed data for Multi-Stakeholder Academic Intelligence Platform
 * References: LeetCode, GeeksforGeeks, real company hiring patterns, DST/SERB/IBM grants, arXiv/ML research
 */

// ============ COMPANIES (real names, typical hiring patterns & packages) ============
const companyData = [
  {
    name: 'Google',
    industry: 'Technology',
    website: 'https://careers.google.com',
    location: 'Hyderabad',
    description: 'Software engineering roles with focus on algorithms, system design, and distributed systems.',
    contactPerson: { name: 'Campus Recruiter', email: 'campus@google.com', phone: '+911234567001', designation: 'University Programs' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics'],
      typicalCGPA: 8.0,
      commonSkills: ['Algorithms', 'Data Structures', 'System Design', 'Dynamic Programming', 'Trees', 'Graphs'],
      interviewProcess: [
        { round: 'Online Assessment', description: '2 coding problems (LeetCode medium/hard), 90 mins', duration: 90 },
        { round: 'Technical Round 1', description: 'DSA + problem solving (arrays, trees, graphs)', duration: 45 },
        { round: 'Technical Round 2', description: 'System design or deeper DSA', duration: 45 },
        { round: 'HR Round', description: 'Behavioural and fit', duration: 30 },
      ],
    },
    salaryRange: { min: 2500000, max: 4000000, currency: 'INR' },
  },
  {
    name: 'Microsoft',
    industry: 'Technology',
    website: 'https://careers.microsoft.com',
    location: 'Bangalore',
    description: 'SDE roles; OA typically has 2–3 coding questions (LeetCode style).',
    contactPerson: { name: 'HR Manager', email: 'university@microsoft.com', phone: '+911234567002', designation: 'University Recruiting' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology'],
      typicalCGPA: 7.5,
      commonSkills: ['Programming', 'Data Structures', 'Algorithms', 'System Design', 'OOP'],
      interviewProcess: [
        { round: 'Online Coding', description: 'Aptitude + 2 coding (LeetCode medium)', duration: 90 },
        { round: 'Technical', description: 'Coding + problem solving', duration: 60 },
        { round: 'Technical', description: 'System design or coding', duration: 60 },
        { round: 'HR', description: 'Final round', duration: 30 },
      ],
    },
    salaryRange: { min: 2000000, max: 3200000, currency: 'INR' },
  },
  {
    name: 'Amazon',
    industry: 'Technology',
    website: 'https://www.amazon.jobs',
    location: 'Bangalore',
    description: 'SDE roles; Bar Raiser round, focus on leadership principles and DSA.',
    contactPerson: { name: 'Talent Acquisition', email: 'campus@amazon.com', phone: '+911234567003', designation: 'Campus TA' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics'],
      typicalCGPA: 7.0,
      commonSkills: ['Problem Solving', 'Data Structures', 'Algorithms', 'System Design', 'Leadership Principles'],
      interviewProcess: [
        { round: 'Online Assessment', description: 'Debugging + 2 coding (LeetCode)', duration: 90 },
        { round: 'Technical Interview', description: 'DSA + problem solving', duration: 60 },
        { round: 'Bar Raiser', description: 'High bar technical/behavioural', duration: 60 },
      ],
    },
    salaryRange: { min: 1800000, max: 3000000, currency: 'INR' },
  },
  {
    name: 'Meta (Facebook)',
    industry: 'Technology',
    website: 'https://www.meta.com/careers',
    location: 'Remote / Bangalore',
    description: 'Software engineering; heavy on DSA and system design.',
    contactPerson: { name: 'University Recruiter', email: 'university@meta.com', phone: '+911234567004', designation: 'University Programs' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology'],
      typicalCGPA: 8.0,
      commonSkills: ['Algorithms', 'Data Structures', 'System Design', 'Concurrency', 'C++/Python'],
      interviewProcess: [
        { round: 'Phone Screen', description: '1–2 coding (LeetCode medium)', duration: 45 },
        { round: 'Virtual Onsite', description: '2 coding + 1 system design', duration: 180 },
        { round: 'Behavioural', description: 'Past experience and fit', duration: 45 },
      ],
    },
    salaryRange: { min: 2800000, max: 4200000, currency: 'INR' },
  },
  {
    name: 'Apple',
    industry: 'Technology',
    website: 'https://www.apple.com/careers',
    location: 'Hyderabad',
    description: 'Software and hardware engineering roles.',
    contactPerson: { name: 'Campus Lead', email: 'campus@apple.com', phone: '+911234567005', designation: 'Campus Recruiting' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics'],
      typicalCGPA: 7.5,
      commonSkills: ['C/C++', 'Data Structures', 'Algorithms', 'OS', 'Networking'],
      interviewProcess: [
        { round: 'Technical Phone', description: 'Coding + CS fundamentals', duration: 45 },
        { round: 'Onsite Technical', description: 'Coding + design', duration: 120 },
        { round: 'HR', description: 'Fit and values', duration: 30 },
      ],
    },
    salaryRange: { min: 2200000, max: 3500000, currency: 'INR' },
  },
  {
    name: 'Goldman Sachs',
    industry: 'Financial Services',
    website: 'https://www.goldmansachs.com/careers',
    location: 'Bangalore',
    description: 'Engineering roles in strats, platform, and core engineering.',
    contactPerson: { name: 'Campus Recruiter', email: 'campus@gs.com', phone: '+911234567006', designation: 'Campus Hiring' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical'],
      typicalCGPA: 7.5,
      commonSkills: ['Data Structures', 'Algorithms', 'Problem Solving', 'Mathematics', 'Java/C++'],
      interviewProcess: [
        { round: 'Aptitude + Coding', description: 'Quant + 2 coding (HackerRank/LeetCode)', duration: 90 },
        { round: 'Technical', description: 'DSA + CS fundamentals', duration: 60 },
        { round: 'Superday', description: 'Multiple technical + HR', duration: 180 },
      ],
    },
    salaryRange: { min: 1800000, max: 2800000, currency: 'INR' },
  },
  {
    name: 'Adobe',
    industry: 'Technology',
    website: 'https://careers.adobe.com',
    location: 'Noida',
    description: 'Product and experience cloud engineering.',
    contactPerson: { name: 'HR', email: 'university@adobe.com', phone: '+911234567007', designation: 'University Recruiting' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology'],
      typicalCGPA: 7.5,
      commonSkills: ['Data Structures', 'Algorithms', 'OOP', 'DBMS', 'Networking'],
      interviewProcess: [
        { round: 'Online Test', description: 'Coding (LeetCode style)', duration: 90 },
        { round: 'Technical', description: '2 coding rounds', duration: 120 },
        { round: 'HR', description: 'Final', duration: 30 },
      ],
    },
    salaryRange: { min: 1600000, max: 2600000, currency: 'INR' },
  },
  {
    name: 'Flipkart',
    industry: 'E-commerce',
    website: 'https://www.flipkartcareers.com',
    location: 'Bangalore',
    description: 'SDE roles in e-commerce and supply chain tech.',
    contactPerson: { name: 'Campus Team', email: 'campus@flipkart.com', phone: '+911234567008', designation: 'Campus Hiring' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics'],
      typicalCGPA: 7.0,
      commonSkills: ['DSA', 'System Design', 'DBMS', 'Java/Python', 'Problem Solving'],
      interviewProcess: [
        { round: 'Online Assessment', description: 'Coding (2–3 problems)', duration: 90 },
        { round: 'Technical', description: 'DSA + problem solving', duration: 60 },
        { round: 'Technical', description: 'System design or coding', duration: 60 },
        { round: 'HR', description: 'Final', duration: 30 },
      ],
    },
    salaryRange: { min: 1500000, max: 2800000, currency: 'INR' },
  },
  {
    name: 'TCS',
    industry: 'IT Services',
    website: 'https://www.tcs.com/careers',
    location: 'Pan India',
    description: 'Mass recruiter; aptitude and basic programming.',
    contactPerson: { name: 'HR Executive', email: 'campus@tcs.com', phone: '+911234567009', designation: 'HR' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'],
      typicalCGPA: 6.5,
      commonSkills: ['Programming', 'Aptitude', 'Verbal', 'Communication'],
      interviewProcess: [
        { round: 'Aptitude', description: 'Quant, verbal, reasoning', duration: 90 },
        { round: 'Technical', description: 'Basic programming (C/Java)', duration: 30 },
        { round: 'HR', description: 'Final', duration: 20 },
      ],
    },
    salaryRange: { min: 360000, max: 450000, currency: 'INR' },
  },
  {
    name: 'Infosys',
    industry: 'IT Services',
    website: 'https://www.infosys.com/careers',
    location: 'Bangalore',
    description: 'Campus hiring; aptitude and coding test.',
    contactPerson: { name: 'Campus Recruiter', email: 'campus@infosys.com', phone: '+911234567010', designation: 'Campus' },
    hiringPatterns: {
      preferredBranches: ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical'],
      typicalCGPA: 6.5,
      commonSkills: ['Programming', 'Problem Solving', 'Aptitude'],
      interviewProcess: [
        { round: 'Aptitude Test', description: 'Quant + verbal + reasoning', duration: 95 },
        { round: 'Technical Interview', description: 'Coding + concepts', duration: 30 },
        { round: 'HR Interview', description: 'Final', duration: 20 },
      ],
    },
    salaryRange: { min: 380000, max: 500000, currency: 'INR' },
  },
];

// ============ SKILLS (LeetCode / DSA / industry-relevant, with resources) ============
const skillData = [
  // DSA (LeetCode-style)
  { name: 'Arrays', category: 'technical', subcategory: 'dsa', industryDemand: 98, trending: true, description: 'Array manipulation, two pointers, sliding window', learningResources: [{ type: 'tutorial', title: 'LeetCode Array Explore', url: 'https://leetcode.com/explore/learn/card/array-and-string/', platform: 'LeetCode', difficulty: 'beginner' }, { type: 'tutorial', title: 'GFG Arrays', url: 'https://www.geeksforgeeks.org/array-data-structure/', platform: 'GeeksforGeeks', difficulty: 'beginner' }] },
  { name: 'Strings', category: 'technical', subcategory: 'dsa', industryDemand: 92, trending: true, description: 'String algorithms, pattern matching', learningResources: [{ type: 'tutorial', title: 'LeetCode String Explore', url: 'https://leetcode.com/explore/learn/card/array-and-string/', platform: 'LeetCode', difficulty: 'beginner' }] },
  { name: 'Hash Tables', category: 'technical', subcategory: 'dsa', industryDemand: 95, trending: true, description: 'Hashing, HashMaps, HashSets', learningResources: [{ type: 'tutorial', title: 'LeetCode Hash Table', url: 'https://leetcode.com/tag/hash-table/', platform: 'LeetCode', difficulty: 'intermediate' }] },
  { name: 'Linked List', category: 'technical', subcategory: 'dsa', industryDemand: 88, trending: true, description: 'Singly/doubly linked lists, fast-slow pointer', learningResources: [{ type: 'tutorial', title: 'LeetCode Linked List', url: 'https://leetcode.com/tag/linked-list/', platform: 'LeetCode', difficulty: 'intermediate' }] },
  { name: 'Stacks & Queues', category: 'technical', subcategory: 'dsa', industryDemand: 85, trending: false, description: 'Stack, queue, deque, monotonic stack', learningResources: [{ type: 'tutorial', title: 'LeetCode Stack', url: 'https://leetcode.com/tag/stack/', platform: 'LeetCode', difficulty: 'intermediate' }] },
  { name: 'Trees', category: 'technical', subcategory: 'dsa', industryDemand: 96, trending: true, description: 'BST, BT, traversals, LCA', learningResources: [{ type: 'tutorial', title: 'LeetCode Tree', url: 'https://leetcode.com/tag/tree/', platform: 'LeetCode', difficulty: 'intermediate' }, { type: 'tutorial', title: 'Binary Trees - takeUforward', url: 'https://takeuforward.org/binary-trees/', platform: 'YouTube', difficulty: 'intermediate' }] },
  { name: 'Graphs', category: 'technical', subcategory: 'dsa', industryDemand: 90, trending: true, description: 'BFS, DFS, shortest path, topological sort', learningResources: [{ type: 'tutorial', title: 'LeetCode Graph', url: 'https://leetcode.com/tag/graph/', platform: 'LeetCode', difficulty: 'intermediate' }] },
  { name: 'Dynamic Programming', category: 'technical', subcategory: 'dsa', industryDemand: 94, trending: true, description: '1D/2D DP, memoization, LCS, LIS', learningResources: [{ type: 'tutorial', title: 'DP - takeUforward', url: 'https://takeuforward.org/dynamic-programming/', platform: 'YouTube', difficulty: 'advanced' }, { type: 'tutorial', title: 'LeetCode DP', url: 'https://leetcode.com/tag/dynamic-programming/', platform: 'LeetCode', difficulty: 'advanced' }] },
  { name: 'Binary Search', category: 'technical', subcategory: 'dsa', industryDemand: 90, trending: true, description: 'Classic BS, search space, lower/upper bound', learningResources: [{ type: 'tutorial', title: 'LeetCode Binary Search', url: 'https://leetcode.com/tag/binary-search/', platform: 'LeetCode', difficulty: 'intermediate' }] },
  { name: 'Recursion & Backtracking', category: 'technical', subcategory: 'dsa', industryDemand: 82, trending: false, description: 'Recursion, backtracking, subsets/permutations', learningResources: [{ type: 'tutorial', title: 'LeetCode Backtracking', url: 'https://leetcode.com/tag/backtracking/', platform: 'LeetCode', difficulty: 'intermediate' }] },
  { name: 'Data Structures', category: 'technical', subcategory: 'dsa', industryDemand: 98, trending: true },
  { name: 'Algorithms', category: 'technical', subcategory: 'dsa', industryDemand: 97, trending: true },
  { name: 'System Design', category: 'technical', subcategory: 'architecture', industryDemand: 92, trending: true, description: 'Scalability, load balancing, DB design', learningResources: [{ type: 'course', title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', platform: 'GitHub', difficulty: 'advanced' }] },
  { name: 'Machine Learning', category: 'technical', subcategory: 'ai', industryDemand: 88, trending: true },
  { name: 'Database Systems', category: 'technical', subcategory: 'database', industryDemand: 90, trending: true },
  { name: 'Web Development', category: 'technical', subcategory: 'web', industryDemand: 87, trending: true },
  { name: 'Programming', category: 'technical', subcategory: 'programming', industryDemand: 98, trending: true },
  { name: 'Problem Solving', category: 'soft', industryDemand: 96 },
  { name: 'Communication', category: 'soft', industryDemand: 92 },
  { name: 'Teamwork', category: 'soft', industryDemand: 88 },
  // Languages & tools
  { name: 'Python', category: 'technical', subcategory: 'language', industryDemand: 95, trending: true },
  { name: 'Java', category: 'technical', subcategory: 'language', industryDemand: 90, trending: false },
  { name: 'C++', category: 'technical', subcategory: 'language', industryDemand: 88, trending: false },
  { name: 'JavaScript', category: 'technical', subcategory: 'language', industryDemand: 92, trending: true },
  { name: 'React', category: 'technical', subcategory: 'tool', industryDemand: 85, trending: true },
  { name: 'Node.js', category: 'technical', subcategory: 'tool', industryDemand: 82, trending: true },
];

// ============ STUDENT POOLS (realistic names, projects, internships) ============
const studentFirstNames = ['Aarav', 'Aditya', 'Ananya', 'Arjun', 'Diya', 'Ishita', 'Karan', 'Kavya', 'Rohan', 'Sneha', 'Vikram', 'Priya', 'Rahul', 'Neha', 'Siddharth', 'Aisha', 'Ravi', 'Pooja', 'Akash', 'Meera', 'Vivek', 'Shreya', 'Raj', 'Anjali', 'Dev'];
const studentLastNames = ['Sharma', 'Patel', 'Singh', 'Kumar', 'Reddy', 'Nair', 'Iyer', 'Gupta', 'Joshi', 'Mehta', 'Desai', 'Rao', 'Pillai', 'Menon', 'Kulkarni'];
const projectTitles = ['E-commerce Backend (REST API)', 'Real-time Chat App (WebSocket)', 'Expense Tracker (MERN)', 'Blog Platform with Auth', 'Movie Recommendation System', 'Inventory Management System', 'Online Quiz Platform', 'Task Scheduler (CRUD)', 'URL Shortener', 'Weather Dashboard', 'Portfolio Website', 'Fake News Detector (ML)', 'Library Management System', 'Hospital Booking System', 'LeetCode-style Problem Tracker'];
const projectTech = [['Node.js', 'MongoDB', 'React'], ['Socket.io', 'Express', 'React'], ['MERN Stack'], ['JWT', 'React', 'Node'], ['Python', 'Scikit-learn'], ['Java', 'MySQL'], ['React', 'Firebase'], ['React', 'Redux'], ['Node', 'Redis'], ['React', 'Open Weather API'], ['React', 'Vite'], ['Python', 'NLP'], ['Java', 'Spring'], ['MERN'], ['React', 'LocalStorage']];
const internshipCompanies = ['Google', 'Microsoft', 'Amazon', 'Flipkart', 'Adobe', 'Goldman Sachs', 'TCS', 'Infosys', 'StartupXYZ', 'TechCorp', 'Wipro', 'Accenture'];
const leetCodeLevels = ['Beginner (0-50)', 'Easy (50-100)', 'Medium (100-200)', 'Hard (200+)', 'Contest participant'];

// ============ GRANTS (DST, SERB, IBM, etc.) ============
const grantData = [
  { title: 'DST Fund for Improvement of S&T Infrastructure (FIST)', fundingAgency: 'Department of Science and Technology (DST)', grantType: 'research', amount: { min: 500000, max: 2000000, currency: 'INR' }, deadline: new Date(Date.now() + 75 * 24 * 60 * 60 * 1000), eligibilityCriteria: { researchAreas: ['Machine Learning', 'Artificial Intelligence', 'Computer Science', 'Data Science'], academicLevel: ['Professor', 'Associate Professor', 'Assistant Professor'] }, description: 'Funding for lab infrastructure and research equipment in S&T.', applicationUrl: 'https://online.dst.gov.in', tags: ['DST', 'infrastructure'] },
  { title: 'SERB Core Research Grant', fundingAgency: 'Science and Engineering Research Board (SERB)', grantType: 'research', amount: { min: 1000000, max: 5000000, currency: 'INR' }, deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), eligibilityCriteria: { researchAreas: ['Machine Learning', 'Quantum Computing', 'Cybersecurity', 'Distributed Systems'], academicLevel: ['Assistant Professor', 'Associate Professor'] }, description: 'Core research grant for fundamental and applied research.', applicationUrl: 'https://serb.gov.in', tags: ['SERB', 'research'] },
  { title: 'IBM PhD Fellowship', fundingAgency: 'IBM Research', grantType: 'fellowship', amount: { min: 50000, max: 100000, currency: 'USD' }, deadline: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000), eligibilityCriteria: { researchAreas: ['AI', 'Cloud', 'Quantum', 'Security'], academicLevel: ['PhD Student'] }, description: 'Fellowship for PhD students in AI, cloud, quantum, security.', applicationUrl: 'https://research.ibm.com/phd-fellowship', tags: ['IBM', 'PhD'] },
  { title: 'Google Research Scholar Program', fundingAgency: 'Google Research', grantType: 'research', amount: { min: 60000, max: 150000, currency: 'USD' }, deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), eligibilityCriteria: { researchAreas: ['Machine Learning', 'Computer Vision', 'NLP', 'Systems'], academicLevel: ['Assistant Professor', 'Associate Professor'] }, description: 'Unrestricted gifts for faculty in early career.', applicationUrl: 'https://research.google/research-scholar-program', tags: ['Google', 'faculty'] },
  { title: 'Innovation Grant for Young Researchers', fundingAgency: 'Science and Engineering Research Board (SERB)', grantType: 'research', amount: { min: 1000000, max: 3000000, currency: 'INR' }, deadline: new Date(Date.now() + 100 * 24 * 60 * 60 * 1000), eligibilityCriteria: { researchAreas: ['Computer Science', 'Information Technology', 'Electronics'], academicLevel: ['Assistant Professor', 'Associate Professor'] }, description: 'Grants for innovative research by young faculty.', applicationUrl: 'https://serb.gov.in', tags: ['SERB', 'young faculty'] },
  { title: 'Travel Grant for International Conferences', fundingAgency: 'DST', grantType: 'travel', amount: { min: 100000, max: 300000, currency: 'INR' }, deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), eligibilityCriteria: { researchAreas: ['Machine Learning', 'AI', 'Data Science', 'Networking'] }, description: 'Support for presenting papers at international conferences.', tags: ['DST', 'travel'] },
];

// ============ RESEARCH PAPERS (arXiv / ML / systems style) ============
const researchPaperData = [
  { title: 'Attention Is All You Need', authors: ['Vaswani et al.'], abstract: 'The dominant sequence transduction models are based on complex recurrent or convolutional neural networks. We propose the Transformer, based solely on attention mechanisms.', keywords: ['transformer', 'attention', 'NLP'], publicationYear: 2017, venue: 'NeurIPS', citations: 85000, source: 'google_scholar', metadata: { researchArea: ['NLP', 'Deep Learning'], summary: 'Foundational transformer architecture.' } },
  { title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding', authors: ['Devlin et al.'], abstract: 'We introduce a new language representation model called BERT, which stands for Bidirectional Encoder Representations from Transformers.', keywords: ['BERT', 'NLP', 'pre-training'], publicationYear: 2019, venue: 'NAACL', citations: 45000, source: 'google_scholar', metadata: { researchArea: ['NLP', 'Transformers'], summary: 'Bidirectional pre-training for language understanding.' } },
  { title: 'Federated Learning in Healthcare: Privacy-Preserving AI', authors: ['Alice Johnson', 'Bob Wilson'], abstract: 'Federated learning enables training ML models without centralizing sensitive healthcare data.', keywords: ['federated learning', 'healthcare', 'privacy'], publicationYear: 2024, venue: 'Nature Machine Intelligence', citations: 89, source: 'arxiv', metadata: { researchArea: ['Federated Learning', 'Healthcare AI'], summary: 'Privacy-preserving ML for healthcare.' } },
  { title: 'Deep Learning for Computer Vision: A Comprehensive Survey', authors: ['John Doe', 'Jane Smith'], abstract: 'This paper presents a comprehensive survey of deep learning techniques applied to computer vision tasks.', keywords: ['deep learning', 'computer vision', 'CNN'], publicationYear: 2023, venue: 'IEEE CVPR', citations: 125, source: 'google_scholar', metadata: { researchArea: ['Computer Vision', 'Deep Learning'], summary: 'Survey of DL in computer vision.' } },
  { title: 'Large Language Models and Reasoning', authors: ['Research Team'], abstract: 'Advances in scaling large language models and their emergent reasoning capabilities.', keywords: ['LLM', 'reasoning', 'GPT'], publicationYear: 2024, venue: 'arXiv', citations: 1200, source: 'arxiv', metadata: { researchArea: ['NLP', 'LLM'], summary: 'LLM scaling and reasoning.' } },
  { title: 'Efficient Graph Neural Networks for Recommendation', authors: ['Graph ML Lab'], abstract: 'We propose efficient GNN architectures for large-scale recommendation systems.', keywords: ['GNN', 'recommendation', 'graphs'], publicationYear: 2023, venue: 'KDD', citations: 340, source: 'ieee', metadata: { researchArea: ['Graph Neural Networks', 'Recommendation'], summary: 'GNNs for recommendation.' } },
];

// ============ ANNOUNCEMENTS ============
const announcementData = [
  { title: 'Google Placement Drive – Registration Open', body: 'Google is visiting campus for SDE roles. Eligibility: CGPA ≥ 8.0, CSE/IT. Prepare DSA (LeetCode medium) and system design. Register by deadline.', targetGroups: ['all', 'students'] },
  { title: 'LeetCode Weekly Contest – Campus Chapter', body: 'Coding club is organising a LeetCode-style contest this Saturday. Prizes for top 3. Register on the portal.', targetGroups: ['all', 'students'] },
  { title: 'Microsoft SDE Internship – Applications Open', body: 'Microsoft summer internship for 2nd and 3rd year students. OA round will have 2 coding questions. Apply through placement cell.', targetGroups: ['students'] },
  { title: 'Mid-semester Exam Schedule Released', body: 'The mid-semester exam schedule has been released. Check your dashboard for dates and rooms. DSA and DBMS papers as per syllabus.', targetGroups: ['all'] },
  { title: 'DSA Bootcamp – GeeksforGeeks & LeetCode Focus', body: '3-day bootcamp on Arrays, Trees, Graphs and DP. Resources: LeetCode explore cards and GFG. Limited seats.', targetGroups: ['students'] },
  { title: 'Goldman Sachs Engineering Campus Drive', body: 'Goldman Sachs is conducting campus drive for Engineer role. Aptitude + 2 coding (HackerRank). Eligibility: 7.5+ CGPA. Register now.', targetGroups: ['students'] },
  { title: 'Hackathon 2025 – Problem Statements Out', body: 'Annual hackathon problem statements are live. Themes: EdTech, HealthTech, FinTech. Form teams of 3–4 and register.', targetGroups: ['all', 'students'] },
  { title: 'Faculty Research Grant Workshop (SERB/DST)', body: 'Workshop on how to write SERB and DST grant proposals. Venue: Seminar Hall. All faculty invited.', targetGroups: ['teachers', 'admins'] },
];

// ============ DOCUMENTS (course / interview prep) ============
const documentData = [
  { title: 'Data Structures & Algorithms – Course Notes', description: 'Arrays, Linked Lists, Trees, Graphs, DP. Aligned with LeetCode patterns.', metadata: { department: 'Computer Science', semester: 3, subject: 'Data Structures', type: 'note', visibility: 'public' } },
  { title: 'LeetCode 150 – Topic-wise List', description: 'Curated list: Arrays, Strings, Hash, Tree, Graph, DP. Good for interview prep.', metadata: { department: 'Computer Science', semester: 4, subject: 'Algorithms', type: 'note', visibility: 'public' } },
  { title: 'System Design Primer – Handout', description: 'Scaling, load balancing, caching, DB design. Useful for FAANG-style interviews.', metadata: { department: 'Computer Science', semester: 4, subject: 'System Design', type: 'note', visibility: 'public' } },
  { title: 'DBMS – Unit 1 to 5 Notes', description: 'ER, normalization, SQL, transactions, indexing.', metadata: { department: 'Information Technology', semester: 4, subject: 'DBMS', type: 'note', visibility: 'public' } },
  { title: 'Coding Interview Guidelines', description: 'How to approach OA and technical rounds (time management, communication).', metadata: { department: 'Computer Science', type: 'guideline', visibility: 'public' } },
];

// ============ SYLLABUS (sample streams and subjects) ============
const syllabusStreams = ['Computer Engineering', 'Information Technology'];
const syllabusSubjectsByStream = {
  'Computer Engineering': [
    { code: 'CS301', name: 'Data Structures', credits: 4, type: 'Theory', units: [{ title: 'Arrays & Linked Lists', topics: ['Arrays', 'Singly/Doubly Linked List', 'Stacks', 'Queues'], hours: 12 }, { title: 'Trees & Graphs', topics: ['Binary Trees', 'BST', 'Graph representation', 'BFS/DFS'], hours: 14 }, { title: 'Sorting & Searching', topics: ['Quick Sort', 'Merge Sort', 'Binary Search'], hours: 10 }], textbooks: ['CLRS'], referenceBooks: ['GeeksforGeeks', 'LeetCode'] },
    { code: 'CS302', name: 'Algorithms', credits: 4, type: 'Theory', units: [{ title: 'Greedy & DP', topics: ['Greedy', 'Dynamic Programming', 'Memoization'], hours: 14 }, { title: 'Graph Algorithms', topics: ['Shortest path', 'MST', 'Topological sort'], hours: 12 }], textbooks: ['CLRS'], referenceBooks: ['LeetCode Explore'] },
    { code: 'CS303', name: 'Database Management Systems', credits: 4, type: 'Theory', units: [{ title: 'ER & Normalization', topics: ['ER model', 'Normal forms'], hours: 10 }, { title: 'SQL & Transactions', topics: ['SQL', 'ACID', 'Concurrency'], hours: 12 }], textbooks: ['Silberschatz'], referenceBooks: [] },
  ],
  'Information Technology': [
    { code: 'IT301', name: 'Data Structures', credits: 4, type: 'Theory', units: [{ title: 'Linear Structures', topics: ['Arrays', 'Linked List', 'Stack', 'Queue'], hours: 12 }, { title: 'Trees & Graphs', topics: ['Trees', 'Graphs', 'Traversals'], hours: 14 }], textbooks: ['CLRS'], referenceBooks: ['LeetCode'] },
    { code: 'IT302', name: 'Web Technologies', credits: 3, type: 'Theory', units: [{ title: 'Frontend', topics: ['HTML', 'CSS', 'JavaScript', 'React'], hours: 10 }, { title: 'Backend', topics: ['Node.js', 'REST', 'Databases'], hours: 10 }], textbooks: ['MDN Web Docs'], referenceBooks: [] },
  ],
};

module.exports = {
  companyData,
  skillData,
  studentFirstNames,
  studentLastNames,
  projectTitles,
  projectTech,
  internshipCompanies,
  leetCodeLevels,
  grantData,
  researchPaperData,
  announcementData,
  documentData,
  syllabusStreams,
  syllabusSubjectsByStream,
};
