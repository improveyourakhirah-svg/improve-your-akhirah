/**
 * Duas & Azkar: our own list (see docs/SOURCES.md §4.4).
 * - Arabic: never typed in here. Each dua names its source and the phrases where it starts and ends, and the
 *   page quotes those exact words from our hadith data (src/data/hadith) or Quran text (src/data/quran).
 *   `node scripts/check-duas.mjs` checks every source and phrase, and that Sunan hadith used are graded
 *   Sahih or Hasan by al-Albani; the page shows every grader's verdict.
 * - Hadith-only parts: `parts` are joined with a space; use several to leave out a narrator's comment that
 *   interrupts the words in the source.
 * - `practice`: where the time or number of repetitions comes from, when the words are from the Quran.
 * - Titles, notes and the English and Urdu meanings are written by us.
 * ⚠ Needs scholar review (meanings, notes, choice of narrations), like other content we write.
 */
import type { HadithRef } from "@/lib/hadith";

export const duaCategories = [
  "morning-evening",
  "after-prayer",
  "sleep",
  "eating",
  "daily",
  "travel",
  "hardship",
  "guidance",
  "quran",
] as const;
export type DuaCategory = (typeof duaCategories)[number];

type Text3 = { en: string; ur: string; ar: string };
/** Start phrase, and the phrase it runs to (omit for just the start phrase). */
type Part = [start: string, end?: string];

export type DuaSource =
  | { hadith: HadithRef; parts: Part[] }
  | { quran: { surah: number; from: number; to?: number; start?: string; end?: string } };

export type Dua = {
  id: string;
  category: DuaCategory;
  title: Text3;
  source: DuaSource;
  practice?: HadithRef;
  count?: number;
  meaning: { en: string; ur: string };
  note?: Text3;
};

const h = (book: HadithRef["book"], chapter: number, n: number): HadithRef => ({ book, chapter, n });

export const duas: Dua[] = [
  /* ---------------------------------------------------------------- Morning and evening */
  {
    id: "sayyid-al-istighfar",
    category: "morning-evening",
    title: { en: "Sayyid al-Istighfar: the best way to ask forgiveness", ur: "سید الاستغفار", ar: "سيد الاستغفار" },
    source: { hadith: h("bukhari", 80, 6306), parts: [["اللهم انت ربي", "يغفر الذنوب الا انت"]] },
    meaning: {
      en: "O Allah, You are my Lord; there is no god but You. You created me and I am Your servant, and I keep to Your covenant and Your promise as far as I am able. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.",
      ur: "اے اللہ! تو ہی میرا رب ہے، تیرے سوا کوئی معبود نہیں۔ تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں، اور جہاں تک ہو سکے تیرے عہد اور وعدے پر قائم ہوں۔ میں اپنے کیے ہوئے کاموں کے شر سے تیری پناہ مانگتا ہوں۔ میں اپنے اوپر تیری نعمت کا اقرار کرتا ہوں اور اپنے گناہ کا اعتراف کرتا ہوں، پس مجھے بخش دے، کیونکہ تیرے سوا کوئی گناہوں کو نہیں بخشتا۔",
    },
    note: {
      en: "Whoever says it with conviction during the day and dies before evening, or at night and dies before morning, is among the people of Paradise.",
      ur: "جو اسے یقین کے ساتھ دن میں پڑھے اور شام سے پہلے فوت ہو جائے، یا رات میں پڑھے اور صبح سے پہلے فوت ہو جائے، وہ جنتیوں میں سے ہے۔",
      ar: "من قالها موقنًا بها من النهار فمات قبل أن يمسي، أو من الليل فمات قبل أن يصبح، فهو من أهل الجنة.",
    },
  },
  {
    id: "amsayna",
    category: "morning-evening",
    title: { en: "Evening: the dominion belongs to Allah", ur: "شام: بادشاہی اللہ کی ہے", ar: "أمسينا وأمسى الملك لله" },
    source: {
      hadith: h("muslim", 48, 6908),
      parts: [
        ["امسينا وامسي الملك لله", "لا شريك له"],
        ["له الملك وله الحمد وهو علي كل شيء قدير رب اسالك", "عذاب في القبر"],
      ],
    },
    meaning: {
      en: "We have entered the evening, and all dominion belongs to Allah. Praise be to Allah. There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things. My Lord, I ask You for the good of this night and the good of what follows it, and I seek refuge in You from the evil of this night and the evil of what follows it. My Lord, I seek refuge in You from laziness and the hardships of old age. My Lord, I seek refuge in You from punishment in the Fire and punishment in the grave.",
      ur: "ہم نے شام کی اور ساری بادشاہی اللہ ہی کی ہے، اور سب تعریف اللہ کے لیے ہے۔ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔ اسی کی بادشاہی ہے اور اسی کی تعریف ہے، اور وہ ہر چیز پر قادر ہے۔ اے میرے رب! میں تجھ سے اس رات کی بھلائی اور اس کے بعد کی بھلائی مانگتا ہوں، اور اس رات کے شر اور اس کے بعد کے شر سے تیری پناہ مانگتا ہوں۔ اے میرے رب! میں سستی اور بڑھاپے کی تکلیفوں سے تیری پناہ مانگتا ہوں۔ اے میرے رب! میں آگ کے عذاب اور قبر کے عذاب سے تیری پناہ مانگتا ہوں۔",
    },
    note: {
      en: "In the morning, say the same, beginning “Asbahna wa asbaha al-mulku lillah” (we have entered the morning, and all dominion belongs to Allah).",
      ur: "صبح کے وقت بھی یہی کہیں، اور شروع میں «أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ» کہیں (ہم نے صبح کی اور ساری بادشاہی اللہ کی ہے)۔",
      ar: "وإذا أصبح قال ذلك أيضًا: أصبحنا وأصبح الملك لله.",
    },
  },
  {
    id: "bika-asbahna",
    category: "morning-evening",
    title: { en: "Morning: by You we enter the morning", ur: "صبح: تیرے ہی حکم سے ہم نے صبح کی", ar: "اللهم بك أصبحنا" },
    source: { hadith: h("abudawud", 43, 5068), parts: [["اللهم بك اصبحنا", "اليك النشور"]] },
    meaning: {
      en: "O Allah, by You we enter the morning and by You we enter the evening; by You we live and by You we die, and to You is the resurrection.",
      ur: "اے اللہ! تیرے ہی حکم سے ہم نے صبح کی اور تیرے ہی حکم سے شام کی، تیرے ہی حکم سے ہم جیتے ہیں اور تیرے ہی حکم سے مرتے ہیں، اور تیری ہی طرف اٹھ کر جانا ہے۔",
    },
  },
  {
    id: "bika-amsayna",
    category: "morning-evening",
    title: { en: "Evening: by You we enter the evening", ur: "شام: تیرے ہی حکم سے ہم نے شام کی", ar: "اللهم بك أمسينا" },
    source: { hadith: h("abudawud", 43, 5068), parts: [["اللهم بك امسينا", "اليك النشور"]] },
    meaning: {
      en: "O Allah, by You we enter the evening; by You we live and by You we die, and to You is the resurrection.",
      ur: "اے اللہ! تیرے ہی حکم سے ہم نے شام کی، تیرے ہی حکم سے ہم جیتے ہیں اور تیرے ہی حکم سے مرتے ہیں، اور تیری ہی طرف اٹھ کر جانا ہے۔",
    },
  },
  {
    id: "afiyah",
    category: "morning-evening",
    title: { en: "Asking for well-being and protection", ur: "عافیت اور حفاظت کی دعا", ar: "سؤال العافية" },
    source: {
      hadith: h("abudawud", 43, 5074),
      parts: [
        ["اللهم اني اسالك العافية في الدنيا", "استر عورتي"],
        ["وامن روعاتي", "من تحتي"],
      ],
    },
    meaning: {
      en: "O Allah, I ask You for well-being in this world and the Hereafter. O Allah, I ask You for pardon and well-being in my religion and my worldly life, my family and my wealth. O Allah, cover my faults and calm my fears. O Allah, guard me from in front of me and behind me, from my right and my left, and from above me, and I seek refuge in Your greatness from being taken unawares from beneath me.",
      ur: "اے اللہ! میں تجھ سے دنیا اور آخرت میں عافیت مانگتا ہوں۔ اے اللہ! میں تجھ سے اپنے دین، اپنی دنیا، اپنے گھر والوں اور اپنے مال میں معافی اور عافیت مانگتا ہوں۔ اے اللہ! میرے عیبوں پر پردہ ڈال دے اور میرے خوف کو امن میں بدل دے۔ اے اللہ! میرے آگے سے، میرے پیچھے سے، میرے دائیں سے، میرے بائیں سے اور میرے اوپر سے میری حفاظت فرما، اور میں تیری عظمت کی پناہ مانگتا ہوں کہ نیچے سے اچانک ہلاک کیا جاؤں۔",
    },
    note: {
      en: "The Prophet ﷺ never left these words in the morning and the evening.",
      ur: "نبی ﷺ صبح و شام یہ دعائیں نہیں چھوڑتے تھے۔",
      ar: "لم يكن رسول الله ﷺ يدع هؤلاء الدعوات حين يمسي وحين يصبح.",
    },
  },
  {
    id: "alim-al-ghayb",
    category: "morning-evening",
    title: { en: "Knower of the unseen and the seen", ur: "غیب اور ظاہر کے جاننے والے", ar: "اللهم عالم الغيب والشهادة" },
    source: { hadith: h("tirmidhi", 48, 3392), parts: [["اللهم عالم الغيب", "وشركه"]] },
    meaning: {
      en: "O Allah, Knower of the unseen and the seen, Originator of the heavens and the earth, Lord and Sovereign of all things: I bear witness that there is no god but You. I seek refuge in You from the evil within myself, and from the evil of Shaytan and his call to associate partners with You.",
      ur: "اے اللہ! غیب اور ظاہر کے جاننے والے، آسمانوں اور زمین کو پیدا کرنے والے، ہر چیز کے رب اور مالک! میں گواہی دیتا ہوں کہ تیرے سوا کوئی معبود نہیں۔ میں اپنے نفس کے شر سے، اور شیطان کے شر اور اس کی شرک کی دعوت سے تیری پناہ مانگتا ہوں۔",
    },
    note: {
      en: "Say it in the morning, in the evening and on going to bed.",
      ur: "صبح، شام اور سوتے وقت پڑھیں۔",
      ar: "يقولها إذا أصبح وإذا أمسى وإذا أخذ مضجعه.",
    },
  },
  {
    id: "bismillah-la-yadurr",
    category: "morning-evening",
    title: { en: "Protection: in the name of Allah", ur: "حفاظت: اللہ کے نام سے", ar: "بسم الله الذي لا يضر مع اسمه شيء" },
    source: { hadith: h("abudawud", 43, 5088), parts: [["بسم الله الذي لا يضر", "السميع العليم"]] },
    count: 3,
    meaning: {
      en: "In the name of Allah, with whose name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.",
      ur: "اللہ کے نام سے، جس کے نام کے ساتھ زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی، اور وہی سب کچھ سننے والا، سب کچھ جاننے والا ہے۔",
    },
    note: {
      en: "Three times in the morning and three times in the evening.",
      ur: "صبح تین مرتبہ اور شام تین مرتبہ۔",
      ar: "ثلاث مرات إذا أصبح وثلاث مرات إذا أمسى.",
    },
  },
  {
    id: "adada-khalqihi",
    category: "morning-evening",
    title: { en: "Glory be to Allah, as many as His creation", ur: "اللہ کی تسبیح، اس کی مخلوق کی تعداد کے برابر", ar: "سبحان الله وبحمده عدد خلقه" },
    source: { hadith: h("muslim", 48, 6913), parts: [["سبحان الله وبحمده عدد خلقه", "كلماته"]] },
    count: 3,
    meaning: {
      en: "Glory be to Allah and praise be to Him, as many times as the number of His creation, as much as pleases Him, as heavy as the weight of His Throne, and as much as the ink of His words.",
      ur: "اللہ پاک ہے اور اسی کی تعریف ہے، اس کی مخلوق کی تعداد کے برابر، اس کی رضا کے مطابق، اس کے عرش کے وزن کے برابر، اور اس کے کلمات کی سیاہی کے برابر۔",
    },
    note: {
      en: "The Prophet ﷺ taught that these words, said three times, outweigh a whole morning of remembrance.",
      ur: "نبی ﷺ نے بتایا کہ یہ کلمات تین مرتبہ کہنا صبح بھر کے ذکر سے وزن میں بڑھ جاتا ہے۔",
      ar: "أخبر النبي ﷺ أن هذه الكلمات ثلاث مرات لو وزنت بما قيل منذ الصباح لوزنتهن.",
    },
  },
  {
    id: "subhanallah-wa-bihamdihi",
    category: "morning-evening",
    title: { en: "SubhanAllahi wa bihamdihi", ur: "سبحان اللہ وبحمدہ", ar: "سبحان الله وبحمده" },
    source: { hadith: h("muslim", 48, 6843), parts: [["سبحان الله وبحمده"]] },
    count: 100,
    meaning: { en: "Glory be to Allah, and praise be to Him.", ur: "اللہ پاک ہے اور اسی کی تعریف ہے۔" },
    note: {
      en: "A hundred times in the morning and in the evening: no one brings anything better on the Day of Resurrection, except someone who said the same or more.",
      ur: "صبح و شام سو مرتبہ: قیامت کے دن کوئی اس سے بہتر عمل نہیں لائے گا، سوائے اس کے جس نے اتنا ہی یا اس سے زیادہ کہا ہو۔",
      ar: "من قالها حين يصبح وحين يمسي مائة مرة لم يأت أحد يوم القيامة بأفضل مما جاء به إلا أحد قال مثل ما قال أو زاد عليه.",
    },
  },
  {
    id: "tahlil-100",
    category: "morning-evening",
    title: { en: "There is no god but Allah, alone", ur: "لا الہ الا اللہ وحدہ لا شریک لہ", ar: "لا إله إلا الله وحده لا شريك له" },
    source: { hadith: h("bukhari", 80, 6403), parts: [["لا اله الا الله", "قدير"]] },
    count: 100,
    meaning: {
      en: "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.",
      ur: "اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔ اسی کی بادشاہی ہے اور اسی کی تعریف ہے، اور وہ ہر چیز پر قادر ہے۔",
    },
    note: {
      en: "A hundred times in a day: equal to freeing ten slaves, a hundred good deeds are written and a hundred sins erased, and it is a protection from Shaytan that day until evening.",
      ur: "دن میں سو مرتبہ: دس غلام آزاد کرنے کے برابر ثواب، سو نیکیاں لکھی جاتی ہیں اور سو گناہ مٹا دیے جاتے ہیں، اور اس دن شام تک شیطان سے حفاظت رہتی ہے۔",
      ar: "من قالها في يوم مائة مرة كانت له عدل عشر رقاب، وكتبت له مائة حسنة، ومحيت عنه مائة سيئة، وكانت له حرزًا من الشيطان يومه ذلك حتى يمسي.",
    },
  },
  {
    id: "al-ikhlas",
    category: "morning-evening",
    title: { en: "Surah Al-Ikhlas", ur: "سورۃ الاخلاص", ar: "سورة الإخلاص" },
    source: { quran: { surah: 112, from: 1, to: 4 } },
    practice: h("tirmidhi", 48, 3575),
    count: 3,
    meaning: {
      en: "Say: He is Allah, the One. Allah, the Self-Sufficient, on whom all depend. He does not beget, nor was He begotten. And there is none comparable to Him.",
      ur: "کہہ دیجیے: وہ اللہ ایک ہے۔ اللہ بے نیاز ہے، سب اسی کے محتاج ہیں۔ نہ اس نے کسی کو جنا اور نہ وہ کسی سے جنا گیا۔ اور کوئی اس کا ہمسر نہیں۔",
    },
    note: {
      en: "Recite Al-Ikhlas, Al-Falaq and An-Nas three times each in the evening and the morning: they will suffice you against everything.",
      ur: "شام اور صبح سورۃ الاخلاص، سورۃ الفلق اور سورۃ الناس تین تین مرتبہ پڑھیں: یہ ہر چیز سے آپ کے لیے کافی ہوں گی۔",
      ar: "قل هو الله أحد والمعوذتين حين تمسي وحين تصبح ثلاث مرات تكفيك من كل شيء.",
    },
  },
  {
    id: "al-falaq",
    category: "morning-evening",
    title: { en: "Surah Al-Falaq", ur: "سورۃ الفلق", ar: "سورة الفلق" },
    source: { quran: { surah: 113, from: 1, to: 5 } },
    practice: h("tirmidhi", 48, 3575),
    count: 3,
    meaning: {
      en: "Say: I seek refuge in the Lord of daybreak, from the evil of what He has created, from the evil of darkness when it settles, from the evil of those who blow on knots, and from the evil of an envier when he envies.",
      ur: "کہہ دیجیے: میں صبح کے رب کی پناہ مانگتا ہوں، ہر اس چیز کے شر سے جو اس نے پیدا کی، اور اندھیری رات کے شر سے جب وہ چھا جائے، اور گرہوں میں پھونکنے والیوں کے شر سے، اور حسد کرنے والے کے شر سے جب وہ حسد کرے۔",
    },
  },
  {
    id: "an-nas",
    category: "morning-evening",
    title: { en: "Surah An-Nas", ur: "سورۃ الناس", ar: "سورة الناس" },
    source: { quran: { surah: 114, from: 1, to: 6 } },
    practice: h("tirmidhi", 48, 3575),
    count: 3,
    meaning: {
      en: "Say: I seek refuge in the Lord of mankind, the King of mankind, the God of mankind, from the evil of the whisperer who withdraws, who whispers into the hearts of mankind, from among the jinn and mankind.",
      ur: "کہہ دیجیے: میں لوگوں کے رب کی پناہ مانگتا ہوں، لوگوں کے بادشاہ کی، لوگوں کے معبود کی، اس وسوسہ ڈالنے والے کے شر سے جو (اللہ کا ذکر سن کر) پیچھے ہٹ جاتا ہے، جو لوگوں کے دلوں میں وسوسہ ڈالتا ہے، جنوں میں سے بھی اور انسانوں میں سے بھی۔",
    },
  },

  /* ---------------------------------------------------------------- After prayer */
  {
    id: "astaghfirullah",
    category: "after-prayer",
    title: { en: "Right after the salam", ur: "سلام پھیرتے ہی", ar: "بعد السلام مباشرة" },
    source: { hadith: h("muslim", 5, 1334), parts: [["استغفر الله"]] },
    count: 3,
    meaning: { en: "I ask Allah for forgiveness.", ur: "میں اللہ سے بخشش مانگتا ہوں۔" },
  },
  {
    id: "anta-as-salam",
    category: "after-prayer",
    title: { en: "You are Peace", ur: "تو سلامتی والا ہے", ar: "اللهم أنت السلام" },
    source: { hadith: h("muslim", 5, 1334), parts: [["اللهم انت السلام", "والاكرام"]] },
    meaning: {
      en: "O Allah, You are Peace and from You comes peace. Blessed are You, Owner of majesty and honour.",
      ur: "اے اللہ! تو سلامتی والا ہے اور تجھ ہی سے سلامتی ہے، تو بڑی برکت والا ہے، اے جلال اور عزت والے!",
    },
  },
  {
    id: "la-mani",
    category: "after-prayer",
    title: { en: "None can withhold what You give", ur: "جو تو دے اسے کوئی روک نہیں سکتا", ar: "اللهم لا مانع لما أعطيت" },
    source: { hadith: h("bukhari", 10, 844), parts: [["لا اله الا الله وحده", "منك الجد"]] },
    meaning: {
      en: "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things. O Allah, none can withhold what You give, and none can give what You withhold, and the wealth of the wealthy cannot avail them against You.",
      ur: "اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔ اسی کی بادشاہی ہے اور اسی کی تعریف ہے، اور وہ ہر چیز پر قادر ہے۔ اے اللہ! جو تو دے اسے کوئی روکنے والا نہیں، اور جو تو روک لے اسے کوئی دینے والا نہیں، اور کسی مال دار کو اس کی مال داری تیرے مقابلے میں کچھ فائدہ نہیں دیتی۔",
    },
    note: {
      en: "The Prophet ﷺ said this after every obligatory prayer.",
      ur: "نبی ﷺ ہر فرض نماز کے بعد یہ کہتے تھے۔",
      ar: "كان النبي ﷺ يقوله في دبر كل صلاة مكتوبة.",
    },
  },
  {
    id: "la-nabudu-illa-iyyah",
    category: "after-prayer",
    title: { en: "We worship none but Him", ur: "ہم صرف اسی کی عبادت کرتے ہیں", ar: "ولا نعبد إلا إياه" },
    source: { hadith: h("muslim", 5, 1343), parts: [["لا اله الا الله وحده لا شريك له له الملك", "الكافرون"]] },
    meaning: {
      en: "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things. There is no power and no strength except with Allah. There is no god but Allah, and we worship none but Him. His is the blessing, His is the bounty and His is the beautiful praise. There is no god but Allah; we make our religion sincerely His, even though the disbelievers dislike it.",
      ur: "اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔ اسی کی بادشاہی ہے اور اسی کی تعریف ہے، اور وہ ہر چیز پر قادر ہے۔ اللہ کی مدد کے بغیر نہ کوئی طاقت ہے نہ قوت۔ اللہ کے سوا کوئی معبود نہیں، اور ہم صرف اسی کی عبادت کرتے ہیں۔ نعمت اسی کی ہے، فضل اسی کا ہے اور اچھی تعریف اسی کی ہے۔ اللہ کے سوا کوئی معبود نہیں، ہم دین کو اسی کے لیے خالص کرتے ہیں، اگرچہ کافروں کو ناگوار ہو۔",
    },
  },
  {
    id: "ainni",
    category: "after-prayer",
    title: { en: "Help me to remember You", ur: "اپنے ذکر میں میری مدد فرما", ar: "اللهم أعني على ذكرك" },
    source: { hadith: h("abudawud", 8, 1522), parts: [["اللهم اعني", "عبادتك"]] },
    meaning: {
      en: "O Allah, help me to remember You, to thank You, and to worship You well.",
      ur: "اے اللہ! اپنے ذکر، اپنے شکر اور اپنی اچھی عبادت میں میری مدد فرما۔",
    },
    note: {
      en: "The Prophet ﷺ told Mu'adh never to leave it at the end of every prayer.",
      ur: "نبی ﷺ نے معاذ رضی اللہ عنہ کو تاکید فرمائی کہ ہر نماز کے بعد اسے کبھی نہ چھوڑیں۔",
      ar: "أوصى النبي ﷺ معاذًا ألا يدعها في دبر كل صلاة.",
    },
  },
  {
    id: "jubn",
    category: "after-prayer",
    title: { en: "Refuge from cowardice and the trials of this world", ur: "بزدلی اور دنیا کے فتنے سے پناہ", ar: "اللهم إني أعوذ بك من الجبن" },
    source: { hadith: h("bukhari", 56, 2822), parts: [["اللهم اني اعوذ بك من الجبن", "عذاب القبر"]] },
    meaning: {
      en: "O Allah, I seek refuge in You from cowardice; I seek refuge in You from being brought back to the most feeble age; I seek refuge in You from the trials of this world; and I seek refuge in You from the punishment of the grave.",
      ur: "اے اللہ! میں بزدلی سے تیری پناہ مانگتا ہوں، اور اس بات سے تیری پناہ مانگتا ہوں کہ نکمی عمر کی طرف لوٹایا جاؤں، اور دنیا کے فتنے سے تیری پناہ مانگتا ہوں، اور قبر کے عذاب سے تیری پناہ مانگتا ہوں۔",
    },
    note: {
      en: "The Prophet ﷺ sought refuge with these words after prayer.",
      ur: "نبی ﷺ نماز کے بعد ان الفاظ سے پناہ مانگا کرتے تھے۔",
      ar: "كان النبي ﷺ يتعوذ منهن دبر الصلاة.",
    },
  },
  {
    id: "before-salam",
    category: "after-prayer",
    title: { en: "Before the salam: four things to seek refuge from", ur: "سلام سے پہلے: چار چیزوں سے پناہ", ar: "الاستعاذة من أربع قبل السلام" },
    source: { hadith: h("muslim", 5, 1324), parts: [["اللهم اني اعوذ بك من عذاب جهنم", "الدجال"]] },
    meaning: {
      en: "O Allah, I seek refuge in You from the punishment of Hell, from the punishment of the grave, from the trials of life and death, and from the evil of the trial of the False Messiah (Dajjal).",
      ur: "اے اللہ! میں جہنم کے عذاب سے، قبر کے عذاب سے، زندگی اور موت کے فتنے سے، اور مسیح دجال کے فتنے کے شر سے تیری پناہ مانگتا ہوں۔",
    },
    note: {
      en: "Said in the last sitting of the prayer, after the tashahhud.",
      ur: "نماز کے آخری قعدے میں تشہد کے بعد۔",
      ar: "في التشهد الأخير قبل السلام.",
    },
  },
  {
    id: "zalamtu-nafsi",
    category: "after-prayer",
    title: { en: "I have wronged myself greatly", ur: "میں نے اپنی جان پر بہت ظلم کیا", ar: "اللهم إني ظلمت نفسي" },
    source: { hadith: h("bukhari", 80, 6326), parts: [["اللهم اني ظلمت نفسي", "الغفور الرحيم"]] },
    meaning: {
      en: "O Allah, I have wronged myself greatly, and none forgives sins but You. So grant me forgiveness from Yourself and have mercy on me. You are the Forgiving, the Merciful.",
      ur: "اے اللہ! میں نے اپنی جان پر بہت ظلم کیا ہے، اور تیرے سوا کوئی گناہوں کو نہیں بخشتا، پس اپنی طرف سے مجھے بخش دے اور مجھ پر رحم فرما، بے شک تو ہی بخشنے والا، رحم کرنے والا ہے۔",
    },
    note: {
      en: "The Prophet ﷺ taught it to Abu Bakr to say in his prayer.",
      ur: "نبی ﷺ نے یہ دعا ابوبکر رضی اللہ عنہ کو نماز میں پڑھنے کے لیے سکھائی۔",
      ar: "علّمه النبي ﷺ أبا بكر ليدعو به في صلاته.",
    },
  },

  /* ---------------------------------------------------------------- Sleep and waking */
  {
    id: "ayat-al-kursi",
    category: "sleep",
    title: { en: "Ayat al-Kursi before sleeping", ur: "سوتے وقت آیت الکرسی", ar: "آية الكرسي عند النوم" },
    source: { quran: { surah: 2, from: 255 } },
    practice: h("bukhari", 40, 2311),
    meaning: {
      en: "Allah: there is no god but Him, the Ever-Living, the Sustainer of all. Neither drowsiness nor sleep overtakes Him. To Him belongs whatever is in the heavens and whatever is on the earth. Who could intercede with Him except by His permission? He knows what is before them and what is behind them, and they grasp nothing of His knowledge except what He wills. His Kursi extends over the heavens and the earth, and guarding them does not tire Him. He is the Most High, the Magnificent.",
      ur: "اللہ، اس کے سوا کوئی معبود نہیں، وہ ہمیشہ زندہ ہے، سب کو قائم رکھنے والا ہے۔ نہ اسے اونگھ آتی ہے نہ نیند۔ آسمانوں اور زمین میں جو کچھ ہے سب اسی کا ہے۔ کون ہے جو اس کی اجازت کے بغیر اس کے پاس سفارش کرے؟ وہ جانتا ہے جو کچھ لوگوں کے سامنے ہے اور جو ان کے پیچھے ہے، اور وہ اس کے علم میں سے کسی چیز کا احاطہ نہیں کر سکتے سوائے اس کے جو وہ چاہے۔ اس کی کرسی آسمانوں اور زمین پر چھائی ہوئی ہے، اور ان دونوں کی حفاظت اسے نہیں تھکاتی۔ وہی سب سے بلند، بڑی عظمت والا ہے۔",
    },
    note: {
      en: "Recited on going to bed, a guardian from Allah stays with you and no devil comes near you until morning.",
      ur: "بستر پر جاتے وقت پڑھیں تو اللہ کی طرف سے ایک نگہبان صبح تک ساتھ رہتا ہے اور کوئی شیطان قریب نہیں آتا۔",
      ar: "إذا أويت إلى فراشك فاقرأها، لن يزال عليك من الله حافظ ولا يقربك شيطان حتى تصبح.",
    },
  },
  {
    id: "bismika-amutu",
    category: "sleep",
    title: { en: "On going to sleep", ur: "سوتے وقت", ar: "عند النوم" },
    source: { hadith: h("bukhari", 80, 6324), parts: [["باسمك اللهم اموت واحيا"]] },
    meaning: {
      en: "In Your name, O Allah, I die and I live.",
      ur: "اے اللہ! تیرے ہی نام کے ساتھ میں مرتا (سوتا) ہوں اور جیتا (جاگتا) ہوں۔",
    },
  },
  {
    id: "ahyana",
    category: "sleep",
    title: { en: "On waking up", ur: "جاگنے پر", ar: "عند الاستيقاظ" },
    source: { hadith: h("bukhari", 80, 6324), parts: [["الحمد لله الذي احيانا", "النشور"]] },
    meaning: {
      en: "Praise be to Allah, who gave us life after He had caused us to die, and to Him is the rising.",
      ur: "سب تعریف اللہ کے لیے ہے جس نے ہمیں موت (نیند) کے بعد زندگی دی، اور اسی کی طرف اٹھ کر جانا ہے۔",
    },
  },
  {
    id: "aslamtu-nafsi",
    category: "sleep",
    title: { en: "The last words before sleeping", ur: "سونے سے پہلے آخری کلمات", ar: "اللهم أسلمت نفسي إليك" },
    source: { hadith: h("bukhari", 80, 6311), parts: [["اللهم اسلمت وجهي", "ارسلت"]] },
    meaning: {
      en: "O Allah, I submit my face to You, I entrust my affairs to You, and I rely on You completely, in hope of You and in awe of You. There is no refuge and no escape from You except to You. I believe in Your Book which You revealed and in Your Prophet whom You sent.",
      ur: "اے اللہ! میں نے اپنا چہرہ تیرے سپرد کر دیا، اپنا معاملہ تیرے حوالے کر دیا، اور اپنی پیٹھ تیرے سہارے لگا دی، تیری رغبت اور تیرے خوف کے ساتھ۔ تجھ سے بچ کر کوئی پناہ گاہ اور جائے نجات نہیں سوائے تیرے ہی پاس۔ میں تیری کتاب پر ایمان لایا جو تو نے نازل کی، اور تیرے نبی پر جسے تو نے بھیجا۔",
    },
    note: {
      en: "Make wudu as for prayer, lie on your right side and make these your last words. Whoever dies that night dies upon the fitrah (Islam).",
      ur: "نماز والا وضو کریں، دائیں کروٹ لیٹیں اور یہ آخری کلمات کہیں۔ جو اس رات فوت ہو جائے وہ فطرت (اسلام) پر فوت ہوگا۔",
      ar: "يتوضأ وضوءه للصلاة ثم يضطجع على شقه الأيمن ويجعلهن آخر ما يتكلم به، فإن مات من ليلته مات على الفطرة.",
    },
  },
  {
    id: "bismika-rabbi",
    category: "sleep",
    title: { en: "Lying down on the bed", ur: "بستر پر لیٹتے وقت", ar: "باسمك ربي وضعت جنبي" },
    source: { hadith: h("bukhari", 80, 6320), parts: [["باسمك رب وضعت جنبي", "الصالحين"]] },
    meaning: {
      en: "In Your name, my Lord, I lay down my side, and by You I raise it. If You take my soul, have mercy on it, and if You send it back, protect it as You protect Your righteous servants.",
      ur: "اے میرے رب! تیرے نام کے ساتھ میں نے اپنا پہلو (بستر پر) رکھا، اور تیری ہی مدد سے اسے اٹھاؤں گا۔ اگر تو میری جان روک لے تو اس پر رحم فرما، اور اگر اسے واپس بھیج دے تو اس کی اسی طرح حفاظت فرما جس طرح تو اپنے نیک بندوں کی حفاظت فرماتا ہے۔",
    },
  },
  {
    id: "qini-adhabak",
    category: "sleep",
    title: { en: "Protect me from Your punishment", ur: "اپنے عذاب سے بچا لے", ar: "اللهم قني عذابك" },
    source: { hadith: h("abudawud", 43, 5045), parts: [["اللهم قني عذابك", "عبادك"]] },
    count: 3,
    meaning: {
      en: "O Allah, protect me from Your punishment on the Day You resurrect Your servants.",
      ur: "اے اللہ! مجھے اپنے عذاب سے بچا لے جس دن تو اپنے بندوں کو (دوبارہ) اٹھائے گا۔",
    },
    note: {
      en: "The Prophet ﷺ said it lying down with his right hand under his cheek.",
      ur: "نبی ﷺ دایاں ہاتھ رخسار کے نیچے رکھ کر لیٹتے اور یہ کہتے۔",
      ar: "كان النبي ﷺ إذا أراد أن يرقد وضع يده اليمنى تحت خده ثم قالها.",
    },
  },
  {
    id: "khalaqta-nafsi",
    category: "sleep",
    title: { en: "You created my soul", ur: "تو نے میری جان کو پیدا کیا", ar: "اللهم خلقت نفسي" },
    source: { hadith: h("muslim", 48, 6888), parts: [["اللهم خلقت نفسي", "اسالك العافية"]] },
    meaning: {
      en: "O Allah, You created my soul and You take it back. Its death and its life belong to You. If You keep it alive, protect it, and if You cause it to die, forgive it. O Allah, I ask You for well-being.",
      ur: "اے اللہ! تو نے میری جان کو پیدا کیا اور تو ہی اسے وفات دے گا، اس کی موت اور زندگی تیرے ہی لیے ہے۔ اگر تو اسے زندہ رکھے تو اس کی حفاظت فرما، اور اگر اسے موت دے تو اسے بخش دے۔ اے اللہ! میں تجھ سے عافیت مانگتا ہوں۔",
    },
  },

  /* ---------------------------------------------------------------- Eating and drinking */
  {
    id: "bismillah-food",
    category: "eating",
    title: { en: "Before eating", ur: "کھانے سے پہلے", ar: "قبل الطعام" },
    source: { hadith: h("abudawud", 28, 3767), parts: [["بسم الله"]] },
    meaning: { en: "In the name of Allah.", ur: "اللہ کے نام سے۔" },
  },
  {
    id: "awwalahu-wa-akhirahu",
    category: "eating",
    title: { en: "If you forgot to say Bismillah", ur: "اگر شروع میں بسم اللہ بھول جائیں", ar: "إذا نسي التسمية" },
    source: { hadith: h("abudawud", 28, 3767), parts: [["بسم الله اوله واخره"]] },
    meaning: {
      en: "In the name of Allah, at its beginning and at its end.",
      ur: "اللہ کے نام سے، اس کے شروع میں بھی اور آخر میں بھی۔",
    },
  },
  {
    id: "atamani",
    category: "eating",
    title: { en: "After eating", ur: "کھانے کے بعد", ar: "بعد الطعام" },
    source: { hadith: h("tirmidhi", 48, 3458), parts: [["الحمد لله الذي اطعمني", "ولا قوة"]] },
    meaning: {
      en: "Praise be to Allah, who fed me this and provided it for me, without any power or strength on my part.",
      ur: "سب تعریف اللہ کے لیے ہے جس نے مجھے یہ کھلایا اور مجھے یہ رزق دیا، بغیر میری کسی طاقت اور قوت کے۔",
    },
    note: {
      en: "Whoever says it after eating has their past sins forgiven.",
      ur: "جو کھانے کے بعد یہ کہے اس کے پچھلے گناہ معاف کر دیے جاتے ہیں۔",
      ar: "من أكل طعامًا فقال ذلك غفر له ما تقدم من ذنبه.",
    },
  },
  {
    id: "hamdan-kathiran",
    category: "eating",
    title: { en: "When the meal is cleared away", ur: "دسترخوان اٹھاتے وقت", ar: "إذا رفع مائدته" },
    source: { hadith: h("bukhari", 70, 5458), parts: [["الحمد لله كثيرا", "ربنا"]] },
    meaning: {
      en: "Praise be to Allah, abundant, good and blessed praise; praise that is never enough, never abandoned, and never done without, our Lord.",
      ur: "سب تعریف اللہ کے لیے ہے، بہت زیادہ، پاکیزہ اور بابرکت تعریف، جو نہ کافی سمجھی جائے، نہ چھوڑی جائے، اور نہ اس سے بے نیازی ہو، اے ہمارے رب!",
    },
  },
  {
    id: "barik-lahum",
    category: "eating",
    title: { en: "A guest's dua for the host", ur: "میزبان کے لیے مہمان کی دعا", ar: "دعاء الضيف لأهل الطعام" },
    source: { hadith: h("muslim", 36, 5328), parts: [["اللهم بارك لهم", "وارحمهم"]] },
    meaning: {
      en: "O Allah, bless them in what You have provided for them, forgive them and have mercy on them.",
      ur: "اے اللہ! جو رزق تو نے انہیں دیا ہے اس میں برکت دے، انہیں بخش دے اور ان پر رحم فرما۔",
    },
  },
  {
    id: "iftar",
    category: "eating",
    title: { en: "On breaking the fast", ur: "روزہ افطار کرنے پر", ar: "عند الإفطار" },
    source: { hadith: h("abudawud", 14, 2357), parts: [["ذهب الظما", "ان شاء الله"]] },
    meaning: {
      en: "The thirst is gone, the veins are moistened, and the reward is certain, if Allah wills.",
      ur: "پیاس بجھ گئی، رگیں تر ہو گئیں، اور ان شاء اللہ اجر ثابت ہو گیا۔",
    },
  },

  /* ---------------------------------------------------------------- Home, mosque and daily life */
  {
    id: "leaving-home",
    category: "daily",
    title: { en: "Leaving home", ur: "گھر سے نکلتے وقت", ar: "عند الخروج من المنزل" },
    source: { hadith: h("abudawud", 43, 5095), parts: [["بسم الله توكلت", "الا بالله"]] },
    meaning: {
      en: "In the name of Allah; I put my trust in Allah. There is no power and no strength except with Allah.",
      ur: "اللہ کے نام سے، میں نے اللہ پر بھروسہ کیا۔ اللہ کی مدد کے بغیر نہ کوئی طاقت ہے نہ قوت۔",
    },
    note: {
      en: "It is said to the one who says it: you are guided, defended and protected, and Shaytan moves away from him.",
      ur: "ایسا کہنے والے سے کہا جاتا ہے: تجھے ہدایت دی گئی، تیری کفایت کی گئی اور تجھے بچا لیا گیا، اور شیطان اس سے دور ہٹ جاتا ہے۔",
      ar: "يقال حينئذ: هديت وكفيت ووقيت، فتتنحى له الشياطين.",
    },
  },
  {
    id: "an-adilla",
    category: "daily",
    title: { en: "Leaving home: refuge from going astray", ur: "گھر سے نکلتے وقت: گمراہی سے پناہ", ar: "اللهم إني أعوذ بك أن أضل" },
    source: { hadith: h("abudawud", 43, 5094), parts: [["اللهم اني اعوذ بك ان اضل", "يجهل علي"]] },
    meaning: {
      en: "O Allah, I seek refuge in You from going astray or being led astray, from slipping or being made to slip, from wronging others or being wronged, and from acting foolishly or being treated foolishly.",
      ur: "اے اللہ! میں تیری پناہ مانگتا ہوں کہ میں گمراہ ہوں یا گمراہ کیا جاؤں، پھسلوں یا پھسلایا جاؤں، ظلم کروں یا مجھ پر ظلم کیا جائے، نادانی کروں یا میرے ساتھ نادانی کی جائے۔",
    },
  },
  {
    id: "entering-toilet",
    category: "daily",
    title: { en: "Entering the toilet", ur: "بیت الخلاء میں داخل ہوتے وقت", ar: "عند دخول الخلاء" },
    source: { hadith: h("bukhari", 4, 142), parts: [["اللهم اني اعوذ بك من الخبث", "والخبائث"]] },
    meaning: {
      en: "O Allah, I seek refuge in You from the evil ones, male and female.",
      ur: "اے اللہ! میں خبیث جنوں اور خبیث جنیوں سے تیری پناہ مانگتا ہوں۔",
    },
  },
  {
    id: "leaving-toilet",
    category: "daily",
    title: { en: "Leaving the toilet", ur: "بیت الخلاء سے نکلتے وقت", ar: "عند الخروج من الخلاء" },
    source: { hadith: h("abudawud", 1, 30), parts: [["غفرانك"]] },
    meaning: { en: "I ask for Your forgiveness.", ur: "(اے اللہ!) میں تیری بخشش چاہتا ہوں۔" },
  },
  {
    id: "after-wudu",
    category: "daily",
    title: { en: "After wudu", ur: "وضو کے بعد", ar: "بعد الوضوء" },
    source: { hadith: h("muslim", 2, 554), parts: [["اشهد ان لا اله الا الله وحده", "ورسوله"]] },
    meaning: {
      en: "I bear witness that there is no god but Allah alone, without partner, and I bear witness that Muhammad is His servant and Messenger.",
      ur: "میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اور میں گواہی دیتا ہوں کہ محمد (ﷺ) اس کے بندے اور رسول ہیں۔",
    },
    note: {
      en: "The eight gates of Paradise are opened for whoever says it after a complete wudu, to enter by whichever they wish.",
      ur: "جو اچھی طرح وضو کر کے یہ کہے اس کے لیے جنت کے آٹھوں دروازے کھول دیے جاتے ہیں، جس سے چاہے داخل ہو۔",
      ar: "من توضأ فأسبغ الوضوء ثم قالها فتحت له أبواب الجنة الثمانية يدخل من أيها شاء.",
    },
  },
  {
    id: "after-wudu-tawwabin",
    category: "daily",
    title: { en: "After wudu: make me among those who repent", ur: "وضو کے بعد: مجھے توبہ کرنے والوں میں سے بنا", ar: "اللهم اجعلني من التوابين" },
    source: { hadith: h("tirmidhi", 1, 55), parts: [["اللهم اجعلني من التوابين", "المتطهرين"]] },
    meaning: {
      en: "O Allah, make me among those who turn to You often in repentance, and make me among those who purify themselves.",
      ur: "اے اللہ! مجھے بہت توبہ کرنے والوں میں سے بنا دے اور مجھے خوب پاکیزگی اختیار کرنے والوں میں سے بنا دے۔",
    },
  },
  {
    id: "after-adhan",
    category: "daily",
    title: { en: "On hearing the adhan", ur: "اذان سن کر", ar: "عند سماع المؤذن" },
    source: { hadith: h("muslim", 4, 851), parts: [["اشهد ان لا اله الا الله وحده", "وبالاسلام دينا"]] },
    meaning: {
      en: "I bear witness that there is no god but Allah alone, without partner, and that Muhammad is His servant and Messenger. I am pleased with Allah as my Lord, with Muhammad as Messenger, and with Islam as my religion.",
      ur: "میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اور یہ کہ محمد (ﷺ) اس کے بندے اور رسول ہیں۔ میں اللہ کے رب ہونے پر، محمد (ﷺ) کے رسول ہونے پر اور اسلام کے دین ہونے پر راضی ہوں۔",
    },
    note: {
      en: "Whoever says it on hearing the mu'adhin is forgiven their sins.",
      ur: "جو مؤذن کی آواز سن کر یہ کہے اس کے گناہ معاف کر دیے جاتے ہیں۔",
      ar: "من قالها حين يسمع المؤذن غفر له ذنبه.",
    },
  },
  {
    id: "entering-mosque",
    category: "daily",
    title: { en: "Entering the mosque", ur: "مسجد میں داخل ہوتے وقت", ar: "عند دخول المسجد" },
    source: { hadith: h("muslim", 6, 1652), parts: [["اللهم افتح لي ابواب رحمتك"]] },
    meaning: { en: "O Allah, open for me the gates of Your mercy.", ur: "اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔" },
  },
  {
    id: "leaving-mosque",
    category: "daily",
    title: { en: "Leaving the mosque", ur: "مسجد سے نکلتے وقت", ar: "عند الخروج من المسجد" },
    source: { hadith: h("muslim", 6, 1652), parts: [["اللهم اني اسالك من فضلك"]] },
    meaning: { en: "O Allah, I ask You of Your bounty.", ur: "اے اللہ! میں تجھ سے تیرا فضل مانگتا ہوں۔" },
  },
  {
    id: "new-clothes",
    category: "daily",
    title: { en: "Putting on clothes", ur: "کپڑے پہنتے وقت", ar: "عند لبس الثوب" },
    source: { hadith: h("abudawud", 34, 4023), parts: [["الحمد لله الذي كساني", "ولا قوة"]] },
    meaning: {
      en: "Praise be to Allah, who clothed me with this garment and provided it for me, without any power or strength on my part.",
      ur: "سب تعریف اللہ کے لیے ہے جس نے مجھے یہ کپڑا پہنایا اور مجھے یہ عطا کیا، بغیر میری کسی طاقت اور قوت کے۔",
    },
  },
  {
    id: "sneezing",
    category: "daily",
    title: { en: "On sneezing", ur: "چھینک آنے پر", ar: "إذا عطس" },
    source: { hadith: h("bukhari", 78, 6224), parts: [["الحمد لله"]] },
    meaning: { en: "Praise be to Allah.", ur: "سب تعریف اللہ کے لیے ہے۔" },
  },
  {
    id: "sneezing-reply",
    category: "daily",
    title: { en: "Replying to someone who sneezed", ur: "چھینکنے والے کو جواب", ar: "تشميت العاطس" },
    source: { hadith: h("bukhari", 78, 6224), parts: [["يرحمك الله"]] },
    meaning: { en: "May Allah have mercy on you.", ur: "اللہ تم پر رحم کرے۔" },
  },
  {
    id: "sneezing-answer",
    category: "daily",
    title: { en: "The sneezer's answer", ur: "چھینکنے والے کا جواب", ar: "جواب العاطس" },
    source: { hadith: h("bukhari", 78, 6224), parts: [["يهديكم الله", "بالكم"]] },
    meaning: { en: "May Allah guide you and set your affairs right.", ur: "اللہ تمہیں ہدایت دے اور تمہارا حال درست کرے۔" },
  },
  {
    id: "rain",
    category: "daily",
    title: { en: "When it rains", ur: "بارش ہوتے وقت", ar: "عند نزول المطر" },
    source: { hadith: h("bukhari", 15, 1032), parts: [["صيبا نافعا"]] },
    meaning: { en: "(O Allah, make it) a beneficial rain.", ur: "(اے اللہ! اسے) نفع دینے والی بارش بنا۔" },
  },
  {
    id: "anger",
    category: "daily",
    title: { en: "When angry", ur: "غصے کے وقت", ar: "عند الغضب" },
    source: { hadith: h("bukhari", 78, 6115), parts: [["اعوذ بالله من الشيطان الرجيم"]] },
    meaning: { en: "I seek refuge in Allah from Shaytan, the accursed.", ur: "میں شیطان مردود سے اللہ کی پناہ مانگتا ہوں۔" },
  },

  /* ---------------------------------------------------------------- Travel */
  {
    id: "travel",
    category: "travel",
    title: { en: "Setting out on a journey", ur: "سفر پر روانہ ہوتے وقت", ar: "دعاء السفر" },
    source: { hadith: h("muslim", 15, 3275), parts: [["سبحان الذي سخر لنا هذا", "المال والاهل"]] },
    meaning: {
      en: "Glory be to the One who has placed this at our service, for we could never have done it ourselves, and to our Lord we will surely return. O Allah, on this journey we ask You for righteousness and piety, and for deeds that please You. O Allah, make this journey easy for us and shorten its distance for us. O Allah, You are the Companion on the journey and the One who looks after the family. O Allah, I seek refuge in You from the hardships of travel, from distressing sights, and from an evil return to my wealth and family.",
      ur: "پاک ہے وہ ذات جس نے اسے ہمارے قابو میں کر دیا، ورنہ ہم اسے قابو میں لانے والے نہ تھے، اور ہم اپنے رب ہی کی طرف لوٹنے والے ہیں۔ اے اللہ! ہم اپنے اس سفر میں تجھ سے نیکی اور تقویٰ مانگتے ہیں، اور ایسے عمل جو تجھے پسند ہوں۔ اے اللہ! ہمارا یہ سفر ہم پر آسان کر دے اور اس کی دوری ہمارے لیے لپیٹ دے۔ اے اللہ! تو ہی سفر میں ساتھی ہے اور گھر والوں میں نگہبان ہے۔ اے اللہ! میں سفر کی مشقت سے، تکلیف دہ منظر سے، اور مال اور گھر والوں میں برے حال میں لوٹنے سے تیری پناہ مانگتا ہوں۔",
    },
    note: {
      en: "Once seated on your mount or vehicle, say “Allahu akbar” three times, then this.",
      ur: "سواری پر بیٹھ کر تین مرتبہ «اللہ اکبر» کہیں، پھر یہ دعا پڑھیں۔",
      ar: "إذا استوى على بعيره خارجًا إلى سفر كبّر ثلاثًا ثم قالها.",
    },
  },
  {
    id: "returning",
    category: "travel",
    title: { en: "Returning from a journey", ur: "سفر سے واپسی پر", ar: "عند الرجوع من السفر" },
    source: { hadith: h("muslim", 15, 3275), parts: [["ايبون تائبون", "حامدون"]] },
    meaning: {
      en: "We return, repenting, worshipping, and praising our Lord.",
      ur: "ہم لوٹنے والے ہیں، توبہ کرنے والے ہیں، عبادت کرنے والے ہیں، اپنے رب کی تعریف کرنے والے ہیں۔",
    },
    note: {
      en: "Said on the way back, together with the travel dua above.",
      ur: "واپسی پر سفر کی دعا کے ساتھ یہ کلمات بھی کہیں۔",
      ar: "وإذا رجع قالهن وزاد فيهن.",
    },
  },
  {
    id: "stopping-at-a-place",
    category: "travel",
    title: { en: "Stopping at a place", ur: "کسی جگہ پڑاؤ کرتے وقت", ar: "إذا نزل منزلًا" },
    source: { hadith: h("muslim", 48, 6878), parts: [["اعوذ بكلمات الله التامات", "ما خلق"]] },
    meaning: {
      en: "I seek refuge in the perfect words of Allah from the evil of what He has created.",
      ur: "میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں ہر اس چیز کے شر سے جو اس نے پیدا کی۔",
    },
    note: {
      en: "Nothing will harm you until you leave that place.",
      ur: "وہاں سے روانہ ہونے تک کوئی چیز نقصان نہیں پہنچائے گی۔",
      ar: "لم يضره شيء حتى يرتحل من منزله ذلك.",
    },
  },

  /* ---------------------------------------------------------------- Hardship, illness and loss */
  {
    id: "distress",
    category: "hardship",
    title: { en: "In distress", ur: "پریشانی اور سختی میں", ar: "دعاء الكرب" },
    source: { hadith: h("bukhari", 80, 6346), parts: [["لا اله الا الله العظيم", "العرش الكريم"]] },
    meaning: {
      en: "There is no god but Allah, the Magnificent, the Forbearing. There is no god but Allah, Lord of the Mighty Throne. There is no god but Allah, Lord of the heavens, Lord of the earth, and Lord of the Noble Throne.",
      ur: "اللہ کے سوا کوئی معبود نہیں، جو عظمت والا، بردبار ہے۔ اللہ کے سوا کوئی معبود نہیں، جو عرشِ عظیم کا رب ہے۔ اللہ کے سوا کوئی معبود نہیں، جو آسمانوں کا رب، زمین کا رب اور عرشِ کریم کا رب ہے۔",
    },
  },
  {
    id: "worry-and-debt",
    category: "hardship",
    title: { en: "Worry, grief and debt", ur: "فکر، غم اور قرض", ar: "من الهم والحزن والدين" },
    source: { hadith: h("bukhari", 80, 6363), parts: [["اللهم اني اعوذ بك من الهم", "الرجال"]] },
    meaning: {
      en: "O Allah, I seek refuge in You from worry and grief, from helplessness and laziness, from miserliness and cowardice, from the burden of debt and from being overpowered by others.",
      ur: "اے اللہ! میں فکر اور غم سے، عاجزی اور سستی سے، کنجوسی اور بزدلی سے، قرض کے بوجھ سے اور لوگوں کے غلبے سے تیری پناہ مانگتا ہوں۔",
    },
  },
  {
    id: "yunus",
    category: "hardship",
    title: { en: "The dua of Yunus (Jonah)", ur: "حضرت یونس علیہ السلام کی دعا", ar: "دعوة ذي النون" },
    source: { quran: { surah: 21, from: 87, start: "لا اله الا انت سبحنك" } },
    practice: h("tirmidhi", 48, 3505),
    meaning: {
      en: "There is no god but You. Glory be to You! I have truly been one of the wrongdoers.",
      ur: "تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی ظالموں میں سے تھا۔",
    },
    note: {
      en: "Yunus made this dua in the belly of the whale. No Muslim makes it about anything without Allah answering him.",
      ur: "حضرت یونس علیہ السلام نے مچھلی کے پیٹ میں یہ دعا کی۔ جو مسلمان بھی کسی معاملے میں یہ دعا کرے اللہ اس کی دعا قبول فرماتا ہے۔",
      ar: "دعا بها ذو النون وهو في بطن الحوت، لم يدع بها رجل مسلم في شيء قط إلا استجاب الله له.",
    },
  },
  {
    id: "ya-hayyu-ya-qayyum",
    category: "hardship",
    title: { en: "O Ever-Living, O Sustainer", ur: "اے ہمیشہ زندہ، اے سب کو قائم رکھنے والے", ar: "يا حي يا قيوم" },
    source: { hadith: h("tirmidhi", 48, 3524), parts: [["يا حي يا قيوم", "استغيث"]] },
    meaning: {
      en: "O Ever-Living, O Sustainer of all, by Your mercy I seek help.",
      ur: "اے ہمیشہ زندہ رہنے والے! اے سب کو قائم رکھنے والے! میں تیری رحمت کے وسیلے سے فریاد کرتا ہوں۔",
    },
    note: {
      en: "The Prophet ﷺ said it when something distressed him.",
      ur: "نبی ﷺ کو جب کوئی معاملہ پریشان کرتا تو یہ کہتے۔",
      ar: "كان النبي ﷺ إذا كربه أمر قالها.",
    },
  },
  {
    id: "hasbunallah",
    category: "hardship",
    title: { en: "Allah is sufficient for us", ur: "ہمیں اللہ کافی ہے", ar: "حسبنا الله ونعم الوكيل" },
    source: { hadith: h("bukhari", 65, 4563), parts: [["حسبنا الله", "الوكيل"]] },
    meaning: {
      en: "Allah is sufficient for us, and He is the best Disposer of affairs.",
      ur: "ہمیں اللہ کافی ہے اور وہ بہترین کارساز ہے۔",
    },
    note: {
      en: "Ibrahim said it when he was thrown into the fire, and Muhammad ﷺ said it when told that people had gathered against them.",
      ur: "حضرت ابراہیم علیہ السلام نے آگ میں ڈالے جاتے وقت یہ کہا، اور محمد ﷺ نے اس وقت کہا جب بتایا گیا کہ لوگ ان کے خلاف جمع ہو گئے ہیں۔",
      ar: "قالها إبراهيم عليه السلام حين ألقي في النار، وقالها محمد ﷺ حين قالوا: إن الناس قد جمعوا لكم.",
    },
  },
  {
    id: "calamity",
    category: "hardship",
    title: { en: "When struck by a loss", ur: "کسی مصیبت پر", ar: "عند المصيبة" },
    source: { hadith: h("muslim", 11, 2126), parts: [["انا لله وانا اليه راجعون اللهم اجرني", "خيرا منها"]] },
    meaning: {
      en: "We belong to Allah and to Him we shall return. O Allah, reward me in my affliction and replace it for me with something better.",
      ur: "بے شک ہم اللہ ہی کے ہیں اور ہمیں اسی کی طرف لوٹ کر جانا ہے۔ اے اللہ! مجھے میری مصیبت میں اجر دے اور مجھے اس کے بدلے اس سے بہتر عطا فرما۔",
    },
  },
  {
    id: "visiting-the-sick",
    category: "hardship",
    title: { en: "Visiting the sick", ur: "بیمار کی عیادت پر", ar: "عند عيادة المريض" },
    source: { hadith: h("bukhari", 61, 3616), parts: [["لا باس طهور", "ان شاء الله"]] },
    meaning: {
      en: "No harm: it is a purification, if Allah wills.",
      ur: "کوئی حرج نہیں، ان شاء اللہ یہ (بیماری گناہوں سے) پاک کرنے والی ہے۔",
    },
  },
  {
    id: "healing",
    category: "hardship",
    title: { en: "For healing", ur: "شفا کے لیے", ar: "دعاء الشفاء" },
    source: { hadith: h("bukhari", 75, 5675), parts: [["اذهب الباس", "سقما"]] },
    meaning: {
      en: "Remove the harm, Lord of mankind, and heal, for You are the Healer. There is no healing but Your healing, a healing that leaves no illness behind.",
      ur: "اے لوگوں کے رب! تکلیف دور کر دے اور شفا دے، تو ہی شفا دینے والا ہے، تیری شفا کے سوا کوئی شفا نہیں، ایسی شفا جو کوئی بیماری باقی نہ چھوڑے۔",
    },
  },

  /* ---------------------------------------------------------------- Forgiveness and guidance */
  {
    id: "tub-alayya",
    category: "guidance",
    title: { en: "Forgive me and accept my repentance", ur: "مجھے بخش دے اور میری توبہ قبول فرما", ar: "رب اغفر لي وتب علي" },
    source: { hadith: h("abudawud", 8, 1516), parts: [["رب اغفر لي وتب علي", "الرحيم"]] },
    count: 100,
    meaning: {
      en: "My Lord, forgive me and accept my repentance. You are the Accepter of repentance, the Merciful.",
      ur: "اے میرے رب! مجھے بخش دے اور میری توبہ قبول فرما، بے شک تو ہی توبہ قبول کرنے والا، رحم کرنے والا ہے۔",
    },
    note: {
      en: "The Companions counted the Prophet ﷺ saying it a hundred times in a single sitting.",
      ur: "صحابہ نے ایک ہی مجلس میں نبی ﷺ کو یہ سو مرتبہ کہتے ہوئے گنا۔",
      ar: "كانوا يعدون لرسول الله ﷺ في المجلس الواحد مائة مرة.",
    },
  },
  {
    id: "muqallib-al-qulub",
    category: "guidance",
    title: { en: "Keep my heart firm", ur: "میرے دل کو ثابت قدم رکھ", ar: "يا مقلب القلوب" },
    source: { hadith: h("tirmidhi", 48, 3522), parts: [["يا مقلب القلوب", "دينك"]] },
    meaning: {
      en: "O Turner of hearts, keep my heart firm upon Your religion.",
      ur: "اے دلوں کو پھیرنے والے! میرے دل کو اپنے دین پر ثابت قدم رکھ۔",
    },
    note: {
      en: "Umm Salamah said this was the dua the Prophet ﷺ made most often.",
      ur: "ام سلمہ رضی اللہ عنہا نے بتایا کہ یہ نبی ﷺ کی سب سے زیادہ کی جانے والی دعا تھی۔",
      ar: "قالت أم سلمة: كان أكثر دعائه: يا مقلب القلوب ثبت قلبي على دينك.",
    },
  },
  {
    id: "al-huda",
    category: "guidance",
    title: { en: "Guidance, piety and contentment", ur: "ہدایت، تقویٰ اور بے نیازی", ar: "اللهم إني أسألك الهدى" },
    source: { hadith: h("muslim", 48, 6904), parts: [["اللهم اني اسالك الهدي", "والغني"]] },
    meaning: {
      en: "O Allah, I ask You for guidance, piety, chastity and self-sufficiency.",
      ur: "اے اللہ! میں تجھ سے ہدایت، تقویٰ، پاک دامنی اور (لوگوں سے) بے نیازی مانگتا ہوں۔",
    },
  },
  {
    id: "aslih-li-dini",
    category: "guidance",
    title: { en: "Set right my religion, my world and my Hereafter", ur: "میرا دین، دنیا اور آخرت درست فرما", ar: "اللهم أصلح لي ديني" },
    source: { hadith: h("muslim", 48, 6903), parts: [["اللهم اصلح لي ديني", "من كل شر"]] },
    meaning: {
      en: "O Allah, set right for me my religion, which is the safeguard of my affairs; set right for me my worldly life, in which is my livelihood; and set right for me my Hereafter, to which I will return. Make life an increase for me in every good, and make death a rest for me from every evil.",
      ur: "اے اللہ! میرے دین کو درست فرما دے جو میرے ہر معاملے کا بچاؤ ہے، اور میری دنیا کو درست فرما دے جس میں میری روزی ہے، اور میری آخرت کو درست فرما دے جس کی طرف مجھے لوٹنا ہے۔ اور زندگی کو میرے لیے ہر بھلائی میں اضافے کا ذریعہ بنا دے، اور موت کو میرے لیے ہر برائی سے راحت بنا دے۔",
    },
  },
  {
    id: "laylat-al-qadr",
    category: "guidance",
    title: { en: "On Laylat al-Qadr", ur: "شبِ قدر کی دعا", ar: "دعاء ليلة القدر" },
    source: { hadith: h("tirmidhi", 48, 3513), parts: [["اللهم انك عفو", "فاعف عني"]] },
    meaning: {
      en: "O Allah, You are Pardoning and Generous; You love to pardon, so pardon me.",
      ur: "اے اللہ! تو بہت معاف کرنے والا، کرم فرمانے والا ہے، معاف کرنا تجھے پسند ہے، پس مجھے معاف فرما دے۔",
    },
    note: {
      en: "Taught to 'A'ishah when she asked what to say if she knew which night was Laylat al-Qadr.",
      ur: "عائشہ رضی اللہ عنہا نے پوچھا کہ اگر مجھے شبِ قدر کا علم ہو جائے تو کیا کہوں، تو نبی ﷺ نے یہ دعا سکھائی۔",
      ar: "علّمها النبي ﷺ عائشة لما سألته: إن علمت أي ليلة ليلة القدر ما أقول فيها؟",
    },
  },
  {
    id: "istikharah",
    category: "guidance",
    title: { en: "Istikharah: asking Allah to choose", ur: "استخارہ کی دعا", ar: "دعاء الاستخارة" },
    source: { hadith: h("bukhari", 19, 1166), parts: [["اللهم اني استخيرك", "ارضني به"]] },
    meaning: {
      en: "O Allah, I ask You to show me what is best through Your knowledge, and I ask You for strength through Your power, and I ask You of Your great bounty. You have power and I have none; You know and I do not; You are the Knower of the unseen. O Allah, if You know that this matter is good for me in my religion, my livelihood and the outcome of my affairs (or he said: in my near and distant future), then decree it for me, make it easy for me, and bless me in it. And if You know that this matter is bad for me in my religion, my livelihood and the outcome of my affairs (or he said: in my near and distant future), then turn it away from me and turn me away from it, and decree for me what is good wherever it may be, and then make me content with it.",
      ur: "اے اللہ! میں تیرے علم کے ذریعے تجھ سے بھلائی طلب کرتا ہوں، اور تیری قدرت کے ذریعے تجھ سے طاقت مانگتا ہوں، اور تجھ سے تیرے بڑے فضل کا سوال کرتا ہوں۔ تو قدرت رکھتا ہے اور میں قدرت نہیں رکھتا، تو جانتا ہے اور میں نہیں جانتا، اور تو غیب کی باتوں کو خوب جاننے والا ہے۔ اے اللہ! اگر تیرے علم میں یہ کام میرے دین، میری روزی اور میرے انجام کے لحاظ سے (یا فرمایا: جلد اور دیر میں) میرے لیے بہتر ہے تو اسے میرے لیے مقدر کر دے، اسے میرے لیے آسان کر دے، پھر اس میں میرے لیے برکت دے۔ اور اگر تیرے علم میں یہ کام میرے دین، میری روزی اور میرے انجام کے لحاظ سے (یا فرمایا: جلد اور دیر میں) میرے لیے برا ہے تو اسے مجھ سے پھیر دے اور مجھے اس سے پھیر دے، اور میرے لیے بھلائی مقدر کر دے جہاں بھی ہو، پھر مجھے اس پر راضی کر دے۔",
    },
    note: {
      en: "Pray two voluntary rak'ahs, then make this dua, naming your matter where it says “this matter”. The words in brackets are the narrator's note of an alternative wording.",
      ur: "دو رکعت نفل پڑھ کر یہ دعا کریں، اور «یہ کام» کی جگہ اپنے کام کا ذکر کریں۔ قوسین والے الفاظ راوی کی طرف سے متبادل الفاظ کا ذکر ہیں۔",
      ar: "يركع ركعتين من غير الفريضة ثم يدعو بها ويسمي حاجته. وما بين الشرطتين شك من الراوي في اللفظ.",
    },
  },

  /* ---------------------------------------------------------------- Duas from the Quran */
  {
    id: "rabbana-atina",
    category: "quran",
    title: { en: "Good in this world and the Hereafter", ur: "دنیا اور آخرت کی بھلائی", ar: "ربنا آتنا في الدنيا حسنة" },
    source: { quran: { surah: 2, from: 201, start: "ربنا" } },
    practice: h("bukhari", 80, 6389),
    meaning: {
      en: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
      ur: "اے ہمارے رب! ہمیں دنیا میں بھی بھلائی دے اور آخرت میں بھی بھلائی دے، اور ہمیں آگ کے عذاب سے بچا۔",
    },
    note: {
      en: "Anas said this was the dua the Prophet ﷺ made most often.",
      ur: "انس رضی اللہ عنہ نے بتایا کہ نبی ﷺ یہ دعا سب سے زیادہ کیا کرتے تھے۔",
      ar: "قال أنس: كان أكثر دعاء النبي ﷺ: ربنا آتنا في الدنيا حسنة...",
    },
  },
  {
    id: "la-tuakhidhna",
    category: "quran",
    title: { en: "Do not take us to task", ur: "ہماری گرفت نہ فرما", ar: "ربنا لا تؤاخذنا" },
    source: { quran: { surah: 2, from: 286, start: "ربنا لا تءاخذنا" } },
    meaning: {
      en: "Our Lord, do not take us to task if we forget or make a mistake. Our Lord, do not lay on us a burden like the one You laid on those before us. Our Lord, do not burden us with more than we can bear. Pardon us, forgive us, and have mercy on us. You are our Protector, so help us against the disbelieving people.",
      ur: "اے ہمارے رب! اگر ہم بھول جائیں یا غلطی کر بیٹھیں تو ہماری گرفت نہ فرما۔ اے ہمارے رب! ہم پر ویسا بوجھ نہ ڈال جیسا تو نے ہم سے پہلے لوگوں پر ڈالا۔ اے ہمارے رب! ہم پر وہ بوجھ نہ ڈال جس کی ہمیں طاقت نہیں۔ ہم سے درگزر فرما، ہمیں بخش دے اور ہم پر رحم فرما۔ تو ہی ہمارا مولیٰ ہے، پس کافر قوم کے مقابلے میں ہماری مدد فرما۔",
    },
  },
  {
    id: "la-tuzigh-qulubana",
    category: "quran",
    title: { en: "Do not let our hearts deviate", ur: "ہمارے دلوں کو ٹیڑھا نہ کر", ar: "ربنا لا تزغ قلوبنا" },
    source: { quran: { surah: 3, from: 8 } },
    meaning: {
      en: "Our Lord, do not let our hearts deviate after You have guided us, and grant us mercy from Yourself. You are the Bestower.",
      ur: "اے ہمارے رب! ہمیں ہدایت دینے کے بعد ہمارے دلوں کو ٹیڑھا نہ کر، اور ہمیں اپنے پاس سے رحمت عطا فرما، بے شک تو ہی بہت عطا کرنے والا ہے۔",
    },
  },
  {
    id: "adam",
    category: "quran",
    title: { en: "The dua of Adam and Hawwa", ur: "حضرت آدم و حوا علیہما السلام کی دعا", ar: "دعاء آدم وحواء" },
    source: { quran: { surah: 7, from: 23, start: "ربنا ظلمنا" } },
    meaning: {
      en: "Our Lord, we have wronged ourselves. If You do not forgive us and have mercy on us, we will surely be among the losers.",
      ur: "اے ہمارے رب! ہم نے اپنی جانوں پر ظلم کیا، اور اگر تو نے ہمیں نہ بخشا اور ہم پر رحم نہ کیا تو ہم ضرور نقصان اٹھانے والوں میں سے ہو جائیں گے۔",
    },
  },
  {
    id: "ibrahim",
    category: "quran",
    title: { en: "The dua of Ibrahim", ur: "حضرت ابراہیم علیہ السلام کی دعا", ar: "دعاء إبراهيم" },
    source: { quran: { surah: 14, from: 40, to: 41 } },
    meaning: {
      en: "My Lord, make me one who establishes prayer, and my descendants too. Our Lord, accept my prayer. Our Lord, forgive me, my parents and the believers on the Day the reckoning takes place.",
      ur: "اے میرے رب! مجھے نماز قائم کرنے والا بنا اور میری اولاد میں سے بھی۔ اے ہمارے رب! میری دعا قبول فرما۔ اے ہمارے رب! مجھے، میرے والدین کو اور سب ایمان والوں کو اس دن بخش دے جس دن حساب قائم ہوگا۔",
    },
  },
  {
    id: "parents",
    category: "quran",
    title: { en: "For parents", ur: "والدین کے لیے", ar: "الدعاء للوالدين" },
    source: { quran: { surah: 17, from: 24, start: "رب ارحمهما" } },
    meaning: {
      en: "My Lord, have mercy on them both, as they raised me when I was small.",
      ur: "اے میرے رب! ان دونوں پر رحم فرما جیسے انہوں نے بچپن میں میری پرورش کی۔",
    },
  },
  {
    id: "musa-sharh",
    category: "quran",
    title: { en: "The dua of Musa: open my chest", ur: "حضرت موسیٰ علیہ السلام کی دعا: میرا سینہ کھول دے", ar: "رب اشرح لي صدري" },
    source: { quran: { surah: 20, from: 25, to: 28, start: "رب اشرح" } },
    meaning: {
      en: "My Lord, open my chest for me, make my task easy for me, and untie the knot from my tongue, so that they may understand my speech.",
      ur: "اے میرے رب! میرا سینہ کھول دے، اور میرا کام میرے لیے آسان کر دے، اور میری زبان کی گرہ کھول دے، تاکہ لوگ میری بات سمجھ سکیں۔",
    },
  },
  {
    id: "knowledge",
    category: "quran",
    title: { en: "For knowledge", ur: "علم کے لیے", ar: "رب زدني علمًا" },
    source: { quran: { surah: 20, from: 114, start: "رب زدني علما" } },
    meaning: { en: "My Lord, increase me in knowledge.", ur: "اے میرے رب! میرے علم میں اضافہ فرما۔" },
  },
  {
    id: "family",
    category: "quran",
    title: { en: "For spouses and children", ur: "شریکِ حیات اور اولاد کے لیے", ar: "ربنا هب لنا من أزواجنا" },
    source: { quran: { surah: 25, from: 74, start: "ربنا هب لنا" } },
    meaning: {
      en: "Our Lord, grant us from our spouses and our children the comfort of our eyes, and make us leaders of the righteous.",
      ur: "اے ہمارے رب! ہمیں ہمارے جیون ساتھیوں اور اولاد سے آنکھوں کی ٹھنڈک عطا فرما، اور ہمیں پرہیزگاروں کا پیشوا بنا۔",
    },
  },
  {
    id: "taqabbal-minna",
    category: "quran",
    title: { en: "Accept from us", ur: "ہم سے قبول فرما", ar: "ربنا تقبل منا" },
    source: { quran: { surah: 2, from: 127, start: "ربنا تقبل منا" } },
    meaning: {
      en: "Our Lord, accept this from us. You are the All-Hearing, the All-Knowing.",
      ur: "اے ہمارے رب! ہم سے قبول فرما، بے شک تو ہی سب کچھ سننے والا، سب کچھ جاننے والا ہے۔",
    },
  },
  {
    id: "brothers-in-faith",
    category: "quran",
    title: { en: "For those who came before us in faith", ur: "ایمان میں سبقت کرنے والوں کے لیے", ar: "ربنا اغفر لنا ولإخواننا" },
    source: { quran: { surah: 59, from: 10, start: "ربنا اغفر لنا ولاخوننا" } },
    meaning: {
      en: "Our Lord, forgive us and our brothers who came before us in faith, and leave no resentment in our hearts toward those who believe. Our Lord, You are Most Kind, Most Merciful.",
      ur: "اے ہمارے رب! ہمیں بخش دے اور ہمارے ان بھائیوں کو بھی جو ہم سے پہلے ایمان لائے، اور ہمارے دلوں میں ایمان والوں کے لیے کوئی کینہ نہ رکھ۔ اے ہمارے رب! تو بڑا شفقت کرنے والا، نہایت رحم والا ہے۔",
    },
  },
  {
    id: "best-of-the-merciful",
    category: "quran",
    title: { en: "Forgive and have mercy", ur: "بخش دے اور رحم فرما", ar: "رب اغفر وارحم" },
    source: { quran: { surah: 23, from: 118, start: "رب اغفر وارحم" } },
    meaning: {
      en: "My Lord, forgive and have mercy, for You are the best of those who show mercy.",
      ur: "اے میرے رب! بخش دے اور رحم فرما، اور تو سب رحم کرنے والوں سے بہتر رحم کرنے والا ہے۔",
    },
  },
  {
    id: "musa-in-need",
    category: "quran",
    title: { en: "The dua of Musa in need", ur: "ضرورت کے وقت حضرت موسیٰ علیہ السلام کی دعا", ar: "رب إني لما أنزلت إلي من خير فقير" },
    source: { quran: { surah: 28, from: 24, start: "رب اني لما" } },
    meaning: {
      en: "My Lord, I am truly in need of whatever good You send down to me.",
      ur: "اے میرے رب! جو بھلائی بھی تو میری طرف نازل فرمائے میں اس کا محتاج ہوں۔",
    },
  },
];
