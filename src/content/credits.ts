/** Everything MindBuddy leans on, shown on the Sources page. Keep in step with SOURCES.md. */
export type Credit = { name: string; url: string; note: string }
export const HEALTH: Credit[] = [
  { name: 'Doing What Matters in Times of Stress', url: 'https://www.who.int/publications/i/item/9789240003927', note: 'World Health Organization. A free illustrated guide, behind our tips on stress, mindfulness and big feelings.' },
  { name: 'Stress: questions and answers', url: 'https://www.who.int/news-room/questions-and-answers/item/stress', note: 'World Health Organization. Used for the bits on routine and saying no.' },
  { name: 'Breathing exercises for stress', url: 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/', note: 'NHS, UK. Where the five-in, five-out breath comes from.' },
  { name: 'Fall asleep faster and sleep better', url: 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/', note: 'NHS Every Mind Matters. Behind "When you can\'t sleep".' },
  { name: 'Grounding exercises', url: 'https://www.nhsinform.scot/healthy-living/mental-wellbeing/breathing-and-relaxation-exercises/grounding-exercises', note: 'NHS inform, Scotland. The 5-4-3-2-1 trick.' },
  { name: 'Caring for your mental health', url: 'https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health', note: 'National Institute of Mental Health, USA. Everyday self-care, and when to ask for help.' },
]
export const HELPLINES: Credit[] = [
  { name: 'Tele-MANAS, 14416', url: 'https://telemanas.mohfw.gov.in/home', note: "The Government of India's free mental health line." },
  { name: 'Tele-MANAS launch note', url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1866498', note: 'Press Information Bureau. Confirms the number and that it runs day and night.' },
  { name: 'Find A Helpline', url: 'https://findahelpline.com', note: 'For people outside India.' },
]
export const BUILT_WITH: Credit[] = [
  { name: 'React', url: 'https://react.dev', note: 'The app itself. MIT licence.' },
  { name: 'Three.js and React Three Fiber', url: 'https://threejs.org', note: "Nim's globe and the four places. MIT licence." },
  { name: 'GSAP and Lenis', url: 'https://gsap.com', note: 'The scrolling story on the home page. GSAP standard licence and MIT.' },
  { name: 'Motion', url: 'https://motion.dev', note: 'Small movements around the app. MIT licence.' },
  { name: 'LottieFiles Creator', url: 'https://lottiefiles.com', note: "Where Nim's two little drawings were animated. Played with lottie-web, MIT licence." },
  { name: 'Subframe', url: 'https://www.subframe.com', note: 'Used to plan the Today screen. The counting number is adapted from Motion Primitives, © 2024 ibelick, MIT licence.' },
  { name: 'Phosphor Icons', url: 'https://phosphoricons.com', note: 'The menu icons. MIT licence.' },
  { name: 'Gabarito and Figtree', url: 'https://fontsource.org', note: 'The two typefaces. SIL Open Font License.' },
]
