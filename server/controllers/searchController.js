const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Note = require('../models/Note');
const Video = require('../models/Video');
const Order = require('../models/Order');

// Common Indian academic abbreviations / aliases for smarter search
const ALIASES = {
  cs: ['cse', 'computer science', 'computer'],
  cse: ['computer science', 'cs', 'b.tech'],
  it: ['information technology', 'computer'],
  dsa: ['data structures', 'algorithms', 'data structure'],
  dbms: ['database', 'sql'],
  os: ['operating system', 'operating systems'],
  cn: ['computer networks', 'networking'],
  ai: ['artificial intelligence', 'ai & ml'],
  ml: ['machine learning', 'ai & ml'],
  btech: ['b.tech', 'engineering'],
  be: ['b.e.', 'engineering'],
  mtech: ['m.tech', 'engineering'],
  bca: ['computer applications', 'bca'],
  mca: ['computer applications', 'mca'],
  bcom: ['b.com', 'commerce'],
  mcom: ['m.com', 'commerce'],
  bsc: ['b.sc', 'science'],
  msc: ['m.sc', 'science'],
  ba: ['b.a.', 'arts'],
  ma: ['m.a.', 'arts'],
  bpharm: ['b.pharm', 'pharmacy'],
  dpharm: ['d.pharm', 'pharmacy'],
  mbbs: ['medical', 'mbbs'],
  mba: ['management', 'mba'],
  bba: ['management', 'bba'],
  bed: ['b.ed', 'education'],
  llb: ['law', 'llb'],
  maths: ['mathematics', 'math'],
  math: ['mathematics', 'maths'],
  phy: ['physics'],
  chem: ['chemistry'],
  bio: ['biology'],
  eng: ['english'],
  eco: ['economics'],
  acc: ['accounting', 'accountancy'],
  pol: ['political science'],
  hist: ['history'],
  geo: ['geography'],
  psych: ['psychology'],
  pyq: ['pyqs', 'previous year'],
  pyqs: ['pyq', 'previous year'],
  ncert: ['cbse'],
  up: ['up board', 'upmsp'],
  bihar: ['bihar board', 'bseb'],
  mp: ['mp board', 'mpbse'],
  maharashtra: ['maharashtra board', 'msbshse'],
  rajasthan: ['rajasthan board', 'rbse'],
  polytechnic: ['diploma', 'polytechnic'],
  govt: ['upsc', 'ssc', 'banking', 'government'],
  ias: ['upsc'],
  '10th': ['10', 'class 10'],
  '12th': ['12', 'class 12'],
  '11th': ['11', 'class 11'],
  '9th': ['9', 'class 9'],
  '8th': ['8', 'class 8'],
  '10': ['cbse', 'icse', 'school'],
  '12': ['cbse', 'icse', 'school']
};

const normalize = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const levenshtein = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 4;

  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
};

const expandTokens = (query) => {
  const clean = normalize(query);
  const rawTokens = clean.split(' ').filter((t) => t.length >= 1);
  const expanded = new Set(rawTokens);

  rawTokens.forEach((token) => {
    const compact = token.replace(/\./g, '');
    if (ALIASES[token]) ALIASES[token].forEach((a) => expanded.add(normalize(a)));
    if (ALIASES[compact]) ALIASES[compact].forEach((a) => expanded.add(normalize(a)));
  });

  // Also check compact full query (e.g. "b tech" -> "btech")
  const compactQuery = clean.replace(/\s+/g, '');
  if (ALIASES[compactQuery]) {
    ALIASES[compactQuery].forEach((a) => expanded.add(normalize(a)));
  }

  return { clean, rawTokens, expanded: Array.from(expanded) };
};

const scoreText = (fields, queryInfo) => {
  const { clean, rawTokens, expanded } = queryInfo;
  if (!clean) return { score: 0, exact: false };

  const primary = normalize(fields[0] || '');
  const full = fields.map((f) => normalize(f)).join(' ');
  const fullWords = full.split(' ').filter(Boolean);

  let score = 0;
  let exact = false;

  // Exact full match on primary field
  if (primary === clean) {
    score += 120;
    exact = true;
  } else if (primary.startsWith(clean)) {
    score += 90;
    exact = true;
  } else if (primary.includes(clean)) {
    score += 75;
    exact = true;
  } else if (full.includes(clean)) {
    score += 55;
    exact = true;
  }

  // Raw query token matching
  let matchedRaw = 0;
  rawTokens.forEach((token) => {
    if (token.length < 2) return;
    if (primary.includes(token)) {
      score += 22;
      matchedRaw += 1;
    } else if (full.includes(token)) {
      score += 14;
      matchedRaw += 1;
    } else {
      // Fuzzy Levenshtein check against words in candidate
      let bestDist = 4;
      for (const w of fullWords) {
        if (w.length < 3) continue;
        const d = levenshtein(token, w);
        if (d < bestDist) bestDist = d;
        if (bestDist === 1) break;
      }
      const maxAllowed = token.length >= 6 ? 2 : 1;
      if (bestDist <= maxAllowed) {
        score += bestDist === 1 ? 12 : 7;
        matchedRaw += 0.7;
      }
    }
  });

  // Alias / expanded keyword matching (for related results)
  expanded.forEach((term) => {
    if (rawTokens.includes(term) || term.length < 2) return;
    if (primary.includes(term)) {
      score += 18;
    } else if (full.includes(term)) {
      score += 10;
    }
  });

  if (rawTokens.length > 0 && matchedRaw >= rawTokens.length) {
    exact = true;
  }

  return { score, exact };
};

// Sanitize paid note so URLs are never leaked in search results
const sanitizeNote = (noteDoc, purchasedSet, isAdmin) => {
  const note = noteDoc.toObject ? noteDoc.toObject() : { ...noteDoc };
  const price = Number(note.price || 0);
  const isFree = price <= 0;
  const isPurchased = isFree || isAdmin || purchasedSet.has(String(note._id));

  if (isPurchased) {
    return { ...note, price, isFree, isPurchased: true, isLocked: false };
  }

  const plain = (note.content || '').replace(/<[^>]*>?/gm, '');
  return {
    ...note,
    price,
    isFree: false,
    isPurchased: false,
    isLocked: true,
    fileUrl: '',
    content: note.previewText || (plain ? `${plain.slice(0, 120)}...` : 'Purchase to unlock PDF & email delivery.')
  };
};

// @desc    Unified smart & fuzzy search across courses, boards, subjects, notes & videos
// @route   GET /api/search?q=...&category=...&limit=...
// @access  Public (optional auth)
const globalSearch = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    const categoryFilter = (req.query.category || '').trim();
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 12));

    if (!q) {
      // Return popular quick-browse items when query is empty
      const popularNames = ['CBSE', 'ICSE / ISC', 'B.Tech', 'BCA', 'B.Com', 'B.Sc', 'NEET UG', 'JEE Main & Advanced', 'UPSC CSE'];
      const popularCourses = await Course.find({ name: { $in: popularNames } }).limit(9);
      return res.json({
        query: '',
        hasExactMatches: true,
        showingRelated: false,
        counts: { courses: 0, subjects: 0, notes: 0, videos: 0, total: 0 },
        courses: [],
        subjects: [],
        notes: [],
        videos: [],
        suggestions: popularCourses
      });
    }

    const queryInfo = expandTokens(q);

    // Fetch catalog records in parallel
    const courseQuery = categoryFilter ? { category: categoryFilter } : {};
    const [allCourses, allSubjects, allNotes, allVideos] = await Promise.all([
      Course.find(courseQuery).lean(),
      Subject.find({}).lean(),
      Note.find({}).populate('subject', 'name course department semester').lean(),
      Video.find({}).populate('subject', 'name course department semester').lean()
    ]);

    // Check paid purchases for logged-in user
    const isAdmin = req.user?.role === 'admin';
    const purchasedSet = new Set();
    if (req.user && !isAdmin) {
      const paidOrders = await Order.find({ user: req.user._id, status: 'paid' }).select('note').lean();
      paidOrders.forEach((o) => purchasedSet.add(String(o.note)));
    }

    // Score courses/boards/exams
    const scoredCourses = allCourses
      .map((c) => {
        const { score, exact } = scoreText([c.name, c.stream, c.category, c.description, ...(c.branches || [])], queryInfo);
        return { item: c, score, exact };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    // Score subjects
    const scoredSubjects = allSubjects
      .map((s) => {
        const { score, exact } = scoreText([s.name, s.course, s.department, `semester ${s.semester}`, `class ${s.semester}`], queryInfo);
        return { item: s, score, exact };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    // Score notes (respecting privacy/paid locks)
    const scoredNotes = allNotes
      .map((n) => {
        const { score, exact } = scoreText(
          [n.title, n.section, n.subject?.name, n.subject?.course, n.subject?.department, n.previewText, ...(n.tags || [])],
          queryInfo
        );
        return { item: sanitizeNote(n, purchasedSet, isAdmin), score, exact };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    // Score videos
    const scoredVideos = allVideos
      .map((v) => {
        const { score, exact } = scoreText([v.title, v.description, v.section, v.subject?.name, v.subject?.course], queryInfo);
        return { item: v, score, exact };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    const exactCourses = scoredCourses.filter((x) => x.exact);
    const exactSubjects = scoredSubjects.filter((x) => x.exact);
    const exactNotes = scoredNotes.filter((x) => x.exact);
    const exactVideos = scoredVideos.filter((x) => x.exact);

    const hasExactMatches =
      exactCourses.length > 0 ||
      exactSubjects.length > 0 ||
      exactNotes.length > 0 ||
      exactVideos.length > 0;

    let finalCourses = (exactCourses.length > 0 ? exactCourses : scoredCourses).slice(0, limit).map((x) => ({ ...x.item, matchType: x.exact ? 'exact' : 'related' }));
    let finalSubjects = (exactSubjects.length > 0 ? exactSubjects : scoredSubjects).slice(0, limit).map((x) => ({ ...x.item, matchType: x.exact ? 'exact' : 'related' }));
    let finalNotes = (exactNotes.length > 0 ? exactNotes : scoredNotes).slice(0, limit).map((x) => ({ ...x.item, matchType: x.exact ? 'exact' : 'related' }));
    let finalVideos = (exactVideos.length > 0 ? exactVideos : scoredVideos).slice(0, limit).map((x) => ({ ...x.item, matchType: x.exact ? 'exact' : 'related' }));

    let showingRelated = !hasExactMatches && (finalCourses.length + finalSubjects.length + finalNotes.length + finalVideos.length > 0);

    // Broad fallback: if even fuzzy scoring returned nothing, suggest popular boards/courses so user never hits a dead end
    if (finalCourses.length + finalSubjects.length + finalNotes.length + finalVideos.length === 0) {
      showingRelated = true;
      const fallback = allCourses.slice(0, 6).map((c) => ({ ...c, matchType: 'suggested' }));
      finalCourses = fallback;
    }

    res.json({
      query: q,
      hasExactMatches,
      showingRelated,
      counts: {
        courses: finalCourses.length,
        subjects: finalSubjects.length,
        notes: finalNotes.length,
        videos: finalVideos.length,
        total: finalCourses.length + finalSubjects.length + finalNotes.length + finalVideos.length
      },
      courses: finalCourses,
      subjects: finalSubjects,
      notes: finalNotes,
      videos: finalVideos
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { globalSearch };
