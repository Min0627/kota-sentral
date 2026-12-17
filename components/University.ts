// "question|right answer|wrong|wrong". Semester 1 has 3 questions, then 4, 5 and 6.
export const entrance: Record<string, string[]> = {
  "Universiti Nasional Malaya": ["Malaysia's National Day is on|31 August|16 September|1 May", "The highest mountain in Malaysia|Mount Kinabalu|Gunung Tahan|Mount Ophir", "The first Prime Minister of Malaysia|Tunku Abdul Rahman|Tun Razak|Tun Hussein Onn", "Malaysia's currency is the|Ringgit|Baht|Rupiah"],
  "Universiti Teknologi Nasional": ["Malaysia has how many states?|13|14|12", "The longest river in Malaysia|Rajang|Kinabatangan|Klang", "Malaysia's head of state is|Yang di-Pertuan Agong|Prime Minister|Chief Justice", "The Rukun Negara has how many principles?|5|7|3"],
  "Universiti Sains Putra": ["The capital of Sarawak|Kuching|Kota Kinabalu|Miri", "Putrajaya is Malaysia's|Federal administrative capital|Largest island|Oldest city", "Malaysia is a member of|ASEAN|The EU|NATO", "Malaysia's national flower|Bunga raya|Orchid|Lotus"],
  "Universiti Watan Malaysia": ["The Malaysian flag is called|Jalur Gemilang|Sang Saka|Bendera Merah", "Malaysia was formed in|1963|1957|1971", "Hari Raya Aidilfitri follows|Ramadan|The Haj|Maulidur Rasul", "Malaysia's national language|Bahasa Melayu|English|Tamil"],
  "Universiti Inderapura": ["The largest state in Peninsular Malaysia|Pahang|Perak|Johor", "Sarawak is nicknamed|Bumi Kenyalang|Land below the wind|Tin land", "Deepavali is celebrated by|Hindus|Buddhists|Christians", "Which is a Federal Territory?|Labuan|Penang|Melaka"],
};

export const courseData: Record<string, { topics: string[]; sems: string[][] }> = {
  Business: {
    topics: ["Principles of Management", "Marketing", "Business Finance", "Strategy and Ethics"],
    sems: [
      ["Planning, organising, leading and controlling are|Functions of management|Types of tax|Sales channels", "A SWOT analysis looks at|Strengths, weaknesses, opportunities, threats|Sales, wages, orders, taxes|Stock, waste, output, time", "Long-term goals are set by|Top managers|Interns|Cashiers"],
      ["The 4Ps are Product, Price, Place and|Promotion|People|Profit", "Dividing a market into customer groups is|Segmentation|Auditing|Merging", "Low prices to win share is|Penetration pricing|Price skimming|Luxury pricing", "Social media ads mainly support|Promotion|Production|Payroll"],
      ["Working capital equals|Current assets minus current liabilities|Sales minus tax|Assets plus equity", "Sold for RM500, cost RM300. Gross profit?|RM200|RM800|RM300", "Break-even is where|Revenue equals total cost|Profit is highest|Costs are zero", "A shareholder owns part of a|Company|Bank account|Warehouse", "Loan interest paid is|An expense|Revenue|Capital"],
      ["Porter's Five Forces analyses|Industry competition|Staff pay|Tax rates", "CSR stands for|Corporate Social Responsibility|Central Sales Report|Customer Service Rate", "A new product in a new market is|Diversification|Penetration|Retention", "Selling the same product in new areas is|Market development|Product recall|Downsizing", "A conflict of interest means|Personal gain clashes with duty|Two firms merge|A price drop", "KPIs are used to|Measure performance|Print invoices|Hire drivers"],
    ],
  },
  Accounting: {
    topics: ["Accounting Basics", "Financial Statements", "Costing and Tax", "Audit and Ethics"],
    sems: [
      ["The accounting equation is|Assets = Liabilities + Equity|Assets = Sales + Tax|Equity = Assets + Liabilities", "Debit increases|Assets|Revenue|Liabilities", "Cash received from a customer is|A debit to Cash|A credit to Cash|An expense"],
      ["A profit or loss statement shows|Income and expenses|Assets and liabilities|Share capital only", "Which is a current asset?|Inventory|Building|Land", "Net profit is revenue minus|All expenses|Assets|Cash only", "Depreciation spreads|An asset's cost over its life|Tax over years|Salary over months"],
      ["Rent is usually a|Fixed cost|Variable cost|Direct material", "Cost RM8, price RM12. Margin per unit?|RM4|RM8|RM20", "SST stands for|Sales and Service Tax|Standard Salary Tax|State Sales Transfer", "Fixed costs RM6,000, RM3 contribution per unit. Break-even units?|2,000|3,000|18,000", "A budget is|A financial plan|A past report|A tax form"],
      ["An audit gives an opinion on whether statements are|True and fair|Profitable|Popular", "An auditor must be|Independent|A shareholder|The manager's relative", "Bank reconciliation compares|Cash book and bank statement|Two invoices|Tax and sales", "Separating duties helps prevent|Fraud|Inflation|Rainfall", "Sales RM90,000, COGS RM55,000. Gross profit?|RM35,000|RM145,000|RM55,000", "Confidentiality means accountants must|Protect client information|Post statements online|Share with friends"],
    ],
  },
  "Computer Science": {
    topics: ["Programming Basics", "Data Structures", "Databases and Web", "Networks and Security"],
    sems: [
      ["A variable is|A named place to store data|A kind of virus|A monitor", "A loop|Repeats instructions|Stops the computer|Deletes variables", "Binary 101 equals decimal|5|3|7"],
      ["A stack works as|Last in, first out|First in, first out|Random order", "Searching a sorted list by halving it is|Binary search|Linear search|Random search", "An array stores items in|Numbered positions|Colour order|No order", "Big-O describes|How cost grows with input size|Screen size|Battery life"],
      ["The SQL command to read data|SELECT|DELETE|MAKE", "A primary key|Uniquely identifies a row|Opens the server|Encrypts data", "HTTP status 404 means|Page not found|Success|Server crashed", "HTML is used for|Page structure|Database queries|Compiling", "A table links to another using|A foreign key|A loop|A cookie"],
      ["Hashing a password means|Storing a scrambled form|Saving it as text|Emailing it", "HTTPS adds|Encryption|Faster images|More ads", "Phishing is|Tricking people into giving details|A network cable|A backup", "An IP address identifies|A device on a network|A keyboard|A monitor", "Two-factor login uses|Two proofs of identity|Two screens|Two passwords only", "A firewall|Filters network traffic|Cools the CPU|Makes backups"],
    ],
  },
  Engineering: {
    topics: ["Mechanics", "Electricity", "Materials and Statics", "Safety and Design"],
    sems: [
      ["Newton's second law is F =|ma|m/a|a/m", "The unit of energy|Joule|Newton|Pascal", "20 m/s for 5 s covers|100 m|4 m|25 m"],
      ["V = IR, so I =|V/R|VR|R/V", "Three 2 ohm resistors in series total|6 ohm|2 ohm|1 ohm", "Power is|VI|V/I|I/V", "AC stands for|Alternating current|Active charge|Applied current"],
      ["Steel is mainly iron and|Carbon|Tin|Silicon", "Stress is force divided by|Area|Length|Mass", "The unit of pressure|Pascal|Watt|Ohm", "100 N over 2 square metres gives|50 Pa|200 Pa|102 Pa", "Concrete is strongest in|Compression|Tension|Stretching"],
      ["The first step of design is to|Define the problem|Build a prototype|Sell it", "PPE stands for|Personal protective equipment|Power plant equipment|Pressure pipe element", "A safety factor of 2 means|Capacity is twice the expected load|Load is twice capacity|It costs twice as much", "Engineers in Malaysia register with|BEM|MPM|MQA", "Which is renewable?|Solar|Coal|Diesel", "80% efficiency on 500 J input gives|400 J|420 J|625 J"],
    ],
  },
  Education: {
    topics: ["Learning Theory", "Classroom Management", "Curriculum and Assessment", "Inclusion and Ethics"],
    sems: [
      ["The zone of proximal development is from|Vygotsky|Pavlov|Newton", "Bloom's taxonomy classifies|Learning objectives|Classrooms|Salaries", "Formative assessment happens|During learning|Only at year end|Never"],
      ["Classroom routines should be|Taught and practised|Punished|Skipped", "Positive reinforcement is|Rewarding wanted behaviour|Removing marks|Shouting", "Open questions often begin with|How or why|Is or are|Yes or no", "Differentiation means|Adjusting teaching to learners|Same work for all|Harder grading"],
      ["Learning objectives should be|Clear and measurable|Secret|Vague", "A rubric is|A scoring guide|A seating plan|A textbook", "A valid test|Measures what it should|Is very long|Is very easy", "The national exam in Form 5 is|SPM|UPSR|STPM", "The primary school curriculum is|KSSR|STPM|SPM"],
      ["Inclusive education means|All learners can take part|Separate classes|Only top pupils", "Reflective practice means|Reviewing your own teaching|Copying others|Avoiding feedback", "Pupil records must be|Protected|Posted online|Shared freely", "For a pupil with a learning disability, you|Adapt support|Ignore it|Punish them", "Talking to parents should be|Respectful and regular|Rare|About fines only", "Digital tools should|Support learning goals|Replace teachers|Be decoration"],
    ],
  },
  Nursing: {
    topics: ["Nursing Fundamentals", "Anatomy and Physiology", "Medication and Safety", "Patient Care and Ethics"],
    sems: [
      ["A normal adult resting pulse is|60 to 100 a minute|10 to 20|150 to 200", "Best hand hygiene is|Before and after patient contact|Only when dirty|Weekly", "Normal body temperature is about|37 C|30 C|42 C"],
      ["The heart has|4 chambers|2 chambers|6 chambers", "Blood leaves the heart in|Arteries|Veins|Nerves", "Which organ makes urine?|Kidney|Liver|Stomach", "Haemoglobin carries|Oxygen|Sugar|Calcium"],
      ["The five rights include right patient and|Right dose|Right colour|Right shift", "Before giving medication, check|Allergies|Meals|Visitors", "BP stands for|Blood pressure|Body part|Bed plan", "Used needles go in|A sharps container|A normal bin|A sink", "A medication error should be|Reported|Hidden|Ignored"],
      ["Informed consent means the patient|Understands and agrees|Is told what will happen|Has family decide", "Pressure sores are prevented by|Repositioning|Leaving still|Lying flat all day", "A sign of dehydration|Dry mouth and low urine|Sweating heavily only|Blue skin only", "CPR compressions are about|100 to 120 a minute|40 to 60|200", "ABC in first aid means|Airway, Breathing, Circulation|Alcohol, Blood, Cough|Arm, Bone, Cast", "Patient privacy is|A patient right|Optional|For staff only"],
    ],
  },
  Law: {
    topics: ["Legal System", "Contract Law", "Criminal Law and Tort", "Procedure and Ethics"],
    sems: [
      ["The supreme law of Malaysia is the|Federal Constitution|Penal Code|Companies Act", "Parliament has|Dewan Rakyat and Dewan Negara|One house only|Three houses", "The highest court is the|Federal Court|Sessions Court|Magistrates' Court"],
      ["A contract needs offer, acceptance and|Consideration|Insurance|Notarisation", "Silence usually is|Not acceptance|Acceptance|An offer", "The Contracts Act 1950 covers|Contracts|Land|Tax", "Breach of contract is|Failing to perform a promise|Signing a deal|Ending lawfully"],
      ["The Penal Code deals with|Crimes|Contracts|Land titles", "In criminal cases the burden of proof is on|The prosecution|The accused|The witness", "The standard of proof is|Beyond reasonable doubt|50 percent|Probably", "Negligence needs|A duty of care|A contract|A land title", "A civil claim usually seeks|Compensation|Parole|Probation"],
      ["Hearsay is|A statement made outside court|A direct witness|A photo", "Lawyer-client privilege|Protects confidential advice|Is optional|Is public", "Presumption of innocence means|Innocent until proven guilty|Guilty at first|Police decide", "Bail allows|Release while awaiting trial|A longer sentence|A won appeal", "A plaintiff is|The person who sues|The judge|A witness", "An appeal goes to|A higher court|The same judge|The police"],
    ],
  },
  "Mass Communication": {
    topics: ["Media Basics", "Journalism", "PR and Advertising", "Digital Media and Ethics"],
    sems: [
      ["A communication model has sender, message and|Receiver|Printer|Server", "Which is mass media?|Television|A phone call|A letter", "A good headline is|Clear and accurate|Misleading|Very long"],
      ["The 5Ws and 1H are|Who, what, where, when, why, how|Who, why, whom, wish|Write, wire, wait", "The inverted pyramid puts|Key facts first|The conclusion first|Quotes only", "Fact-checking means|Verifying claims|Rewriting|Deleting", "Defamation is|False statements harming reputation|A true statement|An opinion poll"],
      ["AIDA stands for Attention, Interest, Desire and|Action|Audit|Alignment", "A press release is sent to|The media|Competitors|Customers only", "In a crisis you should be|Quick and honest|Silent|Blaming others", "Audience research often uses|Surveys|Guesses|Luck", "A brand slogan should be|Memorable|Confusing|Very long"],
      ["Engagement rate measures|Audience interaction|Server speed|Budget", "Copyright protects|Original creative works|The weather|Prices", "A deepfake is|Fake media made with AI|A camera|An editing brand", "Misinformation is|False information shared, intended or not|Always deliberate|News", "Malaysia's communications regulator|MCMC|BNM|SSM", "Sources should be|Credited|Hidden|Invented"],
    ],
  },
};
