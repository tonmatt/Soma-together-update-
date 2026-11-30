// ==========================================
// SOMATOGETHER - COMPLETE JAVASCRIPT
// PART 1: FIREBASE, AUTHENTICATION & PROFILE
// ==========================================

const firebaseConfig = {
  apiKey: "AIzaSyAxNzqen7cR0htPMgLVKoqp3tvsWhJJgUw",
  authDomain: "soma-together.firebaseapp.com",
  projectId: "soma-together",
  databaseURL: "https://soma-together-default-rtdb.europe-west1.firebasedatabase.app/",
  storageBucket: "soma-together.firebasestorage.app",
  messagingSenderId: "524938678671",
  appId: "1:524938678671:web:4fbf638f8f087f91a2fbfa",
  measurementId: "G-FWL42HCL1C"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

const $ = id => document.getElementById(id);

let currentUser = null;
const ADMIN_UID = "vRpM3kpX5XPe9HH2j7iIwOB5g1d2";

function isAdmin() {
  return currentUser && currentUser.uid === ADMIN_UID;
}
let currentProfile = null;
let activeLevel = "Primary";
let activeSubject = null;
let unsubscribePosts = null;
let unsubscribeRequests = null;
let unsubscribeFriends = null;
let unsubscribeGroups = null;

function showMessage(message) {
  const box = $("authMessage");
  if (box) box.textContent = message;
  else alert(message);
}

function friendlyError(error) {
  console.error(error);
  const messages = {
    "auth/email-already-in-use": "That email is already registered.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Use a stronger password.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "permission-denied": "Permission denied. Check your Firestore rules."
  };
  return messages[error.code] || error.message || "Something went wrong.";
}

// REGISTRATION
if ($("registerForm")) {
  $("registerForm").addEventListener("submit", async event => {
    event.preventDefault();

    const name = $("regName").value.trim();
    const email = $("regEmail").value.trim();
    const password = $("regPassword").value;
    const level = $("regLevel").value;
    const learnerClass = $("regClass").value.trim();

    if (!name || !email || !password || !level) {
      showMessage("Please complete all required fields.");
      return;
    }

    try {
  const result = await auth.createUserWithEmailAndPassword(
    email,
    password
  );
  await result.user.sendEmailVerification();

  await db.collection("users").doc(result.user.uid).set({
    uid: result.user.uid,
    name: name,
    email: email,
    level: level,
    learnerClass: learnerClass,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
      showMessage("Registration successful! Please check your email and click the verification link before logging in.");
    } catch (error) {
      showMessage(friendlyError(error));
    }
  });
}

// LOGIN
if ($("loginForm")) {
  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    try {
      const result = await auth.signInWithEmailAndPassword(email, password);

      await result.user.reload();

      if (!result.user.emailVerified) {
        showMessage(
          "Email not verified. Please check your inbox and verify your email before accessing SomaTogether."
        );
        return;
      }

      console.log("LOGIN SUCCESS");
      showMessage("Login successful.");

    } catch (error) {
      console.error("LOGIN ERROR:", error);
      showMessage(friendlyError(error));
    }
  });
}

// PASSWORD RESET
if ($("resetPasswordBtn")) {
  $("resetPasswordBtn").addEventListener("click", async () => {
    const email = $("loginEmail").value.trim();

    if (!email) {
      showMessage("Enter your email first.");
      return;
    }

    try {
      await auth.sendPasswordResetEmail(email);
      showMessage("Password reset email sent.");
    } catch (error) {
      showMessage(friendlyError(error));
    }
  });
}

// LOGOUT
if ($("logoutBtn")) {
  $("logoutBtn").addEventListener("click", async () => {
    await auth.signOut();
  });
}
// ONLINE / OFFLINE PRESENCE
let presenceConnectionRef = null;
let presenceHandler = null;

function startOnlinePresence(user) {
  if (presenceConnectionRef && presenceHandler) {
    presenceConnectionRef.off("value", presenceHandler);
  }

  const connectedRef = firebase.database().ref(".info/connected");
  const statusRef = firebase.database().ref("status/" + user.uid);

  presenceConnectionRef = connectedRef;

  presenceHandler = async snapshot => {
    if (snapshot.val() !== true) return;

    try {
      await statusRef.onDisconnect().set({
        state: "offline",
        lastSeen: firebase.database.ServerValue.TIMESTAMP
      });

      await statusRef.set({
        state: "online",
        lastSeen: firebase.database.ServerValue.TIMESTAMP
      });
    } catch (error) {
      console.error("Presence error:", error);
    }
  };

  connectedRef.on("value", presenceHandler);
  }
  // LOAD PROFILE AND AUTHENTICATION STATE
  function hideLoadingScreen() {
    const loadingScreen = $("loadingScreen");
    if (loadingScreen) {
      loadingScreen.style.display = "none";
    }
  }
  auth.onAuthStateChanged(async user => {
    currentUser = user;
  
    if (!user) {
      currentProfile = null;
  
      if ($("authView")) $("authView").hidden = false;
      if ($("appView")) $("appView").hidden = true;
      if ($("userBar")) $("userBar").hidden = true;
if ($("resendVerificationBtn")) {
  $("resendVerificationBtn").hidden = true;
}
  hideLoadingScreen();
      return;
    }
  
    try {
      await user.reload();
  
  if (!user.emailVerified) {
    currentProfile = null;
  
    if ($("authView")) $("authView").hidden = false;
    if ($("appView")) $("appView").hidden = true;
    if ($("userBar")) $("userBar").hidden = true;
  if ($("resendVerificationBtn")) {
  $("resendVerificationBtn").hidden = false;
}
    if ($("authMessage")) {
      $("authMessage").textContent =
      "Email verification required. Please check your inbox and click the verification link to activate your SomaTogether account.";
    }
  hideLoadingScreen();
    return;
  }
startOnlinePresence(user);
    const profileRef = db.collection("users").doc(user.uid);
    const profileDoc = await profileRef.get();

    if (profileDoc.exists) {
      currentProfile = profileDoc.data();
    } else {
      currentProfile = {
        uid: user.uid,
        name: user.email.split("@")[0],
        email: user.email,
        level: "Primary",
        learnerClass: ""
      };

      await profileRef.set(currentProfile);
    }

    if ($("authView")) $("authView").hidden = true;
    if ($("appView")) $("appView").hidden = false;
    if ($("userBar")) $("userBar").hidden = false;

    if ($("userName")) {
      $("userName").textContent = currentProfile.name;
    }

    if ($("welcomeTitle")) {
      $("welcomeTitle").textContent =
        "Welcome, " + currentProfile.name + "!";
    }

    displayProfile();
startCommunityListeners();
startFriendListeners();
startGroupListeners();
startMessaging();
if ($("resendVerificationBtn")) {
  $("resendVerificationBtn").hidden = true;
}
hideLoadingScreen();
const adminNavBtn = $("adminNavBtn");

if (adminNavBtn) {
  adminNavBtn.hidden = !isAdmin();
}

  } catch (error) {
    console.error("Profile loading failed:", error);
    showMessage(friendlyError(error));
    hideLoadingScreen();
  }
});

// PROFILE DISPLAY
function displayProfile() {
  if (!currentProfile) return;

  if ($("profileSummary")) {
    $("profileSummary").textContent =
      currentProfile.name + " | " +
      currentProfile.level + " | " +
      (currentProfile.learnerClass || "Class not specified");
  }

  if ($("profileName")) {
    $("profileName").value = currentProfile.name || "";
  }

  if ($("profileLevel")) {
    $("profileLevel").value = currentProfile.level || "Primary";
  }

  if ($("profileClass")) {
    $("profileClass").value = currentProfile.learnerClass || "";
  }
}

// OPEN PROFILE EDITOR
if ($("editProfileBtn")) {
  $("editProfileBtn").addEventListener("click", () => {
    if ($("profileEditor")) {
      $("profileEditor").hidden = false;
    }
  });
}

// SAVE PROFILE
if ($("profileForm")) {
  $("profileForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser) return;

    const name = $("profileName").value.trim();
    const level = $("profileLevel").value;
    const learnerClass = $("profileClass").value.trim();

    if (!name || !level) {
      alert("Name and level are required.");
      return;
    }

    try {
      const updatedProfile = {
        name,
        level,
        learnerClass,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await db.collection("users")
        .doc(currentUser.uid)
        .update(updatedProfile);

      currentProfile = {
        ...currentProfile,
        name,
        level,
        learnerClass
      };

      displayProfile();

      if ($("userName")) $("userName").textContent = name;
      if ($("welcomeTitle")) {
        $("welcomeTitle").textContent = "Welcome, " + name + "!";
      }

      if ($("profileEditor")) {
        $("profileEditor").hidden = true;
      }

      alert("Profile updated successfully.");

    } catch (error) {
      alert("Profile saving failed: " + friendlyError(error));
    }
  });
}
// ==========================================
// PART 2: SUBJECTS AND LEARNING TOPICS
// ==========================================



function getTopics(subject) {
  return topicCatalog[subject] || generalTopics;
}

// SOMATOGETHER SUBJECT LIBRARY

const subjectCatalog = {
  Primary: [
    "Mathematics",
    "English",
    "Kiswahili",
    "Science and Technology",
    "Social Studies",
    "CRE",
    "Agriculture",
    "Creative Arts",
    "Physical Education"
  ],

  Secondary: [
    "Mathematics",
    "English",
    "Kiswahili",
    "Biology",
    "Chemistry",
    "Physics",
    "Geography",
    "History",
    "CRE",
    "Business Studies",
    "Computer Studies",
    "Agriculture",
    "Home Science"
  ],

  College: [
    "ICT",
    "Computer Science",
    "Programming",
    "Web Development",
    "Database Management",
    "Networking",
    "Cybersecurity",
    "Mathematics",
    "Communication Skills",
    "Entrepreneurship",
    "Operating Systems",
    "Basic Electronics"
  ]
};

const topicCatalog = {

  // MATHEMATICS
  Mathematics: [
    "Number Systems",
    "Whole Numbers",
    "Integers",
    "Fractions",
    "Decimals",
    "Percentages",
    "Ratios and Proportions",
    "Algebra",
    "Variables",
    "Linear Equations",
    "Simultaneous Equations",
    "Quadratic Equations",
    "Indices and Logarithms",
    "Sequences and Series",
    "Geometry",
    "Angles",
    "Triangles",
    "Circles",
    "Perimeter and Area",
    "Volume and Surface Area",
    "Trigonometry",
    "Mensuration",
    "Statistics",
    "Probability",
    "Graphs",
    "Vectors",
    "Matrices",
    "Differentiation",
    "Integration"
  ],

  // ENGLISH
  English: [
    "Parts of Speech",
    "Nouns",
    "Pronouns",
    "Verbs",
    "Adjectives",
    "Adverbs",
    "Prepositions",
    "Conjunctions",
    "Sentence Construction",
    "Tenses",
    "Active and Passive Voice",
    "Direct and Indirect Speech",
    "Punctuation",
    "Vocabulary",
    "Synonyms and Antonyms",
    "Comprehension",
    "Summary Writing",
    "Essay Writing",
    "Letter Writing",
    "Creative Writing",
    "Oral Literature",
    "Poetry",
    "Drama",
    "Pronunciation"
  ],

  // KISWAHILI
  Kiswahili: [
    "Aina za Maneno",
    "Nomino",
    "Vitenzi",
    "Vivumishi",
    "Vielezi",
    "Viwakilishi",
    "Viunganishi",
    "Sarufi",
    "Ngeli za Nomino",
    "Upatanisho wa Kisarufi",
    "Nyakati",
    "Ukanushaji",
    "Uundaji wa Maneno",
    "Ufahamu",
    "Insha",
    "Barua Rasmi",
    "Barua za Kirafiki",
    "Fasihi Simulizi",
    "Fasihi Andishi",
    "Methali",
    "Nahau",
    "Misemo",
    "Matumizi ya Lugha"
  ],

  // BIOLOGY
  Biology: [
    "Introduction to Biology",
    "Characteristics of Living Things",
    "Cell Biology",
    "Cell Structure",
    "Cell Division",
    "Classification of Living Things",
    "Nutrition in Plants",
    "Nutrition in Animals",
    "Photosynthesis",
    "Respiration",
    "Transport in Plants",
    "Transport in Animals",
    "Human Circulatory System",
    "Excretion",
    "Homeostasis",
    "Reproduction",
    "Genetics and Inheritance",
    "Evolution",
    "Ecology",
    "Food Chains and Food Webs",
    "Human Health",
    "Diseases and Immunity"
  ],

  // CHEMISTRY
  Chemistry: [
    "Introduction to Chemistry",
    "States of Matter",
    "Elements and Compounds",
    "Atoms and Atomic Structure",
    "Isotopes",
    "The Periodic Table",
    "Chemical Bonding",
    "Chemical Formulae",
    "Chemical Equations",
    "Balancing Equations",
    "Acids and Bases",
    "Salts",
    "Indicators",
    "Metals and Non-metals",
    "Rates of Reaction",
    "Energy Changes",
    "Electrolysis",
    "Organic Chemistry",
    "Hydrocarbons",
    "Air and Combustion",
    "Water and Its Properties"
  ],

  // PHYSICS
  Physics: [
    "Introduction to Physics",
    "Measurement",
    "Physical Quantities",
    "Scalars and Vectors",
    "Motion",
    "Speed and Velocity",
    "Acceleration",
    "Forces",
    "Newton's Laws of Motion",
    "Work, Energy and Power",
    "Pressure",
    "Density",
    "Moments",
    "Simple Machines",
    "Heat Transfer",
    "Temperature",
    "Waves",
    "Sound",
    "Light",
    "Reflection and Refraction",
    "Electricity",
    "Electric Circuits",
    "Magnetism",
    "Electromagnetism",
    "Radioactivity"
  ],

  // GEOGRAPHY
  Geography: [
    "Introduction to Geography",
    "The Solar System",
    "The Earth",
    "Latitudes and Longitudes",
    "Weather and Climate",
    "Weather Instruments",
    "Rocks and Minerals",
    "Vulcanicity",
    "Earthquakes",
    "Weathering",
    "Erosion and Deposition",
    "Rivers",
    "Lakes",
    "Oceans",
    "Mountains",
    "Vegetation",
    "Soils",
    "Population",
    "Settlement",
    "Agriculture",
    "Transport and Communication",
    "Environmental Conservation",
    "Map Reading"
  ],

  // HISTORY
  History: [
    "Introduction to History",
    "Sources of History",
    "Early Human Beings",
    "Evolution of Humans",
    "Early Agriculture",
    "Early Trade",
    "Migration in Africa",
    "African Communities",
    "Trans-Saharan Trade",
    "Indian Ocean Trade",
    "European Exploration",
    "Colonialism in Africa",
    "African Resistance",
    "Nationalism",
    "Independence Movements",
    "World War One",
    "World War Two",
    "The United Nations",
    "Modern Africa"
  ],

  // CRE
  CRE: [
    "Creation",
    "The Fall of Man",
    "Faith and Obedience",
    "The Patriarchs",
    "Moses and the Exodus",
    "The Ten Commandments",
    "Prophets",
    "The Birth of Jesus",
    "The Ministry of Jesus",
    "Miracles of Jesus",
    "Parables of Jesus",
    "The Death and Resurrection of Jesus",
    "The Early Church",
    "Christian Values",
    "Prayer and Worship",
    "Christianity in Society"
  ],

  // BUSINESS STUDIES
  "Business Studies": [
    "Introduction to Business",
    "Human Needs and Wants",
    "Goods and Services",
    "Production",
    "Factors of Production",
    "Entrepreneurship",
    "Forms of Business Ownership",
    "Business Documents",
    "Trade",
    "Home Trade",
    "International Trade",
    "Banking",
    "Insurance",
    "Marketing",
    "Advertising",
    "Bookkeeping",
    "Financial Records",
    "Demand and Supply",
    "Consumer Protection",
    "Business Ethics"
  ],

  // ICT
  ICT: [
    "Introduction to ICT",
    "Computer Fundamentals",
    "Computer Hardware",
    "Computer Software",
    "Input Devices",
    "Output Devices",
    "Storage Devices",
    "Operating Systems",
    "File Management",
    "Word Processing",
    "Spreadsheets",
    "Presentation Software",
    "Databases",
    "Computer Networks",
    "Internet and Email",
    "Cybersecurity",
    "Digital Citizenship",
    "Computer Maintenance",
    "ICT in Education",
    "Emerging Technologies"
  ],

  "Computer Studies": [
    "Introduction to Computers",
    "Computer Generations",
    "Computer Hardware",
    "Computer Software",
    "Data Processing",
    "Input and Output Devices",
    "Storage Devices",
    "Operating Systems",
    "Word Processing",
    "Spreadsheets",
    "Databases",
    "Computer Networks",
    "Internet",
    "Computer Security",
    "Computer Ethics",
    "Programming Fundamentals"
  ],

  "Computer Science": [
    "Introduction to Computing",
    "Computer Architecture",
    "Algorithms",
    "Flowcharts",
    "Programming",
    "Data Types",
    "Data Structures",
    "Arrays",
    "Stacks and Queues",
    "Searching Algorithms",
    "Sorting Algorithms",
    "Database Systems",
    "Computer Networks",
    "Software Engineering",
    "Operating Systems",
    "Artificial Intelligence",
    "Computer Ethics"
  ],

  // PROGRAMMING
  Programming: [
    "Introduction to Programming",
    "Programming Languages",
    "Algorithms",
    "Flowcharts",
    "Variables",
    "Data Types",
    "Operators",
    "Input and Output",
    "Conditional Statements",
    "Loops",
    "Functions",
    "Arrays",
    "Objects",
    "Object-Oriented Programming",
    "Error Handling",
    "Debugging",
    "File Handling",
    "Introduction to Python",
    "Introduction to JavaScript",
    "Introduction to Java"
  ],

  // WEB DEVELOPMENT
  "Web Development": [
    "Introduction to Web Development",
    "How Websites Work",
    "HTML",
    "HTML Elements",
    "HTML Forms",
    "CSS",
    "CSS Selectors",
    "CSS Flexbox",
    "CSS Grid",
    "Responsive Design",
    "JavaScript",
    "DOM Manipulation",
    "Events and Event Listeners",
    "Form Validation",
    "Frontend Development",
    "Backend Development",
    "APIs",
    "Website Hosting",
    "Web Accessibility",
    "Website Security"
  ],

  // DATABASE MANAGEMENT
  "Database Management": [
    "Introduction to Databases",
    "Database Concepts",
    "Tables and Records",
    "Fields and Data Types",
    "Primary Keys",
    "Foreign Keys",
    "Relationships",
    "Entity Relationship Diagrams",
    "Database Design",
    "SQL Fundamentals",
    "SELECT Queries",
    "INSERT and UPDATE",
    "DELETE Queries",
    "Database Normalization",
    "Database Security",
    "Backup and Recovery"
  ],

  // NETWORKING
  Networking: [
    "Introduction to Networking",
    "Network Fundamentals",
    "LAN and WAN",
    "Network Topologies",
    "Network Devices",
    "Routers and Switches",
    "IP Addresses",
    "IPv4 and IPv6",
    "MAC Addresses",
    "OSI Model",
    "TCP/IP Model",
    "DNS and DHCP",
    "Wireless Networking",
    "Network Protocols",
    "Network Security",
    "Troubleshooting Networks"
  ],

  // CYBERSECURITY
  Cybersecurity: [
    "Introduction to Cybersecurity",
    "Security Fundamentals",
    "Information Security",
    "Confidentiality, Integrity and Availability",
    "Passwords and Authentication",
    "Multi-Factor Authentication",
    "Malware Awareness",
    "Phishing Awareness",
    "Social Engineering Awareness",
    "Online Safety",
    "Data Protection",
    "Network Security",
    "Access Control",
    "Encryption Fundamentals",
    "Security Ethics",
    "Incident Reporting"
  ],

  // OPERATING SYSTEMS
  "Operating Systems": [
    "Introduction to Operating Systems",
    "Types of Operating Systems",
    "Operating System Functions",
    "Process Management",
    "Memory Management",
    "File Management",
    "Device Management",
    "User Accounts",
    "Command Line Basics",
    "Windows Fundamentals",
    "Linux Fundamentals",
    "Mobile Operating Systems",
    "System Security",
    "System Maintenance"
  ],

  // BASIC ELECTRONICS
  "Basic Electronics": [
    "Introduction to Electronics",
    "Electrical Quantities",
    "Voltage and Current",
    "Resistance",
    "Ohm's Law",
    "Resistors",
    "Capacitors",
    "Inductors",
    "Diodes",
    "Transistors",
    "Basic Circuits",
    "Series Circuits",
    "Parallel Circuits",
    "Circuit Symbols",
    "Electrical Safety"
  ],

  // AGRICULTURE
  Agriculture: [
    "Introduction to Agriculture",
    "Branches of Agriculture",
    "Soil Formation",
    "Soil Types",
    "Soil Fertility",
    "Soil Conservation",
    "Crop Production",
    "Planting Methods",
    "Crop Management",
    "Weed Control",
    "Pest and Disease Control",
    "Livestock Production",
    "Animal Nutrition",
    "Farm Tools",
    "Farm Records",
    "Agricultural Economics",
    "Irrigation"
  ],

  // HOME SCIENCE
  "Home Science": [
    "Introduction to Home Science",
    "Food and Nutrition",
    "Balanced Diet",
    "Food Groups",
    "Food Preparation",
    "Food Preservation",
    "Kitchen Safety",
    "Clothing and Textiles",
    "Laundry",
    "Home Management",
    "Consumer Education",
    "Family Health",
    "Personal Hygiene",
    "Child Development"
  ],

  // SOCIAL STUDIES
  "Social Studies": [
    "Our Community",
    "Family and Society",
    "Citizenship",
    "National Symbols",
    "Leadership",
    "Government",
    "Kenya and Its Neighbours",
    "Physical Environment",
    "Natural Resources",
    "Transport",
    "Communication",
    "Trade",
    "Environmental Conservation"
  ],

  // SCIENCE AND TECHNOLOGY
  "Science and Technology": [
    "Living and Non-Living Things",
    "Plants",
    "Animals",
    "Human Body",
    "Health and Hygiene",
    "Food and Nutrition",
    "Matter",
    "Water",
    "Air",
    "Energy",
    "Light",
    "Sound",
    "Forces",
    "Simple Machines",
    "Electricity",
    "Weather",
    "Environmental Conservation"
  ],

  // COLLEGE COMMUNICATION
  "Communication Skills": [
    "Introduction to Communication",
    "Communication Process",
    "Verbal Communication",
    "Non-Verbal Communication",
    "Listening Skills",
    "Speaking Skills",
    "Reading Skills",
    "Academic Writing",
    "Report Writing",
    "Presentation Skills",
    "Group Communication",
    "Professional Communication",
    "Digital Communication"
  ],

  // ENTREPRENEURSHIP
  Entrepreneurship: [
    "Introduction to Entrepreneurship",
    "Entrepreneurial Skills",
    "Business Ideas",
    "Market Research",
    "Business Planning",
    "Business Models",
    "Sources of Capital",
    "Financial Management",
    "Marketing Strategies",
    "Customer Service",
    "Business Risks",
    "Innovation",
    "Business Growth"
  ],

  // PRIMARY CREATIVE ARTS
  "Creative Arts": [
    "Introduction to Art",
    "Drawing",
    "Painting",
    "Colour Theory",
    "Shapes and Patterns",
    "Music",
    "Rhythm",
    "Dance",
    "Drama",
    "Craft Making",
    "Art Appreciation"
  ],

  "Physical Education": [
    "Introduction to Physical Education",
    "Physical Fitness",
    "Warm-Up and Cool-Down",
    "Athletics",
    "Team Sports",
    "Football",
    "Volleyball",
    "Basketball",
    "Gymnastics",
    "Coordination",
    "Sportsmanship",
    "Health and Safety"
  ]
};

// DEFAULT TOPICS FOR SUBJECTS WITHOUT A SPECIFIC TOPIC LIST
const generalTopics = [
  "Introduction",
  "Basic Concepts",
  "Key Definitions",
  "Important Principles",
  "Types and Classification",
  "Main Characteristics",
  "Step-by-Step Methods",
  "Practical Examples",
  "Real-Life Applications",
  "Advantages and Disadvantages",
  "Common Challenges",
  "Revision Questions",
  "Summary"
];

// DISPLAY SUBJECTS
function displaySubjects() {
  const grid = $("subjectGrid");
  if (!grid) return;

  const subjects = subjectCatalog[activeLevel] || [];

  grid.innerHTML = "";

  subjects.forEach(subject => {
    const card = document.createElement("button");

    card.type = "button";
    card.className = "subject-card";
    card.textContent = subject;

    card.addEventListener("click", () => {
      openSubject(subject);
    });

    grid.appendChild(card);
  });
}

// OPEN A SUBJECT
function openSubject(subject) {
  activeSubject = subject;

  const panel = $("topicPanel");
  const title = $("topicTitle");
  const list = $("topicList");

  if (!panel || !title || !list) return;

  title.textContent = subject + " Topics";
  list.innerHTML = "";

  getTopics(subject).forEach(topic => {
    const item = document.createElement("button");

    item.type = "button";
    item.className = "topic-item";
    item.textContent = topic;

    item.addEventListener("click", () => {
      openTopic(subject, topic);
    });

    list.appendChild(item);
  });

  panel.hidden = false;
}

// OPEN A TOPIC

function openTopic(subject, topic) {
  const panel = $("topicPanel");
  if (!panel) return;

const lessonLibrary = {
  Algebra: {
    intro: "Algebra uses letters and symbols to represent unknown numbers and relationships. It helps us solve mathematical problems.",
    sections: [
      {
        title: "1. Important definitions",
        points: [
          "Variable: A letter representing an unknown value, such as x or y.",
          "Constant: A fixed number, such as 5 or 12.",
          "Coefficient: A number multiplying a variable. In 4x, the coefficient is 4.",
          "Expression: A mathematical phrase without an equals sign, such as 3x + 5.",
          "Equation: A statement showing that two expressions are equal, such as 2x + 4 = 10."
        ]
      },
      {
        title: "2. Simplifying expressions",
        points: [
          "Collect like terms by adding or subtracting terms with the same variable and power.",
          "Example: 3x + 2x = 5x.",
          "Example: 7a - 3a + 2 = 4a + 2.",
          "Unlike terms cannot be combined directly: 3x + 2y remains 3x + 2y."
        ]
      },
      {
        title: "3. Solving equations",
        points: [
          "The aim is to find the unknown value.",
          "Perform the same operation on both sides of an equation.",
          "Example: 2x + 4 = 10.",
          "Subtract 4 from both sides: 2x = 6.",
          "Divide both sides by 2: x = 3.",
          "Check: 2(3) + 4 = 10."
        ]
      },
      {
        title: "4. Applications of algebra",
        points: [
          "Finding unknown prices and quantities.",
          "Calculating distances, time and speed.",
          "Representing patterns and relationships.",
          "Solving problems in science, engineering and computing."
        ]
      }
    ],
    questions: [
      "What is a variable?",
      "Simplify 5x + 3x - 2x.",
      "Solve 3x + 6 = 18.",
      "Explain the difference between an expression and an equation."
    ]
  },

  Fractions: {
    intro: "A fraction represents part of a whole. It is written using a numerator and denominator.",
    sections: [
      {
        title: "1. Parts of a fraction",
        points: [
          "Numerator: The top number showing how many parts are selected.",
          "Denominator: The bottom number showing the total equal parts.",
          "Example: In 3/4, 3 is the numerator and 4 is the denominator."
        ]
      },
      {
        title: "2. Types of fractions",
        points: [
          "Proper fraction: Numerator is smaller than denominator, such as 2/5.",
          "Improper fraction: Numerator is greater than or equal to denominator, such as 7/4.",
          "Mixed number: A whole number combined with a fraction, such as 1 3/4.",
          "Equivalent fractions have the same value, such as 1/2 and 2/4."
        ]
      },
      {
        title: "3. Operations with fractions",
        points: [
          "Addition: Use a common denominator before adding numerators.",
          "Example: 1/4 + 2/4 = 3/4.",
          "Subtraction: Use a common denominator and subtract numerators.",
          "Multiplication: Multiply numerators together and denominators together.",
          "Division: Multiply the first fraction by the reciprocal of the second."
        ]
      },
      {
        title: "4. Real-life applications",
        points: [
          "Sharing food equally.",
          "Measuring ingredients in cooking.",
          "Dividing money and resources.",
          "Understanding portions and proportions."
        ]
      }
    ],
    questions: [
      "Identify the numerator in 5/8.",
      "Simplify 4/8.",
      "Calculate 1/5 + 2/5.",
      "Explain the difference between proper and improper fractions."
    ]
  },

  Percentages: {
    intro: "A percentage is a number expressed as a fraction of 100. The symbol used is %.",
    sections: [
      {
        title: "1. Meaning of percentages",
        points: [
          "Percent means per hundred.",
          "25% means 25 out of every 100.",
          "50% is equivalent to 1/2.",
          "100% represents the whole amount."
        ]
      },
      {
        title: "2. Converting percentages",
        points: [
          "To convert a percentage to a fraction, write it over 100 and simplify.",
          "Example: 40% = 40/100 = 2/5.",
          "To convert a percentage to a decimal, divide by 100.",
          "Example: 35% = 0.35."
        ]
      },
      {
        title: "3. Calculating percentages",
        points: [
          "Percentage of a quantity = Percentage / 100 × Quantity.",
          "Example: Find 20% of 500.",
          "20/100 × 500 = 100.",
          "Therefore, 20% of 500 is 100."
        ]
      },
      {
        title: "4. Applications",
        points: [
          "Calculating discounts and sale prices.",
          "Understanding examination results.",
          "Calculating interest and taxes.",
          "Comparing statistics and survey results."
        ]
      }
    ],
    questions: [
      "What does percentage mean?",
      "Convert 75% into a fraction.",
      "Find 15% of 200.",
      "Give two examples of percentages in everyday life."
    ]
  },

  Geometry: {
    intro: "Geometry is the branch of mathematics concerned with shapes, sizes, angles, lines and positions.",
    sections: [
      {
        title: "1. Basic geometric terms",
        points: [
          "Point: An exact position.",
          "Line: A straight path extending in both directions.",
          "Line segment: A part of a line with two endpoints.",
          "Angle: The space between two lines or rays meeting at a point.",
          "Polygon: A closed shape made from straight line segments."
        ]
      },
      {
        title: "2. Types of angles",
        points: [
          "Acute angle: Less than 90 degrees.",
          "Right angle: Exactly 90 degrees.",
          "Obtuse angle: Greater than 90 degrees but less than 180 degrees.",
          "Straight angle: Exactly 180 degrees.",
          "Reflex angle: Greater than 180 degrees but less than 360 degrees."
        ]
      },
      {
        title: "3. Common shapes",
        points: [
          "Triangle: A polygon with three sides.",
          "Square: Four equal sides and four right angles.",
          "Rectangle: Opposite sides equal and four right angles.",
          "Circle: A round plane shape whose points are equally distant from its centre.",
          "A polygon's properties include its sides, vertices and angles."
        ]
      },
      {
        title: "4. Area and perimeter",
        points: [
          "Area measures the surface covered by a shape.",
          "Perimeter is the total distance around a shape.",
          "Rectangle area = length × width.",
          "Rectangle perimeter = 2(length + width).",
          "Triangle area = 1/2 × base × height."
        ]
      }
    ],
    questions: [
      "Define geometry.",
      "What is the difference between area and perimeter?",
      "Name five types of geometric shapes.",
      "Find the area of a rectangle measuring 8 cm by 5 cm."
    ]
  },

  Biology: {
    intro: "Biology is the scientific study of living organisms, including plants, animals and microorganisms.",
    sections: [
      {
        title: "1. Characteristics of living things",
        points: [
          "Movement: Ability to change position or move parts of the body.",
          "Respiration: Release of energy from food within cells.",
          "Sensitivity: Ability to detect and respond to changes.",
          "Growth: Permanent increase in size and dry mass.",
          "Reproduction: Production of new organisms.",
          "Excretion: Removal of metabolic waste.",
          "Nutrition: Obtaining or making food."
        ]
      },
      {
        title: "2. Cell structure",
        points: [
          "A cell is the basic structural and functional unit of life.",
          "Cell membrane controls movement of substances into and out of the cell.",
          "Cytoplasm is where many chemical reactions take place.",
          "Nucleus contains genetic material and controls cell activities.",
          "Plant cells usually have a cell wall, chloroplasts and a large permanent vacuole.",
          "Animal cells do not have a cellulose cell wall or chloroplasts."
        ]
      },
      {
        title: "3. Nutrition",
        points: [
          "Nutrition is the process by which organisms obtain and use food.",
          "Autotrophs make their own food, usually through photosynthesis.",
          "Heterotrophs obtain nutrients by consuming other organisms or organic matter.",
          "A balanced diet contains carbohydrates, proteins, fats, vitamins, minerals, fibre and water.",
          "Carbohydrates mainly provide energy while proteins support growth and tissue repair."
        ]
      },
      {
        title: "4. Ecology",
        points: [
          "Ecology studies relationships between organisms and their environment.",
          "A habitat is the place where an organism lives.",
          "A population is a group of organisms of the same species in an area.",
          "A community consists of populations of different species living together.",
          "A food chain shows the transfer of energy between organisms."
        ]
      }
    ],
    questions: [
      "Define biology.",
      "List seven characteristics of living things.",
      "State four functions of cell structures.",
      "Explain the difference between autotrophs and heterotrophs.",
      "What is a food chain?"
    ]
  },

  Chemistry: {
    intro: "Chemistry is the study of matter, its composition, properties and the changes it undergoes.",
    sections: [
      {
        title: "1. Matter",
        points: [
          "Matter is anything that has mass and occupies space.",
          "Solid: Has a fixed shape and volume.",
          "Liquid: Has a fixed volume but takes the shape of its container.",
          "Gas: Has no fixed shape or volume.",
          "Matter is made up of tiny particles such as atoms and molecules."
        ]
      },
      {
        title: "2. Atoms and elements",
        points: [
          "An atom is the smallest unit of an element that retains its chemical identity.",
          "Protons have a positive charge.",
          "Neutrons have no electrical charge.",
          "Electrons have a negative charge.",
          "An element contains only one type of atom.",
          "The atomic number is the number of protons in an atom."
        ]
      },
      {
        title: "3. Compounds and mixtures",
        points: [
          "A compound contains two or more elements chemically combined in fixed proportions.",
          "Water is a compound made from hydrogen and oxygen.",
          "A mixture contains substances that are not chemically combined.",
          "Mixtures can often be separated using physical methods.",
          "Filtration separates an insoluble solid from a liquid."
        ]
      },
      {
        title: "4. Chemical reactions",
        points: [
          "A chemical reaction changes reactants into new substances called products.",
          "Chemical equations represent chemical reactions using symbols and formulae.",
          "A balanced chemical equation has equal numbers of each type of atom on both sides.",
          "The law of conservation of mass states that mass is conserved in a closed chemical reaction."
        ]
      }
    ],
    questions: [
      "Define chemistry.",
      "Name the three main subatomic particles.",
      "Explain the difference between an element and a compound.",
      "What is a chemical reaction?",
      "State the law of conservation of mass."
    ]
  },

  Physics: {
    intro: "Physics is the study of matter, energy, forces, motion and the laws governing the physical universe.",
    sections: [
      {
        title: "1. Measurement",
        points: [
          "Measurement involves comparing a physical quantity with an accepted standard unit.",
          "Length is measured in metres (m).",
          "Mass is measured in kilograms (kg).",
          "Time is measured in seconds (s).",
          "Temperature is commonly measured in kelvin (K) in the SI system.",
          "A physical quantity consists of a numerical value and a unit."
        ]
      },
      {
        title: "2. Motion",
        points: [
          "Distance is the total length of the path travelled.",
          "Displacement is the change in position in a particular direction.",
          "Speed = Distance / Time.",
          "Velocity is speed in a specified direction.",
          "Acceleration is the rate of change of velocity with time.",
          "SI unit of speed is metres per second (m/s)."
        ]
      },
      {
        title: "3. Forces",
        points: [
          "A force is a push or pull that can change an object's motion or shape.",
          "Force is measured in newtons (N).",
          "Friction opposes relative motion between surfaces in contact.",
          "Gravity attracts objects with mass towards one another.",
          "Newton's second law is expressed as F = ma."
        ]
      },
      {
        title: "4. Energy",
        points: [
          "Energy is the capacity to do work.",
          "Kinetic energy is energy due to motion.",
          "Potential energy is stored energy due to position or configuration.",
          "Energy can be transferred or transformed from one form to another.",
          "The law of conservation of energy states that energy cannot be created or destroyed, only transferred or transformed."
        ]
      },
      {
        title: "5. Electricity",
        points: [
          "Electric current is the rate of flow of electric charge.",
          "Current is measured in amperes (A).",
          "Voltage is measured in volts (V).",
          "Resistance is measured in ohms (Ω).",
          "Ohm's law states that V = IR for a conductor under constant physical conditions."
        ]
      }
    ],
    questions: [
      "Define physics.",
      "State the SI units of length, mass and time.",
      "Calculate the speed of an object travelling 100 metres in 20 seconds.",
      "State Newton's second law of motion.",
      "What is the difference between kinetic and potential energy?"
    ]
  },
  
  English: {
    intro: "English is a language used for communication, education, literature and professional interaction.",
    sections: [
      {
        title: "1. Parts of speech",
        points: [
          "Noun: Names a person, place, animal or thing.",
          "Pronoun: Replaces a noun, such as he, she, it and they.",
          "Verb: Shows an action or state of being.",
          "Adjective: Describes a noun.",
          "Adverb: Modifies a verb, adjective or another adverb.",
          "Preposition: Shows relationships involving place, time or direction.",
          "Conjunction: Joins words, phrases or clauses."
        ]
      },
      {
        title: "2. Sentence construction",
        points: [
          "A sentence is a group of words expressing a complete thought.",
          "A subject tells who or what the sentence is about.",
          "A predicate tells what the subject does or is.",
          "A simple sentence contains one independent clause.",
          "A compound sentence joins independent clauses.",
          "A complex sentence contains an independent clause and at least one dependent clause."
        ]
      },
      {
        title: "3. Tenses",
        points: [
          "Present tense describes current actions or general truths.",
          "Past tense describes completed actions.",
          "Future tense describes actions expected to happen.",
          "Example: I study (present), I studied (past), I will study (future).",
          "Maintain consistent tense when writing."
        ]
      },
      {
        title: "4. Comprehension and composition",
        points: [
          "Read a passage carefully before answering questions.",
          "Identify the main idea and supporting details.",
          "Use context to understand unfamiliar vocabulary.",
          "A good composition has an introduction, organized body paragraphs and a conclusion.",
          "Use correct grammar, punctuation and paragraphing."
        ]
      }
    ],
    questions: [
      "Identify the noun and verb in: The teacher explains the lesson.",
      "What is an adjective?",
      "Give examples of present, past and future tense.",
      "State three qualities of a good composition."
    ]
  },

  Kiswahili: {
    intro: "Kiswahili ni lugha inayotumika katika mawasiliano, elimu, fasihi na shughuli za kila siku.",
    sections: [
      {
        title: "1. Sarufi",
        points: [
          "Nomino: Majina ya watu, mahali, vitu au hali.",
          "Vitenzi: Maneno yanayoonyesha vitendo au hali.",
          "Vivumishi: Maneno yanayoelezea nomino.",
          "Vielezi: Maneno yanayoelezea vitenzi au vivumishi.",
          "Viwakilishi: Maneno yanayosimama badala ya nomino.",
          "Viunganishi: Maneno yanayounganisha vipashio vya lugha."
        ]
      },
      {
        title: "2. Aina za sentensi",
        points: [
          "Sentensi sahili huwa na wazo moja kuu.",
          "Sentensi ambatano huunganisha sentensi mbili au zaidi.",
          "Sentensi changamano huwa na kishazi kikuu na kishazi tegemezi.",
          "Sentensi inapaswa kuwa na maana kamili."
        ]
      },
      {
        title: "3. Nyakati",
        points: [
          "Wakati uliopo: Kitendo kinachofanyika sasa.",
          "Wakati uliopita: Kitendo kilichofanyika awali.",
          "Wakati ujao: Kitendo kitakachofanyika baadaye.",
          "Mfano: Anasoma, alisoma, atasoma."
        ]
      },
      {
        title: "4. Fasihi",
        points: [
          "Fasihi ni sanaa ya kutumia lugha kuwasilisha mawazo, hisia na ujumbe.",
          "Fasihi simulizi huwasilishwa kwa njia ya mdomo.",
          "Fasihi andishi huwasilishwa kwa maandishi.",
          "Vipengele vya fasihi ni pamoja na wahusika, mandhari, dhamira na maudhui.",
          "Methali, vitendawili na hadithi ni mifano ya fasihi simulizi."
        ]
      }
    ],
    questions: [
      "Nomino ni nini?",
      "Taja aina nne za maneno.",
      "Eleza tofauti kati ya fasihi simulizi na fasihi andishi.",
      "Toa mfano wa sentensi katika wakati uliopita."
    ]
  },

  Geography: {
    intro: "Geography is the study of the Earth, its physical features, people, environments and relationships between human activities and nature.",
    sections: [
      {
        title: "1. Branches of geography",
        points: [
          "Physical geography studies natural features and processes.",
          "Human geography studies people, settlements and economic activities.",
          "Environmental geography examines relationships between humans and their environment.",
          "Practical geography involves maps, fieldwork and geographical data."
        ]
      },
      {
        title: "2. Weather and climate",
        points: [
          "Weather describes atmospheric conditions over a short period.",
          "Climate describes average weather patterns over a long period.",
          "Elements of weather include temperature, rainfall, wind, humidity and air pressure.",
          "Climate is influenced by latitude, altitude, distance from the sea and ocean currents."
        ]
      },
      {
        title: "3. Landforms",
        points: [
          "Mountains are elevated areas of land.",
          "Plateaus are extensive areas of relatively high, level land.",
          "Valleys are low areas between hills or mountains.",
          "Plains are broad areas of relatively flat land.",
          "Rivers shape landscapes through erosion, transportation and deposition."
        ]
      },
      {
        title: "4. Maps and fieldwork",
        points: [
          "A map is a representation of an area of the Earth's surface.",
          "A map key explains the symbols used on a map.",
          "Scale shows the relationship between map distance and ground distance.",
          "A compass helps determine direction.",
          "Fieldwork involves collecting geographical information through observation and measurement."
        ]
      }
    ],
    questions: [
      "Define geography.",
      "Explain the difference between weather and climate.",
      "Name four major landforms.",
      "What is the purpose of a map key?"
    ]
  },

  History: {
    intro: "History is the study of past human events, societies, civilizations and changes over time.",
    sections: [
      {
        title: "1. Sources of history",
        points: [
          "Oral sources include stories, interviews and traditions passed between generations.",
          "Written sources include books, letters, records and newspapers.",
          "Archaeological sources include tools, pottery, buildings and remains.",
          "Linguistic evidence helps explain relationships and movements of communities.",
          "Using several sources helps historians compare evidence."
        ]
      },
      {
        title: "2. Early human societies",
        points: [
          "Early humans developed tools for survival and daily activities.",
          "Hunting and gathering were important early economic activities.",
          "Agriculture encouraged permanent settlement in many regions.",
          "Trade helped communities exchange goods, skills and ideas.",
          "Technology and social organization changed how societies developed."
        ]
      },
      {
        title: "3. African history",
        points: [
          "Africa has a long history of kingdoms, states, trade networks and civilizations.",
          "The Swahili Coast developed through local and international trade.",
          "The Great Zimbabwe civilization is known for its stone architecture.",
          "African communities had diverse political and economic systems.",
          "Historical study should consider evidence from African sources as well as external accounts."
        ]
      },
      {
        title: "4. Colonialism and independence",
        points: [
          "Colonialism involved control of one territory or people by an external power.",
          "Colonial rule affected African political, economic and social systems.",
          "African communities used different forms of resistance and negotiation.",
          "Independence movements sought self-government and political freedom.",
          "Kenya attained independence in 1963."
        ]
      }
    ],
    questions: [
      "Define history.",
      "Name four sources of historical information.",
      "Explain why archaeology is important in studying the past.",
      "In which year did Kenya attain independence?"
    ]
  },

  CRE: {
    intro: "Christian Religious Education studies Christian beliefs, teachings, values and their application in everyday life.",
    sections: [
      {
        title: "1. The Bible",
        points: [
          "The Bible is the sacred scripture of Christianity.",
          "It contains the Old Testament and New Testament.",
          "The Old Testament includes accounts of creation, prophets and the history of Israel.",
          "The New Testament focuses on Jesus Christ, the early Church and Christian teachings."
        ]
      },
      {
        title: "2. Creation",
        points: [
          "The book of Genesis describes God's creation of the universe.",
          "Human beings are presented as having responsibility for caring for creation.",
          "Creation teachings encourage respect for life and the environment.",
          "The creation account is important in understanding Christian beliefs about God."
        ]
      },
      {
        title: "3. Teachings of Jesus",
        points: [
          "Jesus taught love for God and one's neighbour.",
          "The parable of the Good Samaritan teaches compassion.",
          "The Sermon on the Mount contains teachings about humility, mercy and righteousness.",
          "Jesus encouraged forgiveness, service and care for people in need."
        ]
      },
      {
        title: "4. Christian values",
        points: [
          "Honesty means speaking and acting truthfully.",
          "Forgiveness involves letting go of resentment and seeking reconciliation.",
          "Compassion means showing concern for others.",
          "Justice involves fairness and respect for people's rights.",
          "Responsibility involves being accountable for one's actions."
        ]
      }
    ],
    questions: [
      "Name the two main divisions of the Bible.",
      "What lesson is taught by the Good Samaritan?",
      "State four Christian values.",
      "Explain the importance of forgiveness."
    ]
  },

  "Business Studies": {
    intro: "Business Studies examines business activities, trade, entrepreneurship, management and how goods and services are provided.",
    sections: [
      {
        title: "1. Meaning of business",
        points: [
          "A business is an activity involving the provision of goods or services.",
          "Goods are physical products that can be bought and sold.",
          "Services are activities provided to satisfy customer needs.",
          "Businesses may operate to earn profit or provide social benefits."
        ]
      },
      {
        title: "2. Entrepreneurship",
        points: [
          "An entrepreneur identifies opportunities and organizes resources to start or manage a business.",
          "Entrepreneurial skills include creativity, planning and decision-making.",
          "Risk-taking means making decisions despite uncertainty.",
          "Innovation involves introducing improved products, services or processes."
        ]
      },
      {
        title: "3. Factors of production",
        points: [
          "Land includes natural resources used in production.",
          "Labour is human effort used to produce goods and services.",
          "Capital includes man-made resources used in production.",
          "Enterprise involves organizing other factors and taking business risks."
        ]
      },
      {
        title: "4. Marketing and customer care",
        points: [
          "Marketing identifies customer needs and promotes products or services.",
          "Product refers to the good or service being offered.",
          "Price is the amount charged for a product.",
          "Place concerns how products reach customers.",
          "Promotion involves communicating product information to potential customers.",
          "Good customer care builds trust and encourages repeat business."
        ]
      }
    ],
    questions: [
      "Define business.",
      "Who is an entrepreneur?",
      "List the four factors of production.",
      "Explain the four elements of the marketing mix."
    ]
  },

  "Computer Studies": {
    intro: "Computer Studies explores computers, digital systems, information processing and the use of technology.",
    sections: [
      {
        title: "1. Computer fundamentals",
        points: [
          "A computer is an electronic device that accepts data, processes it and produces information.",
          "Input devices include keyboards, mice and scanners.",
          "Output devices include monitors, printers and speakers.",
          "The CPU processes instructions and controls computer operations.",
          "Storage devices preserve data for future use."
        ]
      },
      {
        title: "2. Hardware and software",
        points: [
          "Hardware refers to the physical parts of a computer.",
          "Software refers to programs and instructions that operate a computer.",
          "System software manages computer resources.",
          "Application software helps users perform specific tasks.",
          "Examples include operating systems, word processors and web browsers."
        ]
      },
      {
        title: "3. Data processing",
        points: [
          "Data consists of raw facts and figures.",
          "Information is processed data that has meaning.",
          "The data processing cycle includes input, processing, output and storage.",
          "Accurate input helps produce reliable information."
        ]
      },
      {
        title: "4. Computer security",
        points: [
          "Use strong, unique passwords to protect accounts.",
          "Keep software updated to fix security weaknesses.",
          "Avoid opening suspicious links and attachments.",
          "Back up important files regularly.",
          "Respect other people's privacy and digital information."
        ]
      }
    ],
    questions: [
      "Define a computer.",
      "Differentiate hardware from software.",
      "Give four examples of input devices.",
      "Explain the data processing cycle.",
      "State four ways of protecting computer information."
    ]
  },

  Agriculture: {
    intro: "Agriculture is the practice and science of crop production, livestock keeping and the management of agricultural resources.",
    sections: [
      {
        title: "1. Importance of agriculture",
        points: [
          "Provides food for people and animals.",
          "Creates employment and business opportunities.",
          "Supplies raw materials to industries.",
          "Contributes to national income and trade.",
          "Supports rural development."
        ]
      },
      {
        title: "2. Crop production",
        points: [
          "Land preparation creates suitable conditions for planting.",
          "Planting involves placing seeds or seedlings in the soil.",
          "Weeding reduces competition for nutrients, water and light.",
          "Irrigation supplies water when rainfall is insufficient.",
          "Harvesting involves collecting mature crops."
        ]
      },
      {
        title: "3. Soil management",
        points: [
          "Soil supports plant growth by supplying water, air and nutrients.",
          "Soil texture depends on the proportions of sand, silt and clay.",
          "Organic matter improves soil structure and fertility.",
          "Crop rotation can help manage pests and maintain soil fertility.",
          "Terracing and contour farming can reduce soil erosion."
        ]
      },
      {
        title: "4. Livestock production",
        points: [
          "Livestock farming involves keeping animals for products and services.",
          "Common livestock include cattle, goats, sheep, poultry and pigs.",
          "Animals require suitable feeding, housing and clean water.",
          "Disease prevention includes hygiene and appropriate veterinary care.",
          "Good animal welfare supports healthy livestock production."
        ]
      }
    ],
    questions: [
      "Define agriculture.",
      "State four importance of agriculture.",
      "Explain the importance of crop rotation.",
      "Name four common livestock animals.",
      "Give three methods of controlling soil erosion."
    ]
  },

  "Home Science": {
    intro: "Home Science applies knowledge and skills to improve family life, nutrition, clothing, housing and resource management.",
    sections: [
      {
        title: "1. Nutrition and health",
        points: [
          "Nutrition is the process of obtaining and using food nutrients.",
          "Carbohydrates provide energy.",
          "Proteins support growth and tissue repair.",
          "Fats provide energy and help with absorption of some vitamins.",
          "Vitamins and minerals support normal body functions.",
          "Water is essential for many processes in the body."
        ]
      },
      {
        title: "2. Food hygiene",
        points: [
          "Wash hands before preparing or eating food.",
          "Keep food preparation surfaces clean.",
          "Separate raw foods from ready-to-eat foods.",
          "Cook foods thoroughly.",
          "Store food at suitable temperatures to reduce contamination."
        ]
      },
      {
        title: "3. Clothing and textiles",
        points: [
          "Textiles are materials made from fibres.",
          "Natural fibres include cotton, wool and silk.",
          "Synthetic fibres include polyester and nylon.",
          "Clothes should be selected according to purpose, comfort and weather.",
          "Proper washing and storage help clothes last longer."
        ]
      },
      {
        title: "4. Home management",
        points: [
          "Home management involves organizing household resources.",
          "A budget helps plan income and expenditure.",
          "Time management helps complete tasks efficiently.",
          "Cleaning supports a healthy living environment.",
          "Responsible use of resources reduces waste."
        ]
      }
    ],
    questions: [
      "Define Home Science.",
      "Name four nutrients and their functions.",
      "State five food hygiene practices.",
      "Give examples of natural and synthetic fibres.",
      "Why is household budgeting important?"
    ]
  },

  ICT: {
    intro: "Information and Communication Technology involves using digital devices and systems to create, process, store and communicate information.",
    sections: [
      {
        title: "1. ICT fundamentals",
        points: [
          "ICT combines computing and communication technologies.",
          "Computers and smartphones are examples of ICT devices.",
          "Digital information can include text, images, audio and video.",
          "ICT supports education, business, health and communication."
        ]
      },
      {
        title: "2. Computer networks",
        points: [
          "A network connects devices so they can exchange information and resources.",
          "A LAN covers a limited geographical area.",
          "A WAN connects networks over large geographical areas.",
          "Routers help direct data between networks.",
          "The internet is a global network of connected computer networks."
        ]
      },
      {
        title: "3. Digital communication",
        points: [
          "Email allows electronic messages to be exchanged.",
          "Video conferencing supports live communication using audio and video.",
          "Instant messaging enables quick text communication.",
          "Digital communication should be respectful and responsible."
        ]
      },
      {
        title: "4. Digital safety",
        points: [
          "Protect personal information when using online services.",
          "Use multi-factor authentication where available.",
          "Check the reliability of online information.",
          "Recognize phishing messages and suspicious websites.",
          "Keep backups of important digital files."
        ]
      }
    ],
    questions: [
      "What does ICT stand for?",
      "Explain the difference between LAN and WAN.",
      "Name four ICT devices.",
      "What is phishing?",
      "Give four examples of responsible digital practices."
    ]
  },

  "Computer Science": {
    intro: "Computer Science studies computation, algorithms, programming, data structures and the design of computer systems.",
    sections: [
      {
        title: "1. Foundations of computer science",
        points: [
          "Computer Science studies how problems can be solved using computation.",
          "An algorithm is a clear sequence of steps for solving a problem.",
          "A program is a set of instructions written for a computer.",
          "Programming languages allow humans to express instructions in a form computers can execute."
        ]
      },
      {
        title: "2. Data representation",
        points: [
          "Computers represent information using binary digits called bits.",
          "A bit can have a value of 0 or 1.",
          "A byte consists of 8 bits.",
          "Text, images and sound are represented using digital encodings.",
          "Binary numbers use only the digits 0 and 1."
        ]
      },
      {
        title: "3. Algorithms and problem solving",
        points: [
          "Understand the problem before designing a solution.",
          "Break complex problems into smaller tasks.",
          "Pseudocode describes program logic using structured language.",
          "Flowcharts represent processes using symbols and arrows.",
          "Testing helps identify errors and verify expected results."
        ]
      },
      {
        title: "4. Data structures",
        points: [
          "An array stores a collection of values in an ordered structure.",
          "A stack follows the Last In, First Out principle.",
          "A queue follows the First In, First Out principle.",
          "A linked list connects elements using references or pointers.",
          "The choice of data structure affects how efficiently information is managed."
        ]
      }
    ],
    questions: [
      "Define Computer Science.",
      "What is an algorithm?",
      "How many bits are in one byte?",
      "Explain the difference between a stack and a queue.",
      "Why is program testing important?"
    ]
  },

  Programming: {
    intro: "Programming is the process of designing, writing, testing and maintaining instructions that computers can execute.",
    sections: [
      {
        title: "1. Programming fundamentals",
        points: [
          "A programming language is used to write instructions for computers.",
          "A variable stores a value that can be used by a program.",
          "A data type describes the kind of value being stored.",
          "Common data types include strings, integers, decimals and booleans.",
          "An operator performs an operation on values."
        ]
      },
      {
        title: "2. Control structures",
        points: [
          "Sequence executes instructions in order.",
          "Selection chooses between alternatives using conditions.",
          "Iteration repeats instructions using loops.",
          "An if statement allows a program to make decisions.",
          "Loops are useful when an operation must be repeated."
        ]
      },
      {
        title: "3. Functions",
        points: [
          "A function is a reusable block of code designed to perform a task.",
          "Parameters allow functions to receive information.",
          "Arguments are the actual values passed to parameters.",
          "A return statement sends a result back from a function.",
          "Functions help organize code and reduce repetition."
        ]
      },
      {
        title: "4. Debugging and testing",
        points: [
          "A syntax error occurs when code breaks language grammar rules.",
          "A logic error occurs when a program runs but produces an incorrect result.",
          "A runtime error occurs while a program is executing.",
          "Debugging is the process of finding and correcting errors.",
          "Testing checks whether a program behaves as expected."
        ]
      }
    ],
    questions: [
      "What is programming?",
      "Explain the purpose of a variable.",
      "Name the three basic control structures.",
      "What is a function?",
      "Differentiate syntax errors from logic errors."
    ]
  },

  "Web Development": {
    intro: "Web development is the process of creating websites and web applications that run through web browsers.",
    sections: [
      {
        title: "1. HTML",
        points: [
          "HTML stands for HyperText Markup Language.",
          "It defines the structure and content of a webpage.",
          "HTML elements are written using tags.",
          "Headings use h1 to h6 elements.",
          "Paragraphs use the p element.",
          "Links use the a element and images use the img element."
        ]
      },
      {
        title: "2. CSS",
        points: [
          "CSS stands for Cascading Style Sheets.",
          "CSS controls the appearance and layout of webpages.",
          "Selectors identify which HTML elements should be styled.",
          "Properties define styles such as colour, spacing and font size.",
          "Flexbox and Grid help create responsive layouts."
        ]
      },
      {
        title: "3. JavaScript",
        points: [
          "JavaScript adds interactivity to webpages.",
          "Variables store information.",
          "Functions organize reusable instructions.",
          "Events respond to actions such as clicks and form submissions.",
          "The DOM allows JavaScript to interact with webpage elements."
        ]
      },
      {
        title: "4. Responsive design",
        points: [
          "Responsive design allows websites to adapt to different screen sizes.",
          "Use flexible layouts instead of fixed widths wherever possible.",
          "Media queries apply styles according to screen conditions.",
          "Test websites on phones, tablets and desktop screens.",
          "Accessible design helps more people use a website."
        ]
      }
    ],
    questions: [
      "What is web development?",
      "Explain the roles of HTML, CSS and JavaScript.",
      "What is the DOM?",
      "Why is responsive design important?"
    ]
  },

  "Database Management": {
    intro: "Database management involves organizing, storing, retrieving and protecting information using database systems.",
    sections: [
      {
        title: "1. Database fundamentals",
        points: [
          "A database is an organized collection of related information.",
          "A DBMS is software used to create and manage databases.",
          "A table stores related information in rows and columns.",
          "A record is one complete row in a table.",
          "A field is an individual category of information."
        ]
      },
      {
        title: "2. Database keys",
        points: [
          "A primary key uniquely identifies each record in a table.",
          "A foreign key connects related tables.",
          "A candidate key is a field or combination of fields that can uniquely identify records.",
          "Keys help maintain relationships and data integrity."
        ]
      },
      {
        title: "3. SQL",
        points: [
          "SQL stands for Structured Query Language.",
          "SELECT retrieves information from a database.",
          "INSERT adds new records.",
          "UPDATE changes existing records.",
          "DELETE removes records.",
          "WHERE filters records according to a condition."
        ]
      },
      {
        title: "4. Database security",
        points: [
          "Authentication verifies the identity of a user.",
          "Authorization controls what an authenticated user can access.",
          "Backups help recover information after data loss.",
          "Access permissions reduce unauthorized changes.",
          "Data validation helps prevent incorrect information from being stored."
        ]
      }
    ],
    questions: [
      "Define a database.",
      "What is the purpose of a DBMS?",
      "Differentiate a primary key from a foreign key.",
      "What does SQL stand for?",
      "State four ways to protect a database."
    ]
  },

  Networking: {
    intro: "Computer networking is the connection of computers and other devices to exchange data and share resources.",
    sections: [
      {
        title: "1. Network fundamentals",
        points: [
          "A computer network connects two or more devices.",
          "A LAN covers a small geographical area such as an office.",
          "A WAN connects devices or networks over large distances.",
          "A PAN connects personal devices over a short range.",
          "Network communication uses agreed rules called protocols."
        ]
      },
      {
        title: "2. Network devices",
        points: [
          "A router forwards data between different networks.",
          "A switch connects devices within a local network.",
          "A modem connects a network to an internet service.",
          "A wireless access point allows devices to connect using Wi-Fi.",
          "Network cables provide wired connections."
        ]
      },
      {
        title: "3. IP addressing",
        points: [
          "An IP address identifies a device or network interface for communication.",
          "IPv4 addresses use 32 bits.",
          "IPv6 addresses use 128 bits.",
          "A subnet mask helps identify the network and host portions of an IPv4 address.",
          "DNS translates domain names into IP addresses."
        ]
      },
      {
        title: "4. Network protocols",
        points: [
          "TCP helps provide reliable data delivery.",
          "IP handles addressing and routing of packets.",
          "HTTP is used for transferring web resources.",
          "HTTPS protects web communication using encryption.",
          "DHCP automatically provides network configuration to devices."
        ]
      }
    ],
    questions: [
      "Define computer networking.",
      "Explain the difference between LAN and WAN.",
      "State the functions of a router and switch.",
      "What is DNS?",
      "What is the difference between HTTP and HTTPS?"
    ]
  },

  Cybersecurity: {
    intro: "Cybersecurity is the practice of protecting computers, networks, applications and information from digital threats.",
    sections: [
      {
        title: "1. Security fundamentals",
        points: [
          "Confidentiality means information is accessible only to authorized people.",
          "Integrity means information remains accurate and protected from unauthorized changes.",
          "Availability means systems and information are accessible when needed.",
          "These three principles form the CIA security triad."
        ]
      },
      {
        title: "2. Common cyber threats",
        points: [
          "Phishing uses deceptive messages to trick people into revealing information.",
          "Malware is software designed to perform harmful or unauthorized activities.",
          "Ransomware can restrict access to information until demands are made.",
          "Social engineering manipulates people into taking unsafe actions.",
          "Weak passwords can make accounts easier to compromise."
        ]
      },
      {
        title: "3. Security protection",
        points: [
          "Use strong and unique passwords.",
          "Enable multi-factor authentication.",
          "Install security updates.",
          "Back up important information.",
          "Use reputable security software.",
          "Avoid sharing confidential information with unverified sources."
        ]
      },
      {
        title: "4. Ethical cybersecurity",
        points: [
          "Cybersecurity testing must be authorized by the system owner.",
          "Only assess systems within the agreed scope.",
          "Protect information discovered during security testing.",
          "Report weaknesses responsibly to the appropriate owner.",
          "Respect privacy, laws and professional standards."
        ]
      }
    ],
    questions: [
      "Define cybersecurity.",
      "Explain the CIA security triad.",
      "What is phishing?",
      "List five ways to protect online accounts.",
      "Why is authorization important in security testing?"
    ]
  },

  "Operating Systems": {
    intro: "An operating system is system software that manages computer hardware, software resources and user interaction.",
    sections: [
      {
        title: "1. Functions of an operating system",
        points: [
          "Process management controls running programs.",
          "Memory management allocates and releases computer memory.",
          "File management organizes stored information.",
          "Device management coordinates hardware devices.",
          "User management controls access to system resources."
        ]
      },
      {
        title: "2. Types of operating systems",
        points: [
          "Desktop operating systems support personal computers.",
          "Mobile operating systems support smartphones and tablets.",
          "Server operating systems manage services for network users.",
          "Embedded operating systems operate within specialized devices.",
          "Examples include Windows, Linux, Android and macOS."
        ]
      },
      {
        title: "3. Files and processes",
        points: [
          "A file stores information under a particular name.",
          "A folder organizes files and other folders.",
          "A process is a program currently being executed.",
          "Multitasking allows an operating system to manage multiple tasks.",
          "File permissions control who can read, change or execute files."
        ]
      },
      {
        title: "4. System maintenance",
        points: [
          "Install updates to improve security and performance.",
          "Remove unnecessary files to manage storage.",
          "Back up important data.",
          "Use appropriate user permissions.",
          "Monitor system performance and resolve errors."
        ]
      }
    ],
    questions: [
      "Define an operating system.",
      "State five functions of an operating system.",
      "Differentiate a file from a process.",
      "Give four examples of operating systems.",
      "Why are system updates important?"
    ]
  },

  "Communication Skills": {
    intro: "Communication Skills involve sharing information, ideas and feelings clearly through speaking, writing, listening and non-verbal methods.",
    sections: [
      {
        title: "1. Communication process",
        points: [
          "Sender: The person who starts the communication.",
          "Message: The information being communicated.",
          "Channel: The method used to send the message.",
          "Receiver: The person receiving the message.",
          "Feedback: The response showing how the message was understood.",
          "Noise: Anything that interferes with communication."
        ]
      },
      {
        title: "2. Types of communication",
        points: [
          "Verbal communication uses spoken words.",
          "Written communication uses text and documents.",
          "Non-verbal communication uses gestures, posture and facial expressions.",
          "Visual communication uses images, charts and diagrams.",
          "Digital communication uses electronic platforms."
        ]
      },
      {
        title: "3. Effective listening",
        points: [
          "Give the speaker your attention.",
          "Avoid interrupting unnecessarily.",
          "Ask relevant questions when something is unclear.",
          "Summarize important points to confirm understanding.",
          "Respect different opinions and perspectives."
        ]
      },
      {
        title: "4. Professional communication",
        points: [
          "Use clear and respectful language.",
          "Organize written documents logically.",
          "Use an appropriate tone for the audience.",
          "Check spelling and grammar before sending messages.",
          "Maintain confidentiality when handling sensitive information."
        ]
      }
    ],
    questions: [
      "Define communication.",
      "List the main elements of the communication process.",
      "Explain three types of communication.",
      "State five qualities of an effective listener."
    ]
  },

  Entrepreneurship: {
    intro: "Entrepreneurship is the process of identifying opportunities, organizing resources and creating businesses or projects that provide value.",
    sections: [
      {
        title: "1. Entrepreneurial concepts",
        points: [
          "An entrepreneur identifies opportunities and organizes resources.",
          "A business idea describes a possible product or service.",
          "A business opportunity is an idea with potential customer demand.",
          "Innovation introduces useful improvements or new solutions.",
          "Entrepreneurs make decisions while managing uncertainty."
        ]
      },
      {
        title: "2. Business planning",
        points: [
          "A business plan explains goals and how a business will operate.",
          "Market research helps identify customers and competitors.",
          "A marketing plan explains how customers will be reached.",
          "Financial planning estimates costs, income and resources.",
          "An operations plan explains how products or services will be delivered."
        ]
      },
      {
        title: "3. Finance and budgeting",
        points: [
          "Capital is money or other resources used to start and operate a business.",
          "Revenue is money earned from business activities.",
          "Expenses are costs incurred while running a business.",
          "Profit is revenue minus expenses when revenue is greater.",
          "A budget helps control spending and plan future activities."
        ]
      },
      {
        title: "4. Business growth",
        points: [
          "Good customer service helps build customer loyalty.",
          "Quality control helps maintain product and service standards.",
          "Market research identifies changing customer needs.",
          "Record keeping supports informed business decisions.",
          "Ethical practices help build trust and a good reputation."
        ]
      }
    ],
    questions: [
      "Define entrepreneurship.",
      "What is a business plan?",
      "Differentiate revenue from profit.",
      "Explain the importance of market research.",
      "Name four qualities of a successful entrepreneur."
    ]
  },

  "Basic Electronics": {
    intro: "Basic Electronics studies electronic components, circuits and the movement and control of electrical signals.",
    sections: [
      {
        title: "1. Electrical quantities",
        points: [
          "Voltage is the electrical potential difference between two points.",
          "Current is the rate of flow of electric charge.",
          "Resistance opposes the flow of electric current.",
          "Voltage is measured in volts.",
          "Current is measured in amperes.",
          "Resistance is measured in ohms."
        ]
      },
      {
        title: "2. Electronic components",
        points: [
          "A resistor limits or controls current in a circuit.",
          "A capacitor stores electrical energy in an electric field.",
          "A diode allows current to flow mainly in one direction.",
          "An LED is a diode that emits light.",
          "A transistor can be used for switching or amplification."
        ]
      },
      {
        title: "3. Circuit fundamentals",
        points: [
          "A circuit is a complete path through which electric current can flow.",
          "A series circuit has components connected along one path.",
          "A parallel circuit has multiple paths for current.",
          "A closed circuit allows current to flow.",
          "An open circuit interrupts the path."
        ]
      },
      {
        title: "4. Electronics applications",
        points: [
          "Electronic circuits are used in phones and computers.",
          "Sensors detect changes in the environment.",
          "Control circuits manage the operation of devices.",
          "Power supplies provide electrical energy to electronic equipment.",
          "Electronic systems are used in communication, transport and industry."
        ]
      }
    ],
    questions: [
      "Define electronics.",
      "State the units of voltage, current and resistance.",
      "What is the function of a resistor?",
      "Differentiate series and parallel circuits.",
      "Give four applications of electronics."
    ]
  }

};

  
  const lesson = lessonLibrary[topic] || {
    intro: topic + " is an area of " + subject + ". Understanding it involves learning its basic concepts, important terminology, principles and practical applications.",
    sections: [
      {
        title: "1. Introduction",
        points: [
          "Understand what " + topic + " means.",
          "Learn why it is studied in " + subject + ".",
          "Identify its main areas and important concepts."
        ]
      },
      {
        title: "2. Key concepts to study",
        points: [
          "Learn the important definitions.",
          "Understand the main principles.",
          "Study relevant formulas, methods or processes.",
          "Identify how the concepts relate to one another."
        ]
      },
      {
        title: "3. Examples and applications",
        points: [
          "Find examples related to " + topic + ".",
          "Practise applying what you have learned.",
          "Connect the topic to everyday situations.",
          "Review diagrams, exercises and class notes."
        ]
      },
      {
        title: "4. Revision",
        points: [
          "Write a short summary in your own words.",
          "Review important terms.",
          "Practise questions about the topic.",
          "Identify areas that need more study."
        ]
      }
    ],
    questions: [
      "What is " + topic + "?",
      "Name two important concepts in " + topic + ".",
      "Why is " + topic + " important in " + subject + "?",
      "Give one practical application of " + topic + "."
    ]
  };

  const oldContent = $("topicNotes");
  let contentBox = oldContent;

  if (!contentBox) {
    contentBox = document.createElement("div");
    contentBox.id = "topicNotes";
    contentBox.className = "topic-notes";
    panel.appendChild(contentBox);
  }

  contentBox.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = topic;
  contentBox.appendChild(heading);

  const introduction = document.createElement("p");
  introduction.textContent = lesson.intro;
  contentBox.appendChild(introduction);

  lesson.sections.forEach(section => {
    const sectionHeading = document.createElement("h3");
    sectionHeading.textContent = section.title;
    contentBox.appendChild(sectionHeading);

    const list = document.createElement("ul");

    section.points.forEach(point => {
      const item = document.createElement("li");
      item.textContent = point;
      list.appendChild(item);
    });

    contentBox.appendChild(list);
  });

  const revisionHeading = document.createElement("h3");
  revisionHeading.textContent = "Revision Questions";
  contentBox.appendChild(revisionHeading);

  const revisionList = document.createElement("ol");

  lesson.questions.forEach(question => {
    const item = document.createElement("li");
    item.textContent = question;
    revisionList.appendChild(item);
  });

  contentBox.appendChild(revisionList);

  contentBox.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}


// LEVEL FILTER
if ($("levelFilter")) {
  $("levelFilter").addEventListener("change", event => {
    activeLevel = event.target.value || "Primary";
    displaySubjects();
  });
}

// CLOSE TOPICS
if ($("closeTopics")) {
  $("closeTopics").addEventListener("click", () => {
    if ($("topicPanel")) $("topicPanel").hidden = true;
  });
}

// NAVIGATION
document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => {
    const target = button.dataset.view;

    document.querySelectorAll("#appView .view").forEach(view => {
      view.hidden = view.id !== target;
    });

    document.querySelectorAll(".nav-btn").forEach(nav => {
      nav.classList.remove("active");
    });

    button.classList.add("active");

    if (target === "learnView") {
      displaySubjects();
    }
    if (target === "adminView") {
  loadAdminDashboard();
}
  });
});


// INITIAL SUBJECT DISPLAY
displaySubjects();
// ==========================================
// PART 3: QUIZZES AND SCORING
// ==========================================

const quizBank = {
  Mathematics: [
    {
      question: "Solve: 5 + 7 = ?",
      options: ["10", "11", "12", "13"],
      answer: 2,
      explanation: "5 + 7 = 12."
    },
    {
      question: "What is 20% of 100?",
      options: ["10", "20", "30", "40"],
      answer: 1,
      explanation: "20% of 100 is 20."
    },
    {
      question: "Solve: x + 4 = 9.",
      options: ["3", "4", "5", "6"],
      answer: 2,
      explanation: "Subtract 4 from both sides. x = 5."
    },
    {
      question: "What is the square of 6?",
      options: ["12", "24", "36", "42"],
      answer: 2,
      explanation: "6 × 6 = 36."
    }
  ],

  English: [
    {
      question: "Which word is a noun?",
      options: ["Run", "Beautiful", "Teacher", "Quickly"],
      answer: 2,
      explanation: "A teacher is a person, so it is a noun."
    },
    {
      question: "Choose the correct plural of child.",
      options: ["Childs", "Children", "Childes", "Childrens"],
      answer: 1,
      explanation: "The plural of child is children."
    },
    {
      question: "Which word is an adjective?",
      options: ["Happiness", "Beautiful", "Run", "Slowly"],
      answer: 1,
      explanation: "Beautiful describes a noun."
    }
  ],

  Biology: [
    {
      question: "What is the basic unit of life?",
      options: ["Tissue", "Organ", "Cell", "System"],
      answer: 2,
      explanation: "The cell is the basic structural and functional unit of life."
    },
    {
      question: "Which organ pumps blood?",
      options: ["Lungs", "Heart", "Kidney", "Liver"],
      answer: 1,
      explanation: "The heart pumps blood around the body."
    },
    {
      question: "Which process do green plants use to make food?",
      options: ["Respiration", "Digestion", "Photosynthesis", "Excretion"],
      answer: 2,
      explanation: "Green plants make food through photosynthesis."
    }
  ],

  ICT: [
    {
      question: "What does CPU stand for?",
      options: [
        "Central Processing Unit",
        "Computer Personal Unit",
        "Central Program Utility",
        "Control Processing User"
      ],
      answer: 0,
      explanation: "CPU stands for Central Processing Unit."
    },
    {
      question: "Which one is an input device?",
      options: ["Monitor", "Printer", "Keyboard", "Speaker"],
      answer: 2,
      explanation: "A keyboard is used to enter data into a computer."
    },
    {
      question: "Which of these is an operating system?",
      options: ["Microsoft Word", "Linux", "Google Chrome", "HTML"],
      answer: 1,
      explanation: "Linux is an operating system."
    }
  ],

  Programming: [
    {
      question: "Which symbol is commonly used for assignment in JavaScript?",
      options: ["=", "==", "!=", ">"],
      answer: 0,
      explanation: "The single equals sign assigns a value."
    },
    {
      question: "Which keyword declares a variable in JavaScript?",
      options: ["print", "let", "echo", "write"],
      answer: 1,
      explanation: "let declares a block-scoped variable."
    },
    {
      question: "Which data type represents true or false?",
      options: ["String", "Number", "Boolean", "Array"],
      answer: 2,
      explanation: "Boolean values are true or false."
    }
  ],

  "Computer Science": [
    {
      question: "What is an algorithm?",
      options: [
        "A computer screen",
        "A step-by-step solution to a problem",
        "A type of printer",
        "A programming error"
      ],
      answer: 1,
      explanation: "An algorithm is a sequence of steps for solving a problem."
    },
    {
      question: "Which one is a programming language?",
      options: ["HTML", "Python", "Wi-Fi", "CPU"],
      answer: 1,
      explanation: "Python is a programming language."
    }
  ]
};

let currentQuiz = [];
let currentQuestionIndex = 0;
let quizScore = 0;
let quizAnswers = [];

function getQuizQuestions(subject) {
  const questions = quizBank[subject];

  if (questions && questions.length) {
    return [...questions];
  }

  return [
    {
      question: "Why is " + subject + " important?",
      options: [
        "It develops knowledge and skills",
        "It has no use",
        "It prevents learning",
        "It replaces every other subject"
      ],
      answer: 0,
      explanation: subject + " helps learners develop useful knowledge and skills."
    }
  ];
}

// START QUIZ
if ($("startQuizBtn")) {
  $("startQuizBtn").addEventListener("click", () => {
    const subject = $("quizSubject").value;

    if (!subject) {
      alert("Please select a subject first.");
      return;
    }

    currentQuiz = getQuizQuestions(subject);
    currentQuestionIndex = 0;
    quizScore = 0;
    quizAnswers = [];

    showQuizQuestion();
  });
}

// DISPLAY QUESTION
function showQuizQuestion() {
  const area = $("quizArea");
  if (!area) return;

  if (currentQuestionIndex >= currentQuiz.length) {
    showQuizResults();
    return;
  }

  const question = currentQuiz[currentQuestionIndex];

  area.innerHTML = "";

  const heading = document.createElement("h3");
  heading.textContent =
    "Question " + (currentQuestionIndex + 1) +
    " of " + currentQuiz.length;

  const questionText = document.createElement("p");
  questionText.textContent = question.question;

  const optionsContainer = document.createElement("div");
  optionsContainer.className = "quiz-options";

  question.options.forEach((option, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      selectQuizAnswer(index);
    });

    optionsContainer.appendChild(button);
  });

  area.appendChild(heading);
  area.appendChild(questionText);
  area.appendChild(optionsContainer);
}

// SELECT ANSWER
function selectQuizAnswer(selectedIndex) {
  const question = currentQuiz[currentQuestionIndex];
  const correct = selectedIndex === question.answer;

  if (correct) {
    quizScore++;
  }

  quizAnswers.push({
    question: question.question,
    selected: question.options[selectedIndex],
    correct: question.options[question.answer],
    isCorrect: correct
  });

  const area = $("quizArea");
  if (!area) return;

  const feedback = document.createElement("p");

  feedback.textContent = correct
    ? "Correct! " + question.explanation
    : "Not quite. Correct answer: " +
      question.options[question.answer] +
      ". " + question.explanation;

  feedback.className = correct
    ? "quiz-correct"
    : "quiz-incorrect";

  const nextButton = document.createElement("button");

  nextButton.type = "button";
  nextButton.textContent =
    currentQuestionIndex === currentQuiz.length - 1
      ? "See Results"
      : "Next Question";

  nextButton.addEventListener("click", () => {
    currentQuestionIndex++;
    showQuizQuestion();
  });

  area.innerHTML = "";
  area.appendChild(feedback);
  area.appendChild(nextButton);
}

// SHOW RESULTS
function showQuizResults() {
  const area = $("quizArea");
  if (!area) return;

  const percentage = Math.round(
    (quizScore / currentQuiz.length) * 100
  );

  area.innerHTML = "";

  const heading = document.createElement("h2");
  heading.textContent = "Quiz Completed!";

  const score = document.createElement("p");
  score.textContent =
    "Your score: " + quizScore +
    " out of " + currentQuiz.length;

  const result = document.createElement("p");
  result.textContent = "Percentage: " + percentage + "%";

  const message = document.createElement("p");

  if (percentage >= 80) {
    message.textContent = "Excellent work! Keep learning.";
  } else if (percentage >= 50) {
    message.textContent = "Good effort. Keep practising.";
  } else {
    message.textContent = "Keep studying. You can improve.";
  }

  const retryButton = document.createElement("button");
  retryButton.type = "button";
  retryButton.textContent = "Try Again";

  retryButton.addEventListener("click", () => {
    currentQuestionIndex = 0;
    quizScore = 0;
    quizAnswers = [];
    showQuizQuestion();
  });

  area.appendChild(heading);
  area.appendChild(score);
  area.appendChild(result);
  area.appendChild(message);
  area.appendChild(retryButton);
}
// ==========================================
// PART 4: COMMUNITY POSTS AND FRIEND REQUESTS
// ==========================================

// PUBLISH COMMUNITY POST
if ($("postForm")) {
  $("postForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) {
      alert("Please log in first.");
      return;
    }

    const text = $("postText").value.trim();

    if (!text) {
      alert("Write something before publishing.");
      return;
    }

    try {
      await db.collection("posts").add({
        text: text,
        authorUid: currentUser.uid,
        authorName: currentProfile.name || "Learner",
        level: currentProfile.level || "Primary",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      $("postText").value = "";
      alert("Your post has been published!");

    } catch (error) {
      alert("Post could not be published: " + friendlyError(error));
    }
  });
}

// LOAD COMMUNITY POSTS
function startCommunityListeners() {
  if (unsubscribePosts) unsubscribePosts();

  unsubscribePosts = db.collection("posts")
    .orderBy("createdAt", "desc")
    .limit(50)
    .onSnapshot(snapshot => {
      const feed = $("feed");
      if (!feed) return;

      feed.innerHTML = "";

      if (snapshot.empty) {
        feed.textContent = "No community posts yet. Be the first to share!";
        return;
      }

      snapshot.forEach(doc => {
        const post = doc.data();

        const card = document.createElement("article");
        card.className = "post-card";

        const author = document.createElement("h3");
        author.textContent = post.authorName || "Learner";

        const level = document.createElement("small");
        level.textContent = post.level || "Learner";

        const content = document.createElement("p");
        content.textContent = post.text || "";

        card.appendChild(author);
        card.appendChild(level);
        card.appendChild(content);

        if (post.authorUid === currentUser.uid) {
          const deleteButton = document.createElement("button");
          deleteButton.type = "button";
          deleteButton.textContent = "Delete post";

          deleteButton.addEventListener("click", async () => {
            if (!confirm("Delete this post?")) return;

            try {
              await db.collection("posts").doc(doc.id).delete();
            } catch (error) {
              alert("Could not delete post: " + friendlyError(error));
            }
          });

          card.appendChild(deleteButton);
        }

        feed.appendChild(card);
      });

    }, error => {
      console.error("Community loading error:", error);
      const feed = $("feed");
      if (feed) feed.textContent =
        "Unable to load posts: " + friendlyError(error);
    });
}

// SEND FRIEND REQUEST
if ($("friendForm")) {
  $("friendForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) return;

    const email = $("friendEmail").value.trim().toLowerCase();

    if (!email) {
      alert("Enter the learner's email.");
      return;
    }

    if (email === currentUser.email.toLowerCase()) {
      alert("You cannot send a friend request to yourself.");
      return;
    }

    try {
      const users = await db.collection("users")
        .where("email", "==", email)
        .limit(1)
        .get();

      if (users.empty) {
        alert("No learner account found with that email.");
        return;
      }

      const recipient = users.docs[0];

      const existing = await db.collection("friendRequests")
        .where("senderUid", "==", currentUser.uid)
        .where("receiverUid", "==", recipient.id)
        .get();

      if (!existing.empty) {
        alert("You have already sent a request to this learner.");
        return;
      }

      await db.collection("friendRequests").add({
        senderUid: currentUser.uid,
        senderName: currentProfile.name || "Learner",
        receiverUid: recipient.id,
        receiverEmail: email,
        status: "pending",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      $("friendEmail").value = "";
      alert("Friend request sent!");

    } catch (error) {
      alert("Friend request failed: " + friendlyError(error));
    }
  });
}

// LOAD INCOMING FRIEND REQUESTS
function startFriendListeners() {
  if (unsubscribeRequests) unsubscribeRequests();
  if (unsubscribeFriends) unsubscribeFriends();

  unsubscribeRequests = db.collection("friendRequests")
    .where("receiverUid", "==", currentUser.uid)
    .where("status", "==", "pending")
    .onSnapshot(snapshot => {
      const container = $("incomingRequests");
      if (!container) return;

      container.innerHTML = "";

      if (snapshot.empty) {
        container.textContent = "No pending friend requests.";
        return;
      }

      snapshot.forEach(doc => {
        const request = doc.data();

        const card = document.createElement("div");
        card.className = "friend-request";

        const name = document.createElement("p");
        name.textContent =
          (request.senderName || "Learner") + " wants to connect.";

        const acceptButton = document.createElement("button");
        acceptButton.type = "button";
        acceptButton.textContent = "Accept";

        acceptButton.addEventListener("click", async () => {
          try {
            await db.collection("friendRequests")
              .doc(doc.id)
              .update({ status: "accepted" });
const friendshipId = [currentUser.uid, request.senderUid]
  .sort()
  .join("_");

await db.collection("friendships").doc(friendshipId).set({
  users: [currentUser.uid, request.senderUid],
  createdAt: firebase.firestore.FieldValue.serverTimestamp()
});

            alert("Friend request accepted!");

          } catch (error) {
            alert("Could not accept request: " + friendlyError(error));
          }
        });

        const declineButton = document.createElement("button");
        declineButton.type = "button";
        declineButton.textContent = "Decline";

        declineButton.addEventListener("click", async () => {
          try {
            await db.collection("friendRequests")
              .doc(doc.id)
              .update({ status: "declined" });
          } catch (error) {
            alert("Could not decline request: " + friendlyError(error));
          }
        });

        card.appendChild(name);
        card.appendChild(acceptButton);
        card.appendChild(declineButton);

        container.appendChild(card);
      });

    }, error => {
      console.error("Request loading error:", error);
    });

  // LOAD FRIENDS
  unsubscribeFriends = db.collection("friendships")
    .where("users", "array-contains", currentUser.uid)
    .onSnapshot(async snapshot => {
      const container = $("friendsList");
      if (!container) return;

      container.innerHTML = "";

      if (snapshot.empty) {
        container.textContent = "You have no connections yet.";
        return;
      }

      for (const doc of snapshot.docs) {
        const friendship = doc.data();

        const friendUid = (friendship.users || [])
          .find(uid => uid !== currentUser.uid);

        if (!friendUid) continue;

        try {
          const friendDoc = await db.collection("users")
            .doc(friendUid)
            .get();

          const friend = friendDoc.data();

          const item = document.createElement("p");
          item.textContent = friend
            ? friend.name + " (" + friend.email + ")"
            : "Connected learner";

          container.appendChild(item);

        } catch (error) {
          console.error("Could not load friend profile:", error);
        }
      }
    }, error => {
      console.error("Friends loading error:", error);
    });
}
// ==========================================
// PART 5: STUDY GROUPS
// ==========================================

// CREATE STUDY GROUP
if ($("groupForm")) {
  $("groupForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) {
      alert("Please log in first.");
      return;
    }

    const name = $("groupName").value.trim();
    const subject = $("groupSubject").value;

    if (!name || !subject) {
      alert("Enter a group name and select a subject.");
      return;
    }

    try {
      await db.collection("studyGroups").add({
        name: name,
        subject: subject,
        creatorUid: currentUser.uid,
        creatorName: currentProfile.name || "Learner",
        members: [currentUser.uid],
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      $("groupName").value = "";
      alert("Study group created!");

    } catch (error) {
      alert("Group creation failed: " + friendlyError(error));
    }
  });
}

// LOAD STUDY GROUPS
function startGroupListeners() {
  if (unsubscribeGroups) unsubscribeGroups();

  unsubscribeGroups = db.collection("studyGroups")
    .orderBy("createdAt", "desc")
    .limit(50)
    .onSnapshot(snapshot => {
      const container = $("groupsList");
      if (!container) return;

      container.innerHTML = "";

      if (snapshot.empty) {
        container.textContent =
          "No study groups yet. Create the first one!";
        return;
      }

      snapshot.forEach(doc => {
        const group = doc.data();

        const card = document.createElement("article");
        card.className = "group-card";

        const heading = document.createElement("h3");
        heading.textContent = group.name || "Study Group";

        const subject = document.createElement("p");
        subject.textContent = "Subject: " + (group.subject || "General");

        const creator = document.createElement("small");
        creator.textContent =
          "Created by " + (group.creatorName || "Learner");

        const members = Array.isArray(group.members)
          ? group.members
          : [];

        const count = document.createElement("p");
        count.textContent = "Members: " + members.length;

        card.appendChild(heading);
        card.appendChild(subject);
        card.appendChild(creator);
        card.appendChild(count);

        if (members.includes(currentUser.uid)) {
          const joined = document.createElement("p");
          joined.textContent = "You are a member.";
          card.appendChild(joined);
        } else {
          const joinButton = document.createElement("button");
          joinButton.type = "button";
          joinButton.textContent = "Join Group";

          joinButton.addEventListener("click", async () => {
            try {
              await db.collection("studyGroups")
                .doc(doc.id)
                .update({
                  members: firebase.firestore.FieldValue.arrayUnion(
                    currentUser.uid
                  )
                });

              alert("You joined the study group!");

            } catch (error) {
              alert("Could not join group: " + friendlyError(error));
            }
          });

          card.appendChild(joinButton);
        }

        container.appendChild(card);
      });

    }, error => {
      console.error("Study groups loading error:", error);
      const container = $("groupsList");
      if (container) {
        container.textContent =
          "Unable to load groups: " + friendlyError(error);
      }
    });
}

// ==========================================
// PART 6: FINAL INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  if ($("levelFilter")) {
    activeLevel = $("levelFilter").value || "Primary";
  }

  displaySubjects();

  console.log("SomaTogether JavaScript loaded successfully.");
});// ==========================================
// SOMATOGETHER - BASIC LEARNING ASSISTANT
// ==========================================

const assistantForm = document.getElementById("assistantForm");
const assistantInput = document.getElementById("assistantInput");
const assistantChat = document.getElementById("assistantChat");
const assistantStatus = document.getElementById("assistantStatus");

function addAssistantMessage(message, sender) {
  const messageDiv = document.createElement("div");

  messageDiv.className = sender === "user"
    ? "user-message"
    : "assistant-message";

  messageDiv.textContent = message;
  messageDiv.style.padding = "12px";
  messageDiv.style.margin = "10px 0";
  messageDiv.style.borderRadius = "10px";
  messageDiv.style.whiteSpace = "pre-wrap";

  if (sender === "user") {
    messageDiv.style.background = "#e9e7ff";
    messageDiv.style.marginLeft = "15%";
  } else {
    messageDiv.style.background = "#f0f7ff";
    messageDiv.style.marginRight = "15%";
  }

  assistantChat.appendChild(messageDiv);
  assistantChat.scrollTop = assistantChat.scrollHeight;
}

function getSomaAnswer(question) {
  const q = question.toLowerCase();

  if (q.includes("hello") || q.includes("hi") || q.includes("hey")) {
    return "Hello! Welcome to SomaTogether. What subject are you studying today?";
  }

  // MATHEMATICS
  if (q.includes("algebra")) {
    return "Algebra is a branch of Mathematics that uses letters and symbols to represent numbers.\n\nExample:\nIf x + 5 = 12, subtract 5 from both sides.\nTherefore, x = 7.";
  }

  if (q.includes("fraction")) {
    return "A fraction represents part of a whole.\n\nExample: 1/2 means one part out of two equal parts.\n\nTo add fractions with the same denominator, add their numerators and keep the denominator.";
  }

  if (q.includes("mathematics") || q.includes("math")) {
    return "Mathematics is the study of numbers, shapes, patterns and calculations. I can help with algebra, fractions, geometry and arithmetic.";
  }

  // BIOLOGY
  if (q.includes("photosynthesis")) {
    return "Photosynthesis is the process by which green plants use sunlight, water and carbon dioxide to make glucose (food). Oxygen is released during this process.";
  }

  if (q.includes("cell")) {
    return "A cell is the basic structural and functional unit of life.\n\nExamples of cell parts include the nucleus, cytoplasm and cell membrane.";
  }

  if (q.includes("biology")) {
    return "Biology is the scientific study of living organisms, including plants, animals and microorganisms.";
  }

  if (q.includes("respiration")) {
    return "Cellular respiration is the process by which cells release energy from glucose. In aerobic respiration, oxygen is used.";
  }

  // CHEMISTRY
  if (q.includes("atom")) {
    return "An atom is the smallest unit of an element that retains its chemical properties. It contains protons, neutrons and electrons.";
  }

  if (q.includes("periodic table")) {
    return "The periodic table organizes chemical elements according to their atomic numbers and repeating chemical properties.";
  }

  if (q.includes("chemistry")) {
    return "Chemistry is the study of matter, its properties, composition and the changes it undergoes.";
  }

  if (q.includes("acid")) {
    return "An acid is a substance that donates hydrogen ions in aqueous solution. Acids have a pH below 7.";
  }

  // PHYSICS
  if (q.includes("newton")) {
    return "Newton's laws of motion describe how forces affect the movement of objects. His second law is commonly written as F = ma.";
  }

  if (q.includes("force")) {
    return "Force is a push or pull that can change an object's motion or shape. Its SI unit is the newton (N).";
  }

  if (q.includes("physics")) {
    return "Physics is the study of matter, energy, motion and forces. It helps explain how the physical world works.";
  }

  if (q.includes("electricity")) {
    return "Electricity involves the presence and movement of electric charges. Electric current is measured in amperes (A).";
  }

  // COMPUTER STUDIES AND ICT
  if (q.includes("operating system")) {
    return "An operating system is system software that manages computer hardware and software resources.\n\nExamples include Windows, Linux, Android and macOS.";
  }

  if (q.includes("network")) {
    return "A computer network is a group of connected devices that communicate and share resources. Examples include LAN and WAN.";
  }

  if (q.includes("computer")) {
    return "A computer is an electronic device that accepts data, processes it, stores it and produces information.";
  }

  if (q.includes("ict")) {
    return "ICT stands for Information and Communication Technology. It involves using computers, networks and digital tools to process and communicate information.";
  }

  if (q.includes("hardware")) {
    return "Computer hardware refers to the physical parts of a computer, such as the keyboard, monitor, motherboard and processor.";
  }

  if (q.includes("software")) {
    return "Software is a set of programs and instructions that tell a computer what to do. Examples include operating systems and web browsers.";
  }

  // PROGRAMMING AND WEB DEVELOPMENT
  if (q.includes("javascript")) {
    return "JavaScript is a programming language commonly used to make websites interactive. It can respond to clicks, validate forms and update webpage content.";
  }

  if (q.includes("html")) {
    return "HTML stands for HyperText Markup Language. It is used to structure content on web pages, including headings, paragraphs, images and links.";
  }

  if (q.includes("css")) {
    return "CSS stands for Cascading Style Sheets. It controls the appearance of web pages, including colours, fonts, spacing and layouts.";
  }

  if (q.includes("programming") || q.includes("coding")) {
    return "Programming is the process of writing instructions that tell a computer what to do.\n\nExamples of programming languages include C, JavaScript, Python and Java.";
  }

  // ENGLISH
  if (q.includes("noun")) {
    return "A noun is a word used to name a person, place, animal or thing.\n\nExamples: teacher, school, dog and book.";
  }

  if (q.includes("verb")) {
    return "A verb is a word that expresses an action or state.\n\nExamples: run, read, write and think.";
  }

  if (q.includes("english")) {
    return "English helps us communicate through speaking, listening, reading and writing. I can help with grammar, nouns, verbs and sentence construction.";
  }

  // STUDY SUPPORT
  if (q.includes("study") || q.includes("revision")) {
    return "Here are some useful study tips:\n\n1. Set a clear study goal.\n2. Study one topic at a time.\n3. Write short notes.\n4. Practise questions.\n5. Review what you learned.";
  }

  if (q.includes("help")) {
    return "I can currently help with:\n\n• Mathematics\n• Biology\n• Chemistry\n• Physics\n• English\n• ICT and Computer Studies\n• HTML, CSS and JavaScript\n• Programming basics\n• Study tips\n\nAsk me about any of these topics!";
  }

  return "That's an interesting question! I don't have a prepared explanation for that topic yet. Try asking about Mathematics, Biology, Chemistry, Physics, English, ICT or Programming.";
}
// SOMA ASSISTANT SUBMIT HANDLER

if (assistantForm) {
  assistantForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const question = assistantInput.value.trim();

    if (!question) return;

    addAssistantMessage(question, "user");

    const answer = getSomaAnswer(question);

    addAssistantMessage(answer, "assistant");

    assistantInput.value = "";
    assistantStatus.textContent = "Soma Assistant replied.";
  });
}

// ==========================================
// SOMATOGETHER - REAL-TIME MESSAGING
// ==========================================

let activeChatId = null;
let unsubscribeChatMessages = null;
let unsubscribeChatFriends = null;

// LOAD FRIENDS INTO MESSAGES
// LOAD ADMIN DASHBOARD
async function loadAdminDashboard() {
  if (!isAdmin()) return;

  const feedbackList = $("adminFeedbackList");
  const deletionList = $("adminDeletionList");
  const status = $("adminStatus");

  status.textContent = "Loading submissions...";

  try {
    const feedback = await db.collection("feedback").get();
    const deletions = await db.collection("deletionRequests").get();

    feedbackList.textContent = "";
    deletionList.textContent = "";

    if (feedback.empty) {
      feedbackList.textContent = "No feedback submissions yet.";
    } else {
feedback.forEach(doc => {
  const data = doc.data();
  const item = document.createElement("div");
  
  const details = document.createElement("p");
  details.textContent =
    data.type + ": " + data.message +
    " | User ID: " + data.userId +
    " | Status: " + data.status;
  
  item.appendChild(details);
  
  if (data.status === "new") {
    const reviewBtn = document.createElement("button");
    reviewBtn.textContent = "Mark as Reviewed";
    
    reviewBtn.addEventListener("click", async () => {
      try {
        await db.collection("feedback")
          .doc(doc.id)
          .update({ status: "reviewed" });
        
        await loadAdminDashboard();
      } catch (error) {
        status.textContent =
          "Update failed: " + error.message;
      }
    });
    
    item.appendChild(reviewBtn);
  }
  
  feedbackList.appendChild(item);
});
    }

    if (deletions.empty) {
      deletionList.textContent = "No deletion requests yet.";
    } else {
deletions.forEach(doc => {
  const data = doc.data();
  const item = document.createElement("div");
  
  const details = document.createElement("p");
  details.textContent =
    "User ID: " + data.userId +
    " | Status: " + data.status;
  
  item.appendChild(details);
  
  if (data.status === "pending") {
    const reviewBtn = document.createElement("button");
    reviewBtn.textContent = "Mark as Reviewed";
    
    reviewBtn.addEventListener("click", async () => {
      try {
        await db.collection("deletionRequests")
          .doc(doc.id)
          .update({ status: "reviewed" });
        
        await loadAdminDashboard();
      } catch (error) {
        status.textContent =
          "Update failed: " + error.message;
      }
    });
    
    item.appendChild(reviewBtn);
  }
  
  deletionList.appendChild(item);
});
    }

    status.textContent = "Dashboard loaded successfully.";
  } catch (error) {
    console.error("Admin dashboard error:", error);
    status.textContent =
      "Could not load dashboard: " + error.message;
  }
}
let messagingPresenceRefs = [];

function startMessaging() {
  if (!currentUser) return;

  if (unsubscribeChatFriends) unsubscribeChatFriends();

  // Remove old presence listeners
  messagingPresenceRefs.forEach(item => {
    item.ref.off("value", item.handler);
  });
  messagingPresenceRefs = [];

  const friendsContainer = $("messagesFriends");
  if (!friendsContainer) return;

  friendsContainer.textContent = "Loading friends...";

  unsubscribeChatFriends = db.collection("friendships")
    .where("users", "array-contains", currentUser.uid)
    .onSnapshot(async snapshot => {
      friendsContainer.innerHTML = "";

      messagingPresenceRefs.forEach(item => {
        item.ref.off("value", item.handler);
      });
      messagingPresenceRefs = [];

      if (snapshot.empty) {
        friendsContainer.textContent = "No friends available yet.";
        return;
      }

      for (const doc of snapshot.docs) {
        const friendship = doc.data();

        const friendUid = (friendship.users || [])
          .find(uid => uid !== currentUser.uid);

        if (!friendUid) continue;

        try {
          const friendDoc = await db.collection("users")
            .doc(friendUid).get();

          if (!friendDoc.exists) continue;

          const friend = friendDoc.data();

          const button = document.createElement("button");
          button.type = "button";

          // Online/offline indicator
          const dot = document.createElement("span");
          dot.style.display = "inline-block";
          dot.style.width = "10px";
          dot.style.height = "10px";
          dot.style.borderRadius = "50%";
          dot.style.marginRight = "9px";
          dot.style.backgroundColor = "#9ca3af";

          const name = document.createElement("span");
          name.textContent = friend.name || "Learner";

          button.appendChild(dot);
          button.appendChild(name);

          // Listen for live presence updates
          const presenceRef = firebase.database()
            .ref("status/" + friendUid);

          const presenceHandler = statusSnapshot => {
            const status = statusSnapshot.val();
            const online = status && status.state === "online";

            dot.style.backgroundColor =
              online ? "#22c55e" : "#9ca3af";

            dot.title = online ? "Online" : "Offline";
          };

          presenceRef.on("value", presenceHandler);

          messagingPresenceRefs.push({
            ref: presenceRef,
            handler: presenceHandler
          });

          button.addEventListener("click", () => {
            openConversation(friendUid, friend.name || "Learner");
          });

          friendsContainer.appendChild(button);

        } catch (error) {
          console.error("Friend loading error:", error);
        }
      }

    }, error => {
      console.error("Messaging friends error:", error);
      friendsContainer.textContent = "Could not load friends.";
    });
}


// OPEN A PRIVATE CONVERSATION
async function openConversation(friendUid, friendName) {
  if (!currentUser) return;

  const chatId = [currentUser.uid, friendUid]
    .sort()
    .join("_");

  try {
    const chatRef = db.collection("chats").doc(chatId);
    const chatDoc = await chatRef.get();

    if (!chatDoc.exists) {
      await chatRef.set({
        users: [currentUser.uid, friendUid].sort(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    activeChatId = chatId;

    $("messagesHeader").textContent = "Chat with " + friendName;
    $("messagesThread").textContent = "Loading messages...";

    if (unsubscribeChatMessages) {
      unsubscribeChatMessages();
    }

    unsubscribeChatMessages = chatRef.collection("messages")
      .orderBy("createdAt", "asc")
      .onSnapshot(snapshot => {
        const thread = $("messagesThread");
        thread.innerHTML = "";

snapshot.forEach(doc => {
  const message = doc.data();
  
  const item = document.createElement("div");
  const isMine = message.senderUid === currentUser.uid;
  
  item.style.margin = "8px 0";
  item.style.padding = "10px";
  item.style.borderRadius = "10px";
  item.style.maxWidth = "85%";
  item.style.background = isMine ? "#d9fdd3" : "#eeeeee";
  item.style.marginLeft = isMine ? "auto" : "0";
  
  const text = document.createElement("p");
  
  text.textContent =
    (isMine ? "You: " : friendName + ": ") + message.text;
  
  item.appendChild(text);
  
  if (isMine) {
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete for Everyone";
    
    deleteBtn.addEventListener("click", async () => {
      const confirmed = confirm(
        "Delete this message for everyone?"
      );
      
      if (!confirmed) return;
      
      try {
        await db.collection("chats")
          .doc(activeChatId)
          .collection("messages")
          .doc(doc.id)
          .delete();
        
        $("messageStatus").textContent =
          "Message deleted for everyone.";
      } catch (error) {
        $("messageStatus").textContent =
          "Could not delete message: " + error.message;
      }
    });
    
    item.appendChild(deleteBtn);
  }
  
  thread.appendChild(item);
});

        thread.scrollTop = thread.scrollHeight;

      }, error => {
        console.error("Message loading error:", error);
        $("messageStatus").textContent =
          "Could not load messages: " + error.message;
      });

    $("messageStatus").textContent = "";

  } catch (error) {
    console.error("Conversation error:", error);
    $("messageStatus").textContent =
      "Could not open conversation: " + error.message;
  }
}

// SEND A MESSAGE
if ($("messageForm")) {
  $("messageForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !activeChatId) {
      $("messageStatus").textContent =
        "Select a friend before sending a message.";
      return;
    }

    const input = $("messageInput");
    const message = input.value.trim();

    if (!message) return;

    if (message.length > 2000) {
      $("messageStatus").textContent =
        "Messages must be 2000 characters or fewer.";
      return;
    }

    try {
      await db.collection("chats")
        .doc(activeChatId)
        .collection("messages")
        .add({
          senderUid: currentUser.uid,
          text: message,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

      input.value = "";
      $("messageStatus").textContent = "Message sent.";

    } catch (error) {
      console.error("Message sending error:", error);
      $("messageStatus").textContent =
        "Message failed: " + error.message;
    }
  });
}

// RESEND EMAIL VERIFICATION
const resendBtn = $("resendVerificationBtn");

if (resendBtn) {
  resendBtn.addEventListener("click", async () => {

    // Make sure a user is signed in
    if (!currentUser) {
      $("authMessage").textContent =
        "Please create an account or log in first.";
      return;
    }

    try {
      resendBtn.disabled = true;
      $("authMessage").textContent = "Checking your account...";

      await currentUser.reload();

      // Don't send if already verified
      if (currentUser.emailVerified) {
        $("authMessage").textContent =
          "Your email is already verified. You can log in.";
        resendBtn.hidden = true;
        return;
      }

      // Send verification email
      await currentUser.sendEmailVerification();

      $("authMessage").textContent =
        "Verification email sent successfully! Please check your inbox.";

    } catch (error) {
      $("authMessage").textContent =
        friendlyError(error);

    } finally {
      resendBtn.disabled = false;
    }
  });
}

// ACCOUNT DELETION REQUEST
const deleteAccountBtn = $("deleteAccountBtn");

if (deleteAccountBtn) {
  deleteAccountBtn.addEventListener("click", async () => {
    if (!currentUser) {
      showMessage("Please log in first.");
      return;
    }

    const confirmed = confirm(
      "Are you sure you want to request account deletion? An administrator will review your request. Your account will not be deleted immediately."
    );

    if (!confirmed) return;

    try {
      const requestRef = db.collection("deletionRequests")
        .doc(currentUser.uid);

      const existingRequest = await requestRef.get();

      if (existingRequest.exists) {
        showMessage("You have already submitted a deletion request.");
        return; 
      }

      await requestRef.set({
        userId: currentUser.uid,
        status: "pending",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      $("deletionRequestStatus").textContent =
  "Your account deletion request has been submitted for review.";
    } catch (error) {
      console.error("Deletion request error:", error);
      $("deletionRequestStatus").textContent =
  "Could not submit request: " + error.message;
    }
  });
}
// FEEDBACK FORM
const feedbackForm = $("feedbackForm");

if (feedbackForm) {
  feedbackForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser) {
      $("feedbackStatus").textContent = "Please log in first.";
      return;
    }

    const type = $("feedbackType").value;
    const message = $("feedbackMessage").value.trim();

    if (!message) return;

    try {
      await db.collection("feedback").add({
        userId: currentUser.uid,
        type: type,
        message: message,
        status: "new",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      $("feedbackStatus").textContent =
        "Thank you! Your feedback has been submitted.";

      feedbackForm.reset();

    } catch (error) {
      console.error("Feedback error:", error);

      $("feedbackStatus").textContent =
        "Could not submit feedback: " + error.message;
    }
  });
}

// SOMATOGETHER LOGIN AND SIGNUP PAGE SWITCHING

const showSignupBtn = document.getElementById("showSignupBtn");
const showLoginBtn = document.getElementById("showLoginBtn");

if (showSignupBtn) {
  showSignupBtn.addEventListener("click", function(event) {
    event.preventDefault();
    document.getElementById("loginPage").hidden = true;
    document.getElementById("signupPage").hidden = false;
  });
}

if (showLoginBtn) {
  showLoginBtn.addEventListener("click", function(event) {
    event.preventDefault();
    document.getElementById("signupPage").hidden = true;
    document.getElementById("loginPage").hidden = false;
  });
}
// ==========================================
// SOMATOGETHER - REAL AI ASSISTANT
// ==========================================

const realAssistantForm = document.getElementById("assistantForm");

if (realAssistantForm) {
  realAssistantForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    const input = document.getElementById("assistantInput");
    const status = document.getElementById("assistantStatus");
    const question = input.value.trim();

    if (!question) return;

    addAssistantMessage(question, "user");
    input.value = "";
    status.textContent = "Soma AI is thinking...";

    try {
      const response = await fetch("/.netlify/functions/ask-soma", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: question,
          level: currentProfile?.level || "General"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI connection failed.");
      }

      addAssistantMessage(data.answer, "assistant");
      status.textContent = "Soma AI replied.";

  } catch (error) {
      console.error("Soma AI error:", error);

      const fallbackAnswer = typeof getSomaAnswer === "function"
        ? getSomaAnswer(question)
        : "Soma AI is temporarily unavailable. Please explore the Learn section for study materials.";

      addAssistantMessage(fallbackAnswer, "assistant");
      status.textContent = "Showing study-library help.";
    }
  });
}
