/** Built-in starter content: one DSA problem + one concept per day. Titles only; no external links. */

export type StarterDsa = [title: string, topic: string, difficulty: 'Easy' | 'Medium' | 'Hard', pattern: string];

/** Problems grouped by topic in learning order (difficulty mixed). See STARTER_DSA for the planned order. */
const DSA_BY_TOPIC: readonly StarterDsa[] = [
  // Arrays
  ['Two Sum', 'Arrays', 'Easy', 'Hash map'],
  ['Best Time to Buy and Sell Stock', 'Arrays', 'Easy', 'One pass'],
  ['Maximum Subarray (Kadane)', 'Arrays', 'Medium', 'Kadane'],
  ['Majority Element', 'Arrays', 'Easy', 'Boyer-Moore voting'],
  ['Move Zeroes', 'Arrays', 'Easy', 'Two pointers'],
  ['Merge Sorted Array', 'Arrays', 'Easy', 'Two pointers'],
  ['Contains Duplicate', 'Arrays', 'Easy', 'Hash set'],
  ['Product of Array Except Self', 'Arrays', 'Medium', 'Prefix/suffix'],
  ['Rotate Array', 'Arrays', 'Medium', 'Reverse'],
  ['Next Permutation', 'Arrays', 'Medium', 'Permutation'],
  ['Sort Colors', 'Arrays', 'Medium', 'Dutch national flag'],
  ['Subarray Sum Equals K', 'Arrays', 'Medium', 'Prefix sum + hash map'],
  ['Merge Intervals', 'Arrays', 'Medium', 'Sorting'],
  ['Set Matrix Zeroes', 'Arrays', 'Medium', 'In-place marking'],
  ['Spiral Matrix', 'Arrays', 'Medium', 'Simulation'],
  // Strings
  ['Valid Anagram', 'Strings', 'Easy', 'Frequency count'],
  ['Valid Palindrome', 'Strings', 'Easy', 'Two pointers'],
  ['Longest Common Prefix', 'Strings', 'Easy', 'Scan'],
  ['Reverse Words in a String', 'Strings', 'Medium', 'Split/reverse'],
  ['Longest Palindromic Substring', 'Strings', 'Medium', 'Expand around center'],
  ['Group Anagrams', 'Strings', 'Medium', 'Hash map'],
  ['String to Integer (atoi)', 'Strings', 'Medium', 'Parsing'],
  // Binary search
  ['Binary Search', 'Binary Search', 'Easy', 'Classic'],
  ['Search Insert Position', 'Binary Search', 'Easy', 'Lower bound'],
  ['Find First and Last Position of Element in Sorted Array', 'Binary Search', 'Medium', 'Bounds'],
  ['Search in Rotated Sorted Array', 'Binary Search', 'Medium', 'Modified binary search'],
  ['Find Minimum in Rotated Sorted Array', 'Binary Search', 'Medium', 'Modified binary search'],
  ['Koko Eating Bananas', 'Binary Search', 'Medium', 'Binary search on answer'],
  ['Median of Two Sorted Arrays', 'Binary Search', 'Hard', 'Partition'],
  // Two pointers / sliding window
  ['3Sum', 'Two Pointers', 'Medium', 'Sort + two pointers'],
  ['Container With Most Water', 'Two Pointers', 'Medium', 'Two pointers'],
  ['Trapping Rain Water', 'Two Pointers', 'Hard', 'Two pointers'],
  ['Longest Substring Without Repeating Characters', 'Sliding Window', 'Medium', 'Window + set'],
  ['Minimum Window Substring', 'Sliding Window', 'Hard', 'Window + counts'],
  ['Longest Repeating Character Replacement', 'Sliding Window', 'Medium', 'Window'],
  ['Sliding Window Maximum', 'Sliding Window', 'Hard', 'Monotonic deque'],
  // Linked list
  ['Reverse Linked List', 'Linked List', 'Easy', 'Pointer reversal'],
  ['Middle of the Linked List', 'Linked List', 'Easy', 'Slow/fast'],
  ['Linked List Cycle', 'Linked List', 'Easy', 'Floyd'],
  ['Merge Two Sorted Lists', 'Linked List', 'Easy', 'Merge'],
  ['Remove Nth Node From End of List', 'Linked List', 'Medium', 'Two pointers'],
  ['Palindrome Linked List', 'Linked List', 'Easy', 'Reverse half'],
  ['Add Two Numbers', 'Linked List', 'Medium', 'Carry'],
  ['Intersection of Two Linked Lists', 'Linked List', 'Easy', 'Two pointers'],
  ['Linked List Cycle II', 'Linked List', 'Medium', 'Floyd'],
  ['Copy List with Random Pointer', 'Linked List', 'Medium', 'Hash map / interleave'],
  ['Reverse Nodes in k-Group', 'Linked List', 'Hard', 'Pointer reversal'],
  // Stack & queue
  ['Valid Parentheses', 'Stack & Queue', 'Easy', 'Stack'],
  ['Min Stack', 'Stack & Queue', 'Medium', 'Design'],
  ['Implement Queue using Stacks', 'Stack & Queue', 'Easy', 'Two stacks'],
  ['Next Greater Element I', 'Stack & Queue', 'Easy', 'Monotonic stack'],
  ['Daily Temperatures', 'Stack & Queue', 'Medium', 'Monotonic stack'],
  ['Largest Rectangle in Histogram', 'Stack & Queue', 'Hard', 'Monotonic stack'],
  ['LRU Cache', 'Stack & Queue', 'Medium', 'Hash map + DLL'],
  // Recursion & backtracking
  ['Subsets', 'Backtracking', 'Medium', 'Include/exclude'],
  ['Permutations', 'Backtracking', 'Medium', 'Backtracking'],
  ['Combination Sum', 'Backtracking', 'Medium', 'Backtracking'],
  ['Letter Combinations of a Phone Number', 'Backtracking', 'Medium', 'Backtracking'],
  ['Generate Parentheses', 'Backtracking', 'Medium', 'Backtracking'],
  ['Word Search', 'Backtracking', 'Medium', 'DFS'],
  ['N-Queens', 'Backtracking', 'Hard', 'Backtracking'],
  // Trees
  ['Maximum Depth of Binary Tree', 'Trees', 'Easy', 'DFS'],
  ['Invert Binary Tree', 'Trees', 'Easy', 'DFS'],
  ['Same Tree', 'Trees', 'Easy', 'DFS'],
  ['Binary Tree Level Order Traversal', 'Trees', 'Medium', 'BFS'],
  ['Diameter of Binary Tree', 'Trees', 'Easy', 'DFS height'],
  ['Validate Binary Search Tree', 'Trees', 'Medium', 'Range check'],
  ['Lowest Common Ancestor of a Binary Tree', 'Trees', 'Medium', 'DFS'],
  ['Kth Smallest Element in a BST', 'Trees', 'Medium', 'Inorder'],
  ['Binary Tree Right Side View', 'Trees', 'Medium', 'BFS'],
  ['Construct Binary Tree from Preorder and Inorder Traversal', 'Trees', 'Medium', 'Divide and conquer'],
  ['Serialize and Deserialize Binary Tree', 'Trees', 'Hard', 'BFS/DFS'],
  ['Binary Tree Maximum Path Sum', 'Trees', 'Hard', 'DFS'],
  // Heap
  ['Kth Largest Element in an Array', 'Heap', 'Medium', 'Heap'],
  ['Top K Frequent Elements', 'Heap', 'Medium', 'Heap / bucket'],
  ['Merge k Sorted Lists', 'Heap', 'Hard', 'Min-heap'],
  ['Find Median from Data Stream', 'Heap', 'Hard', 'Two heaps'],
  ['Task Scheduler', 'Heap', 'Medium', 'Greedy + heap'],
  // Graphs
  ['Number of Islands', 'Graphs', 'Medium', 'DFS/BFS'],
  ['Clone Graph', 'Graphs', 'Medium', 'DFS + map'],
  ['Rotting Oranges', 'Graphs', 'Medium', 'Multi-source BFS'],
  ['Course Schedule', 'Graphs', 'Medium', 'Topological sort'],
  ['Pacific Atlantic Water Flow', 'Graphs', 'Medium', 'Multi-source DFS'],
  ['Word Ladder', 'Graphs', 'Hard', 'BFS'],
  ['Network Delay Time', 'Graphs', 'Medium', 'Dijkstra'],
  ['Number of Connected Components in an Undirected Graph', 'Graphs', 'Medium', 'Union-find'],
  ['Cheapest Flights Within K Stops', 'Graphs', 'Medium', 'Bellman-Ford / BFS'],
  // Greedy
  ['Jump Game', 'Greedy', 'Medium', 'Greedy reach'],
  ['Jump Game II', 'Greedy', 'Medium', 'Greedy'],
  ['Gas Station', 'Greedy', 'Medium', 'Greedy'],
  ['Non-overlapping Intervals', 'Greedy', 'Medium', 'Interval scheduling'],
  ['Partition Labels', 'Greedy', 'Medium', 'Greedy'],
  // Dynamic programming
  ['Climbing Stairs', 'Dynamic Programming', 'Easy', '1D DP'],
  ['House Robber', 'Dynamic Programming', 'Medium', '1D DP'],
  ['Coin Change', 'Dynamic Programming', 'Medium', 'Unbounded knapsack'],
  ['Longest Increasing Subsequence', 'Dynamic Programming', 'Medium', 'DP / patience'],
  ['Unique Paths', 'Dynamic Programming', 'Medium', '2D DP'],
  ['Longest Common Subsequence', 'Dynamic Programming', 'Medium', '2D DP'],
  ['Word Break', 'Dynamic Programming', 'Medium', '1D DP'],
  ['Partition Equal Subset Sum', 'Dynamic Programming', 'Medium', '0/1 knapsack'],
  ['Edit Distance', 'Dynamic Programming', 'Medium', '2D DP'],
  ['Decode Ways', 'Dynamic Programming', 'Medium', '1D DP'],
  ['Maximum Product Subarray', 'Dynamic Programming', 'Medium', 'DP'],
  ['Palindromic Substrings', 'Dynamic Programming', 'Medium', 'Expand / DP'],
  ['Best Time to Buy and Sell Stock with Cooldown', 'Dynamic Programming', 'Medium', 'State DP'],
  ['Regular Expression Matching', 'Dynamic Programming', 'Hard', '2D DP'],
  // Bit manipulation & misc
  ['Single Number', 'Bit Manipulation', 'Easy', 'XOR'],
  ['Number of 1 Bits', 'Bit Manipulation', 'Easy', 'Bit tricks'],
  ['Counting Bits', 'Bit Manipulation', 'Easy', 'DP + bits'],
  ['Missing Number', 'Bit Manipulation', 'Easy', 'XOR / sum'],
  ['Power of Two', 'Bit Manipulation', 'Easy', 'Bit trick'],
  ['Implement Trie (Prefix Tree)', 'Tries', 'Medium', 'Trie'],
  ['Design Add and Search Words Data Structure', 'Tries', 'Medium', 'Trie + DFS'],
];

/** Fundamentals done before any interview-style problem. */
const DSA_BASICS: readonly StarterDsa[] = [
  ['Largest Element in an Array', 'Basics', 'Easy', 'Linear scan'],
  ['Second Largest Element in an Array', 'Basics', 'Easy', 'Linear scan'],
  ['Check if Array Is Sorted', 'Basics', 'Easy', 'Linear scan'],
  ['Reverse an Array', 'Basics', 'Easy', 'Two pointers'],
  ['Linear Search', 'Basics', 'Easy', 'Linear scan'],
  ['Count Digits of a Number', 'Math', 'Easy', 'Digit extraction'],
  ['Palindrome Number', 'Math', 'Easy', 'Digit extraction'],
  ['GCD of Two Numbers', 'Math', 'Easy', 'Euclid'],
  ['Check Prime Number', 'Math', 'Easy', 'Loop to sqrt(n)'],
  ['Print All Divisors', 'Math', 'Easy', 'Loop to sqrt(n)'],
  ['Factorial using Recursion', 'Recursion', 'Easy', 'Recursion basics'],
  ['Fibonacci Number', 'Recursion', 'Easy', 'Recursion / DP'],
  ['Reverse an Array using Recursion', 'Recursion', 'Easy', 'Recursion basics'],
  ['Count Frequency of Elements (Hashing)', 'Hashing', 'Easy', 'Hash map'],
  ['Selection Sort', 'Sorting', 'Easy', 'Sorting basics'],
  ['Bubble Sort', 'Sorting', 'Easy', 'Sorting basics'],
  ['Insertion Sort', 'Sorting', 'Easy', 'Sorting basics'],
  ['Merge Sort', 'Sorting', 'Medium', 'Divide and conquer'],
  ['Quick Sort', 'Sorting', 'Medium', 'Partition'],
  ['Remove Duplicates from Sorted Array', 'Arrays', 'Easy', 'Two pointers'],
  ['Left Rotate Array by One', 'Arrays', 'Easy', 'Shift'],
  ['Max Consecutive Ones', 'Arrays', 'Easy', 'Counting'],
  ['Union of Two Sorted Arrays', 'Arrays', 'Easy', 'Two pointers'],
];

/** Titles that were renamed to match LeetCode exactly (old title -> new title). Existing data is migrated. */
export const LEGACY_DSA_TITLES: Readonly<Record<string, string>> = {
  'Find First and Last Position in Sorted Array': 'Find First and Last Position of Element in Sorted Array',
  'Maximum Sliding Window': 'Sliding Window Maximum',
  'Construct Binary Tree from Preorder and Inorder': 'Construct Binary Tree from Preorder and Inorder Traversal',
  'Number of Connected Components': 'Number of Connected Components in an Undirected Graph',
  'Next Greater Element': 'Next Greater Element I',
};

/** Fundamentals band, planned before any interview-style problem. */
export const DSA_BASICS_TITLES: ReadonlySet<string> = new Set(DSA_BASICS.map((p) => p[0]));

/**
 * Planned order: fundamentals first, then every Easy problem, then Medium, then Hard,
 * keeping topic order inside each band so the difficulty ramps up gradually.
 */
export const STARTER_DSA: readonly StarterDsa[] = [
  ...DSA_BASICS,
  ...DSA_BY_TOPIC.filter((p) => p[2] === 'Easy'),
  ...DSA_BY_TOPIC.filter((p) => p[2] === 'Medium'),
  ...DSA_BY_TOPIC.filter((p) => p[2] === 'Hard'),
];

export const APTITUDE_TOPICS: ReadonlyArray<{ category: string; topics: readonly string[] }> = [
  { category: 'Quant', topics: ['Percentages', 'Ratio and proportion', 'Profit and loss', 'Time and work', 'Time, speed and distance', 'Averages', 'Simple and compound interest', 'Number system and divisibility', 'HCF and LCM', 'Mixtures and alligations', 'Ages', 'Permutations and combinations', 'Probability', 'Pipes and cisterns', 'Mensuration', 'Data interpretation: tables and charts'] },
  { category: 'Logical', topics: ['Number and letter series', 'Coding-decoding', 'Blood relations', 'Direction sense', 'Seating arrangement: linear', 'Seating arrangement: circular', 'Syllogisms', 'Statements and conclusions', 'Puzzles', 'Data sufficiency', 'Clocks and calendars', 'Venn diagrams', 'Odd one out and analogies'] },
  { category: 'Verbal', topics: ['Reading comprehension', 'Subject-verb agreement and tenses', 'Sentence correction', 'Para jumbles', 'Fill in the blanks', 'Synonyms and antonyms', 'Idioms and phrases', 'Error spotting', 'Sentence completion', 'Vocabulary: word roots'] },
];

/** Aptitude topics interleaved Quant, Logical, Verbal, Quant, ... so each day mixes categories. */
function aptitudeTopicList(): Array<[string, 'low' | 'medium' | 'high']> {
  const out: Array<[string, 'low' | 'medium' | 'high']> = [];
  const longest = Math.max(...APTITUDE_TOPICS.map((c) => c.topics.length));
  for (let i = 0; i < longest; i++) {
    for (const c of APTITUDE_TOPICS) if (c.topics[i]) out.push([`${c.category}: ${c.topics[i]}`, 'medium']);
  }
  return out;
}

/** Which daily/weekly slot a subject's topics feed. */
export type PlanQueue = 'core' | 'sql' | 'aptitude' | 'projects' | 'hr';

export interface StarterSubject {
  name: string;
  category: string;
  queue: PlanQueue;
  topics: Array<[title: string, priority: 'low' | 'medium' | 'high']>;
}

const h = 'high' as const;
const m = 'medium' as const;
const l = 'low' as const;

export const STARTER_SUBJECTS: readonly StarterSubject[] = [
  {
    name: 'OOP',
    category: 'Core CS',
    queue: 'core',
    topics: [
      ['Classes and objects', h], ['Four pillars of OOP overview', h], ['Encapsulation and access modifiers', h],
      ['Abstraction: abstract classes vs interfaces', h], ['Inheritance and its types', h],
      ['Polymorphism: compile-time vs runtime', h], ['Method overloading vs overriding', h],
      ['Constructors and destructors', m], ['this and super keywords', m], ['Static members and methods', m],
      ['Virtual functions and vtable', h], ['Diamond problem and multiple inheritance', m],
      ['Association, aggregation and composition', h], ['Composition vs inheritance', h],
      ['Coupling and cohesion', m], ['Shallow copy vs deep copy', m], ['Immutable classes', l],
      ['Exception handling', m], ['Generics and templates', l], ['Memory management and garbage collection', m],
      ['SOLID: Single Responsibility', h], ['SOLID: Open/Closed', h], ['SOLID: Liskov Substitution', h],
      ['SOLID: Interface Segregation', h], ['SOLID: Dependency Inversion', h],
      ['Design pattern: Singleton', h], ['Design pattern: Factory', h], ['Design pattern: Observer', m],
      ['Design pattern: Strategy', m], ['Design pattern: Builder', m], ['Design pattern: Decorator', l],
    ],
  },
  {
    name: 'DBMS',
    category: 'Core CS',
    queue: 'core',
    topics: [
      ['DBMS vs file system', m], ['Three-schema architecture and data independence', m], ['ER model and ER diagrams', h],
      ['Keys: primary, candidate, super, foreign', h], ['Integrity constraints', m], ['Relational algebra basics', m],
      ['SQL: DDL, DML, DCL, TCL', h], ['DELETE vs TRUNCATE vs DROP', h], ['SQL joins', h],
      ['Subqueries and CTEs', h], ['GROUP BY, HAVING and aggregates', h], ['Window functions', m],
      ['Views', m], ['Indexes and B+ trees', h], ['Clustered vs non-clustered index', h],
      ['Functional dependencies', h], ['Normalization: 1NF, 2NF, 3NF', h], ['BCNF and higher normal forms', m],
      ['Denormalization trade-offs', m], ['Transactions and ACID', h], ['Concurrency problems', h],
      ['Isolation levels', h], ['Locking and two-phase locking', m], ['Deadlocks in databases', m],
      ['Serializability and schedules', m], ['MVCC', l], ['Recovery, logging and write-ahead log', m],
      ['Triggers and stored procedures', m], ['Query processing and execution plans', m],
      ['Partitioning, sharding and replication', m], ['CAP theorem', m], ['SQL vs NoSQL', h],
    ],
  },
  {
    name: 'Operating Systems',
    category: 'Core CS',
    queue: 'core',
    topics: [
      ['Process vs thread', h], ['Process states and PCB', h], ['Context switching', m], ['fork(), exec() and system calls', m],
      ['Kernel mode vs user mode', m], ['Monolithic vs microkernel', l], ['CPU scheduling: FCFS, SJF, priority', h],
      ['CPU scheduling: round robin and multilevel queues', h], ['Critical section and race conditions', h],
      ['Mutex vs semaphore', h], ['Classical sync problems: producer-consumer, readers-writers', h],
      ['Dining philosophers problem', m], ['Deadlock: conditions and handling', h], ['Banker\'s algorithm', m],
      ['Paging and address translation', h], ['Segmentation and fragmentation', m], ['Virtual memory and demand paging', h],
      ['Page replacement algorithms: FIFO, LRU, optimal', h], ['Thrashing and working set', m], ['Inter-process communication', m],
      ['Multithreading models', l], ['Zombie and orphan processes', m], ['File systems and allocation methods', m],
      ['Disk scheduling algorithms', m], ['Interrupts and I/O handling', l], ['Cache and memory hierarchy', m], ['Booting process', l],
    ],
  },
  {
    name: 'Computer Networks',
    category: 'Core CS',
    queue: 'core',
    topics: [
      ['OSI model layers', h], ['TCP/IP model', h], ['IP addressing and subnetting', h], ['IPv4 vs IPv6', m],
      ['TCP vs UDP', h], ['TCP three-way handshake and teardown', h], ['Flow control and sliding window', m],
      ['Congestion control', m], ['DNS: how name resolution works', h], ['HTTP: methods and status codes', h],
      ['HTTP vs HTTPS and TLS basics', h], ['What happens when you type a URL', h], ['Cookies, sessions and JWT', m],
      ['ARP and DHCP', m], ['NAT', m], ['Hub, switch and router', m], ['MAC address vs IP address', m],
      ['Routing: distance vector vs link state', m], ['Error detection: parity, checksum, CRC', l],
      ['Ethernet and CSMA/CD', l], ['Sockets and ports', m], ['Load balancing and CDN', m],
      ['Proxy, firewall and VPN', l], ['WebSockets vs HTTP polling', l], ['Latency, bandwidth and throughput', m],
    ],
  },
  {
    name: 'SQL Practice',
    category: 'Core CS',
    queue: 'sql',
    topics: [
      ['SELECT, WHERE, ORDER BY, LIMIT queries', h], ['Aggregates with GROUP BY and HAVING', h], ['INNER and LEFT JOIN problems', h],
      ['Self joins and multi-table joins', h], ['Subqueries: IN, EXISTS, correlated', h], ['Second highest salary and Nth-highest patterns', h],
      ['Find duplicates and delete duplicates', h], ['CASE WHEN and conditional aggregation', m], ['Window functions: ROW_NUMBER, RANK, DENSE_RANK', h],
      ['Running totals and LAG/LEAD', m], ['CTEs and recursive CTEs', m], ['Date functions and string functions', m],
      ['UNION, INTERSECT, EXCEPT', m], ['Design a schema from requirements', h], ['Optimize a slow query with indexes', m],
    ],
  },
  {
    name: 'Aptitude',
    category: 'Aptitude',
    queue: 'aptitude',
    topics: aptitudeTopicList(),
  },
  {
    name: 'Projects & Resume',
    category: 'Placement skills',
    queue: 'projects',
    topics: [
      ['Write a one-page resume (ATS friendly)', h], ['Clean up GitHub: profile README and pinned repos', h],
      ['Pick or finish your main project', h], ['Write a clear README with screenshots', m],
      ['Deploy a project so it has a live link', m], ['Document the project architecture and tech choices', h],
      ['Add tests or error handling to the project', m], ['Prepare a 2-minute project explanation', h],
      ['Create a LinkedIn profile and connect with alumni', m], ['Quantify resume bullet points with numbers', m],
      ['Second project: plan and start', m], ['Final resume review with a senior or mentor', h],
    ],
  },
  {
    name: 'HR & Communication',
    category: 'Placement skills',
    queue: 'hr',
    topics: [
      ['Tell me about yourself (60-90 seconds)', h], ['Strengths and weaknesses answers', h], ['Why this company / why this role', h],
      ['Explain your project to a non-technical person', h], ['STAR method for behavioural questions', h],
      ['Handling failure and conflict questions', m], ['Where do you see yourself in 5 years', m],
      ['Group discussion basics and practice', m], ['Professional email and LinkedIn messaging', l],
      ['Questions to ask the interviewer', m], ['Body language and virtual interview setup', l], ['Salary and offer discussion basics', l],
    ],
  },
];

/** Daily habits added to every planned day. */

/** Weekly habits keyed by weekday (0 = Sunday ... 6 = Saturday). */
export const WEEKLY_HABITS: Record<number, Array<{ title: string; minutes: number; module: string }>> = {
  6: [{ title: 'Weekly timed mock test or coding contest (90 min)', minutes: 90, module: 'mock' }],
  0: [
    { title: 'Project / resume work: build, polish or document one thing', minutes: 60, module: 'project' },
    { title: 'Mock interview: explain 3 concepts aloud as if to an interviewer', minutes: 30, module: 'interview' },
    { title: 'Weekly review: check progress, plan next week', minutes: 15, module: 'review' },
  ],
};
