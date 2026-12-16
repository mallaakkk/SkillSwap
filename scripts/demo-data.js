'use strict';
/**
 * Fictional demo content for scripts/seed.js.
 * Students are referred to by the part of their email before "@student.test".
 * "daysAgo" spreads the dates out so the site doesn't look like it was filled in one go.
 */

// [key, name, bio, joined daysAgo]
const students = [
  ['malak', 'Malak Emad', 'CS student. Happy to help with web dev and UI design.', 96],
  ['ahmed', 'Ahmed Elsayed', 'Computer engineering. SQL, Excel and MATLAB.', 96],
  ['sara', 'Sara Hassan', 'Languages and writing tutor.', 94],
  ['omar', 'Omar Khaled', 'Guitar player and calculus fan.', 93],
  ['nour', 'Nour Abdelrahman', 'Third-year CS. I learned Python the slow way so you don\'t have to.', 90],
  ['youssef', 'Youssef Tarek', 'Mechanical engineering. Usually in the workshop or at the gym.', 88],
  ['laila', 'Laila Mostafa', 'Graphic design. I judge menus by their fonts.', 85],
  ['karim', 'Karim Adel', 'Electronics, Arduino and far too many half-finished projects.', 82],
  ['hana', 'Hana Sherif', 'Pharmacy student who actually likes organic chemistry.', 80],
  ['ziad', 'Ziad Fathy', 'Business student. Ran a small online shop for two years.', 76],
  ['mariam', 'Mariam Nabil', 'Half my family lives in Madrid, so Spanish stuck.', 73],
  ['adam', 'Adam Samir', 'Music producer at night, accounting student by day.', 70],
  ['farida', 'Farida Magdy', 'Mass communication. Podcasts, interviews and short films.', 66],
  ['hassan', 'Hassan Ibrahim', 'Chess club captain. I promise to explain the opening first.', 61],
  ['salma', 'Salma Wael', 'Biology, marine life and scientific drawing.', 57],
  ['mostafa', 'Mostafa Reda', 'Former swimming instructor, current physics student.', 52],
  ['jana', 'Jana Hossam', 'Architecture. Model making, sketching and no sleep.', 46],
  ['tarek', 'Tarek Saeed', 'Learning Japanese for six years and still going.', 39],
  ['dina', 'Dina Ashraf', 'Statistics tutor. Your dataset is not as bad as you think.', 31],
  ['yassin', 'Yassin Hany', 'First year. Good at video editing, bad at mornings.', 18]
];

// [owner, title, category, description, availability, contact, daysAgo, status?]
const listings = [
  ['malak', 'Intro to HTML & CSS', 'Programming', 'Build your first responsive web page from scratch. We cover semantic HTML, Flexbox and Grid.', 'Weekdays after 4pm', 'Discord: malak.dev', 88],
  ['malak', 'Figma for beginners', 'Design', 'Learn frames, auto-layout and components so you can prototype an app screen in one session.', 'Weekends', '', 41],
  ['malak', 'JavaScript for your first web app', 'Programming', 'Events, fetch and updating the page without a framework. We build a small to-do app together.', 'Weekdays after 4pm', 'Discord: malak.dev', 9],
  ['ahmed', 'SQL queries and joins', 'Programming', 'From SELECT basics to JOINs, GROUP BY and subqueries using real datasets.', 'Sun–Thu evenings', '', 79],
  ['ahmed', 'MATLAB for engineering labs', 'Mathematics', 'Matrices, plotting and scripting for lab reports. Bring your own assignment.', 'Flexible', '', 55],
  ['ahmed', 'Excel pivot tables and charts', 'Business', 'Clean data, build pivot tables and dashboards for reports and projects.', 'Online only', '', 23],
  ['ahmed', 'Linux command line survival kit', 'Programming', 'Files, permissions, pipes and grep. Enough to stop copying commands you don\'t understand.', 'Paused until after finals', '', 64, 'inactive'],
  ['sara', 'Conversational French', 'Languages', 'Practice everyday French conversation. Beginners and intermediate welcome.', 'Mon/Wed 6pm', '', 84],
  ['sara', 'Academic essay structure', 'Writing', 'Thesis statements, paragraph flow and referencing for university essays.', '', '', 47],
  ['sara', 'IELTS speaking practice', 'Languages', 'Mock interviews with feedback after each part. We record one so you can hear your own progress.', 'Tue and Thu, 5 to 7pm', '', 6],
  ['omar', 'Acoustic guitar basics', 'Music', 'Chords, strumming patterns and your first three songs.', 'Evenings', 'Instagram: @omar.strings', 81],
  ['omar', 'Calculus I problem solving', 'Mathematics', 'Limits, derivatives and integrals with lots of practice problems before midterms.', 'Before exams', '', 36],
  ['omar', 'Songwriting with four chords', 'Music', 'Pick a mood, find a progression and leave with one finished verse and chorus.', 'Friday afternoons', 'Instagram: @omar.strings', 4],
  ['nour', 'Python from zero', 'Programming', 'Variables to functions in three sessions, then a small project you choose. No experience needed.', 'Sat and Sun mornings', 'Discord: nour.py', 77],
  ['nour', 'Data structures before the exam', 'Programming', 'Linked lists, stacks, trees and hash tables drawn on paper first, then written in code.', 'Any day after 6pm', 'Discord: nour.py', 27],
  ['nour', 'Debugging without panic', 'Programming', 'Read the error, shrink the problem, use breakpoints. Bring code that is broken right now.', 'Library, 2nd floor, Mondays', '', 2],
  ['youssef', 'SolidWorks: sketch to part', 'Design', 'Constraints, extrudes, fillets and a clean drawing sheet. We model a phone stand you can 3D print.', 'Workshop, Sun and Tue', '', 72],
  ['youssef', 'First month in the gym', 'Sports & Fitness', 'A simple three-day plan plus form checks on the squat, bench press and deadlift.', 'Mornings before 9am', '', 33],
  ['laila', 'Typography that doesn\'t look default', 'Design', 'Choosing and pairing typefaces, spacing and hierarchy. Bring a poster or a slide deck to fix.', 'Wednesdays', 'Behance: lailamakes', 69],
  ['laila', 'Adobe Illustrator for logos', 'Design', 'Pen tool, shape builder and turning a rough sketch into a clean vector logo.', 'Weekends', 'Behance: lailamakes', 20],
  ['karim', 'Arduino: make things blink', 'Science', 'LEDs, buttons and sensors on a breadboard. I have two spare kits you can borrow.', 'Electronics lab, Thursdays', '', 67],
  ['karim', 'Soldering for beginners', 'Other', 'Practice joints on scrap boards, then repair something small. Safety glasses provided.', 'Electronics lab, Thursdays', '', 15],
  ['hana', 'Organic chemistry mechanisms', 'Science', 'Follow the electrons. We work through substitution and elimination until the arrows make sense.', 'Mon/Wed after 3pm', '', 62],
  ['hana', 'Lab report writing', 'Science', 'How to write methods, results and error analysis that graders don\'t send back.', 'Online', '', 25],
  ['ziad', 'Start a small online shop', 'Business', 'Picking a product, pricing, photos and your first ten orders. Real numbers from my own shop.', 'Evenings', '', 58],
  ['ziad', 'Pitching in five minutes', 'Business', 'Structure a short pitch, cut the filler and practice in front of a friendly audience.', 'Sundays 5pm', '', 12],
  ['ziad', 'Personal budgeting in a spreadsheet', 'Business', 'Track a month of spending and build a simple budget sheet you will actually keep using.', 'Online', '', 38],
  ['mariam', 'Spanish for complete beginners', 'Languages', 'Greetings, ordering food and the present tense. Lots of speaking, very little grammar theory.', 'Tue and Sat', '', 56],
  ['mariam', 'Spanish through songs', 'Languages', 'We translate one song each week and steal its vocabulary. Beginner level is fine.', 'Saturdays', '', 8],
  ['adam', 'Beat making in FL Studio', 'Music', 'Drums, bass and arrangement. You leave the first session with a 30-second loop.', 'After 8pm', 'SoundCloud: adamafterdark', 51],
  ['adam', 'Financial accounting basics', 'Business', 'Debits, credits and the three statements, explained with a coffee cart instead of a factory.', 'Weekday mornings', '', 30],
  ['farida', 'Record your first podcast', 'Other', 'Microphone placement, interview questions and editing out the umms in Audacity.', 'Media lab, Tuesdays', '', 49],
  ['farida', 'Public speaking for shy people', 'Other', 'Small group, short talks, no surprise volunteering. We start seated and work up from there.', 'Wednesdays 4pm', '', 17],
  ['hassan', 'Chess: from rules to plans', 'Other', 'You know how the pieces move. Now learn openings, simple tactics and how to finish a won game.', 'Cafeteria, most lunchtimes', '', 45],
  ['hassan', 'Discrete maths and proofs', 'Mathematics', 'Induction, sets and graph theory. We write proofs together until the blank page stops being scary.', 'Sun and Tue evenings', '', 13],
  ['salma', 'Scientific drawing', 'Science', 'Draw cells, leaves and bones accurately enough for a lab notebook. Pencil and eraser only.', 'Fridays', '', 43],
  ['salma', 'Cell biology revision', 'Science', 'Membranes, mitosis and signalling, with diagrams you can redraw from memory in the exam.', 'Before midterms', '', 5],
  ['mostafa', 'Learn to swim as an adult', 'Sports & Fitness', 'Breathing, floating and front crawl at your own pace. I taught beginners for three summers.', 'University pool, Sat 10am', '', 40],
  ['mostafa', 'Physics I: forces and energy', 'Science', 'Free-body diagrams first, formulas second. Past exam questions every session.', 'Mon and Thu', '', 11],
  ['jana', 'Perspective sketching', 'Design', 'One-point and two-point perspective, line weight and quick shading with a single pen.', 'Studio 3, evenings', '', 34],
  ['jana', 'Cardboard model making', 'Design', 'Clean cuts, strong joints and tidy glue for architecture models or product mock-ups.', 'Studio 3, Sundays', '', 3],
  ['tarek', 'Read hiragana in a week', 'Languages', 'Forty-six characters, silly memory tricks and ten minutes a day. Katakana if you survive.', 'Online, flexible', '', 29],
  ['tarek', 'Running your first 5K', 'Sports & Fitness', 'Eight-week plan that starts with walking. We run together twice a week around campus.', '7am, Sun and Wed', '', 10],
  ['dina', 'Statistics with real surveys', 'Mathematics', 'Averages, spread, t-tests and what a p-value does and doesn\'t tell you.', 'Weekday afternoons', '', 26],
  ['dina', 'R for your research project', 'Programming', 'Load a CSV, tidy it, plot it and run a regression. Bring the data you are stuck on.', 'Weekday afternoons', '', 7],
  ['yassin', 'Video editing in DaVinci Resolve', 'Design', 'Cuts, pacing, colour and clean audio using the free version. Bring some phone footage.', 'Afternoons', '', 14],
  ['yassin', 'CV and cover letter feedback', 'Writing', 'I read it, mark it up, and we rewrite the weak lines together. One page, no buzzwords.', 'Online', '', 1],
  ['farida', 'Writing short film scripts', 'Writing', 'Format, dialogue and telling a whole story in five pages. We table-read yours at the end.', 'Media lab, Sundays', '', 22]
];

// [requester, listing title, message, status, daysAgo]
const requests = [
  // Ahmed and Malak are the accounts used in the demo, so they get a bit of everything.
  ['malak', 'SQL queries and joins', 'I need JOINs for my database project.', 'pending', 1],
  ['ahmed', 'Conversational French', 'Complete beginner, keen to start.', 'accepted', 12],
  ['omar', 'Intro to HTML & CSS', 'Want to build a page for my band.', 'pending', 2],
  ['hana', 'SQL queries and joins', 'My lab keeps its samples in a database and I have no idea how to search it.', 'pending', 3],
  ['ziad', 'Excel pivot tables and charts', 'I have a year of shop orders and want to see which month was best.', 'accepted', 8],
  ['youssef', 'MATLAB for engineering labs', 'Vibrations lab, plotting a frequency response. Due in two weeks.', 'completed', 40],
  ['dina', 'SQL queries and joins', 'I know R but never learned the database side.', 'completed', 24],
  ['yassin', 'MATLAB for engineering labs', 'Can you do the whole assignment for me?', 'rejected', 14],
  ['ahmed', 'Arduino: make things blink', 'I would like to borrow one of the kits for a sensor project.', 'pending', 2],
  ['ahmed', 'First month in the gym', 'Never lifted before. Mornings are fine.', 'completed', 28],
  ['ahmed', 'Beat making in FL Studio', '', 'rejected', 35],
  ['laila', 'Intro to HTML & CSS', 'I can design the page, I just can\'t build it.', 'accepted', 10],
  ['jana', 'Figma for beginners', 'Moving from paper sketches to screens for a studio project.', 'completed', 30],
  ['farida', 'Figma for beginners', 'Cover art templates for a podcast.', 'pending', 1],
  ['malak', 'Typography that doesn\'t look default', 'My slides look like everyone else\'s slides.', 'accepted', 16],
  ['malak', 'Python from zero', 'I know JavaScript, so I can probably go fast.', 'completed', 50],
  // Everyone else
  ['adam', 'Acoustic guitar basics', 'I produce beats but can\'t play a real instrument.', 'accepted', 18],
  ['salma', 'Acoustic guitar basics', 'I have my own guitar, it just sits there.', 'pending', 4],
  ['hassan', 'Python from zero', 'Want to write a small chess puzzle trainer.', 'accepted', 21],
  ['mariam', 'Python from zero', '', 'pending', 3],
  ['karim', 'SolidWorks: sketch to part', 'Need an enclosure for a circuit board.', 'completed', 44],
  ['nour', 'Learn to swim as an adult', 'Twenty-one and still scared of the deep end.', 'accepted', 9],
  ['tarek', 'Learn to swim as an adult', 'Trying to add swimming to my running.', 'pending', 2],
  ['sara', 'Spanish for complete beginners', 'French is already there, so hopefully this is quick.', 'completed', 33],
  ['yassin', 'Financial accounting basics', 'First-year course, lost since week three.', 'accepted', 11],
  ['omar', 'Discrete maths and proofs', 'Induction makes sense until I have to write it.', 'pending', 5],
  ['mostafa', 'Read hiragana in a week', 'Going on an exchange next year.', 'accepted', 13],
  ['hana', 'Scientific drawing', 'My cell diagrams look like potatoes.', 'completed', 24],
  ['ziad', 'Public speaking for shy people', 'I have a pitch in two weeks and my voice shakes.', 'accepted', 7],
  ['jana', 'First month in the gym', 'Glue and scalpels are not a workout.', 'rejected', 19],
  ['dina', 'Chess: from rules to plans', 'I lose to my little brother.', 'pending', 6],
  ['tarek', 'Statistics with real surveys', 'Survey of 80 people, not sure which test to use.', 'completed', 15],
  ['laila', 'Cardboard model making', 'Packaging mock-ups for a client project.', 'pending', 1],
  ['salma', 'R for your research project', 'Coral growth data, three years of it.', 'accepted', 4],
  ['farida', 'Video editing in DaVinci Resolve', 'Switching from Premiere, mostly need the colour page.', 'pending', 3],
  ['karim', 'CV and cover letter feedback', 'Applying for a summer internship.', 'pending', 1]
];

module.exports = { students, listings, requests };
