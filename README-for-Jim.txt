The pages are no longer edited as copies of the header and footer.
Read README.md first. Shared header, menu, and footer live in src/_includes/.
Page sources live in src/pages/. Run npm run build before uploading a preview.
Do not upload this folder over the live site.

START HERE: HOW THE SITE IS ORGANIZED (historical notes below; the build in README.md replaces the "no build step" instructions)

==============================================================================================

The site is built on Bootstrap 5.3. Every page is a plain HTML file using Bootstrap's classes; there is no
build step: edit a file, upload it, and the change is live. Bootstrap is bundled in assets/bootstrap/ (no
outside servers), so the site works the same with or without an internet connection to a CDN.

Each page opens with a short comment (right after <meta charset>) that lists its sections in order and every
file it uses. Each CSS and JavaScript file opens the same way. In the stylesheets, every number and color
carries a comment saying what it is: a color's name from the palette, or what a size measures (space inside,
space outside, text size, corner rounding, shadow offsets) and, for rem, its size in pixels.

HOW THE STYLES FIT TOGETHER (later files win)
  1. assets/bootstrap/bootstrap.min.css   Bootstrap itself. Do not edit.
  2. assets/fonts.css                     The fonts (files in assets/fonts/).
  3. assets/bc-bootstrap.css              The brand theme: the palette (section 1), Bootstrap's settings set to
                                          the brand (section 2), the page width, buttons, header, footer, cards,
                                          Resources tabs, the pop up window, and the museum exhibit bar.
  4. assets/site.css                      Page parts on the main pages (stories, features, quizzes, lessons).
     or museum/<page>.css                 Each exhibit's own parts.

BOOTSTRAP PIECES YOU WILL SEE IN THE HTML
  Header menu       <nav class="navbar navbar-expand-lg">: the hamburger button in the upper right opens the whole
                    menu as a Bootstrap dropdown on every screen; on laptops and wider the menu row also shows under
                    the logo. Museum and Teach sit under Discover in both (a Bootstrap dropdown in the menu row).
  Page width        <div class="container">: 1180px at most (bc-bootstrap.css, section 3).
  Grids             <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4"> with one <div class="col"> per item:
                    1 column on phones, 2 from 768px, 3 from 992px, 24px gaps (g-4). Change the numbers to change
                    the columns; sm = 576px and up, md = 768px, lg = 992px, xl = 1200px.
  Cards             class="card ..." (story, feature, person, lesson, and others): white, rounded 22px.
  Buttons           class="btn btn-primary" (coral) and "btn btn-outline-primary" (outlined); add btn-lg or btn-sm.
  Resources tabs    <ul class="nav nav-pills"> with data-bs-toggle="pill" buttons and <div class="tab-pane"> panels.
  Brain Data Policy <div class="modal"> in index.html, opened by data-bs-toggle="modal" on its card.

WHERE EVERYTHING IS
  index.html          Home: hero, latest stories (with the newsletter button), six ways to take part, the policy
  museum.html         Museum landing page: one card per exhibit
  quiz.html           Two quizzes (questions and scoring in the script at the end of the page)
  resources.html      Reading shelves in four tabs
  teach.html          Lesson plans for classrooms
  team.html           The founders' story, the five founders, and Jim's welcome letter
  join.html           Connect page: newsletter signup, follow, sponsors, events (the menu's Connect goes here)
  welcome.html        Jim's welcome letter (the same letter as on team.html; change both together)
  connect.html        Old address; forwards to join.html
  assets/site.js      Opens a pop up window from the address (index.html#brain-data-policy)
  assets/connect.js   Signup form, social links, sponsor list, events (edit CONFIG at the top to change them)
  assets/collect.js   Sends signups and quiz answers to api/collect.php
  assets/share.js     Video player and share dialog on exhibit pages
  api/                The PHP that saves signups and answers (settings in api/config.php, team view in api/report.php)
  museum/             The four exhibits. Each exhibit is three files with the same name:
                        <page>.html  the words and layout
                        <page>.css   every style for that page (inner_space.css for the Inner Space page)
                        <page>.js    the interactive drawings and buttons (inner_space.js for Inner Space)
                      plus reflex_scenes.js (Reflex Arcs drawings), videos/ (MP4s), watch/ (one share page per video)
  assets/exhibit.js        Kid mode and scroll reveals, shared by the four exhibits
  assets/motion-pause.js   The Pause motion button, shared by the four exhibits
  assets/canvas-colors.js  Light colors for canvas drawings, shared by the four exhibits
  assets/bc-parts.js, assets/figures.js   Shared drawings (generated by the build kit; edit there, not here)

COMMON CHANGES
  Headings: every heading and subhead uses upper and lower case (title case); body text does not. The rule
    and a tool that applies it are in the build kit (site/titlecase.py).
  Change the menu: the header and footer are copied on every page; the menu appears twice in each header
    (the hamburger dropdown and the menu row), so change both. Use find and replace across all .html
    files in one step (in the root folder the links read href="museum.html"; inside museum/ they read
    href="../museum.html"). Every link to index.html is labeled Home. The current page's link carries
    aria-current="page", which underlines it.
  Change a color: change it once in the palette (assets/bc-bootstrap.css, section 1) if it is a brand color;
    for one part, search site.css (or the exhibit's .css) for the class, from the bottom of the file up,
    because later rules win.
  Change how many cards sit in a row: edit the row-cols-* classes on that grid's row in the HTML.
  Change exhibit words: edit the exhibit's .html. Most sentences have two versions side by side,
    <span class="t-a"> (adult) and <span class="t-k"> (kid mode); change both.
  Change a reflex's words: museum/reflex_arcs.js, its entry in REFLEXES (adult) and RX_KID (kid).
  Change the newsletter form or the events list: CONFIG at the top of assets/connect.js.
  Change a video: videos are rendered by the BrainsConnected Build Kit; replace the MP4 in museum/videos/
    and keep the same file name.
  Update Bootstrap: replace the two files in assets/bootstrap/ with a newer 5.3 release (keep the names).

CHECKS TO RUN AFTER A CHANGE (the build kit has the scripts)
  copycheck.py (writing rules), pagecheck.py (labels in drawings stay readable), and an accessibility check
  (axe) on the page you changed. Open the page at phone width (390 px) and desktop width as well.


BRAINSCONNECTED: HAMBURGER MENU, DISCOVER, TITLE CASE HEADINGS, EVENT LINK (November 27, 2026, night)
====================================================================================================

WHAT CHANGED
  A hamburger button in the upper right of every page opens the whole menu (Bootstrap dropdown). Museum and
  Teach now sit under Discover, in the hamburger menu and in the menu row. Every heading and subhead is in
  title case. The launch event links to its Luma page: https://luma.com/brains-connected-launch-event
  New story images for REMspace, A. K. Pradeep, Enophone, and CES (img/story-*.jpg).


BRAINSCONNECTED: REBUILT ON BOOTSTRAP 5.3 (November 27, 2026, night)
==================================================================

WHAT CHANGED
  Every page now uses Bootstrap 5.3 for the menu, page width, grids, cards, buttons, the Resources tabs,
  and the Brain Data Policy window; the look stays the same through the brand theme (assets/bc-bootstrap.css).
  The four exhibits use the same header and footer, a Bootstrap exhibit bar, and Bootstrap buttons; their
  drawings and controls are unchanged. The stylesheets were cleaned (about 1,300 overridden declarations and
  unused rules removed) and every number and color in them now has a comment.

FILES TO UPLOAD
  Everything in the folder. New: assets/bootstrap/ (bootstrap.min.css, bootstrap.bundle.min.js, LICENSE.txt)
  and assets/bc-bootstrap.css.


BRAINSCONNECTED: BRAIN DATA POLICY, TEAM STORY, AND THE FOUNDER'S LETTER (November 27, 2026, night)
==================================================================================================

WHAT CHANGED
  Home: the newsletter button moved from the hero into Latest stories. The card "Read our Brain Data
  Policy" opens the policy in a lightbox on the page (link straight to it with index.html#brain-data-policy).
  The Product Catalog is Taking shape; Upcoming events comes first.
  Team: the founders' story ("Co-creating in a revolution, for the third time") and Jim's full welcome
  letter. welcome.html carries the same letter; change both together.

CHECK BEFORE LAUNCH
  [CHECK with the team and counsel: the Brain Data Policy text in index.html. It states only what the
  site does today (api/collect.php: no IP addresses kept, quiz answers without names, an anonymous visit
  code in the browser) plus four promises for future features. Deletion requests go to the mailing address
  and phone; add an email address there if the team wants one.]
  [CHECK with Jim: four small corrections in his letter: "prouducts" to products, "can can" to can,
  "Interesting in writing" to Interested in writing, "dozens of years experience" to dozens of years of
  experience; and the subheads in title case.]


BRAINSCONNECTED: HOME LINKS, LAYOUT FIXES, AND TIDIER CODE (November 27, 2026, evening)
=====================================================================================

WHAT CHANGED
  Every link to the home page says Home (menu, footer, and the logo's spoken name); the feature cards'
  first stage reads Home. The menu's Connect now opens join.html. Links from Resources into the home page
  read "on Home".
  Buttons that said Join us or Get the free newsletter read Sign up for our free newsletter.
  Exhibits: the full logo row at the same size and place as every page. Inner Space: the ant walks home in
  1 second; the place and grid animals forage fast on random paths; a drag hint beside the compass arrow.
  Reflex Arcs: all seven reflexes on one page; the knee jerk signal also reaches the brain, marked as not
  part of the reflex. Waves: sliders with clear tracks; the five rhythms look selectable. Chemistry: the
  synapse and the excite and inhibit charts stay on screen with their buttons; the traces run faster.
  Code: each exhibit's styles and scripts moved out of the page into its own .css and .js files (unused
  rules removed); shared exhibit scripts moved into assets/; every page and file opens with a guide comment.

FILES TO UPLOAD
  Everything in the folder (new files: museum/*.css, museum/reflex_arcs.js, museum/chemistry_of_the_brain.js,
  museum/waves_of_the_brain.js, assets/exhibit.js, assets/motion-pause.js, assets/canvas-colors.js).


BRAINSCONNECTED: SIGNUPS AND QUIZ ANSWERS SAVED, NEW VIDEOS (November 27, 2026, later)
=====================================================================================

WHAT CHANGED
  - Signups are saved. The Join us form now saves every signup on our own server: email,
    first name, the answer to "Which would you try first?", and the topics ticked. Each
    answer to the question is also saved on its own, even before an email is typed.
  - Quizzes are back on the site and save their answers too: each finished run of quiz one
    (every answer and the result) and each claim answered in quiz two. No names, no IP
    addresses. A random code in the visitor's browser links one person's quiz and signup.
  - Where it is saved: a folder named brainsconnected-data NEXT TO public_html (one level
    above the site), so no one can open it from a browser. If the server will not allow
    that, it falls back to api/data/, which is locked.
  - All 13 museum videos are re-rendered in the new fonts (Literata headlines, Atkinson
    Hyperlegible Next labels, IBM Plex Mono for numbers with units).
  - Videos can be watched and shared, never downloaded. The Download buttons are gone, the
    player has no download option, and a rule in museum/videos/.htaccess refuses a video
    file unless one of our own pages asks for it.
  - Sharing works on social media: each video has a small watch page (museum/watch/) with
    its own preview picture. Opening the link plays that video in its exhibit.
  - Tagline everywhere: The Nexus for Consumer Neurotech Buyers.
  - Exhibit bylines: By Sharena Rice, PhD, updated November 27, 2026, reviewed by
    Sharena Rice, PhD, Executive Editor, BrainsConnected. Add Jim's name when he reviews.

NEW FILES
  api/collect.php     saves each signup and answer (nothing to edit)
  api/report.php      the team's report page: counts by answer, spreadsheets to download
  api/config.php      the ONLY file to edit in api/ (the report password, see below)
  api/.htaccess, api/data/   lock the settings file and the fallback data folder
  assets/collect.js   sends answers from the pages to api/collect.php
  assets/share.js     the video player and the share window for the exhibits
  museum/watch/       one small page and one preview picture per video
  museum/videos/.htaccess   blocks direct video downloads

DO THIS IN cPANEL AFTER UPLOAD (about ten minutes)
  1. Upload the whole folder as before, including the api folder and the hidden files
     that start with a dot (.htaccess). In File Manager, Settings, tick "Show Hidden Files"
     to check they are there.
  2. Set the report password: open api/config.php in File Manager's editor, find
     BC_REPORT_PASSWORD, put a long password between the quotes, save, and share it only
     with the team. Until then the report page is switched off. Signups and answers are
     saved either way.
  3. Test: on brainsconnected.com/join.html, sign up with your own email. Then open
     brainsconnected.com/api/report.php, enter the password, and look for your signup.
     A folder named brainsconnected-data should now sit next to public_html.
  4. Test a video: open https://brainsconnected.com/museum/videos/ followed by any video's
     file name. It should say Forbidden. The same video should play inside its exhibit.
  5. Test sharing: paste https://brainsconnected.com/museum/watch/waves-beta-dips-when-you-move.html
     into LinkedIn's Post Inspector (linkedin.com/post-inspector). The preview should show
     the video's picture and headline.
  6. To send signups to Mailchimp or a similar service: on the report page, download the
     signups spreadsheet and import it.
  7. Remove from the server, if they are still there: museum/videos/*-9x16*, every
     museum/videos/*-posts.txt, and every museum/videos/*.png. The vertical videos and the
     suggested posts now live in the separate social kit, outside the site.

PRIVACY
  The site now keeps emails and quiz answers. The form says: "We send email only about
  BrainsConnected, and you can leave the list at any time." The quiz page says answers are
  saved without names. To remove someone, delete their lines from the .jsonl files in the
  brainsconnected-data folder. [CHECK with the team: a privacy policy page before launch.]

PHP
  cPanel hosting runs PHP by default. If report.php shows its own code instead of a page,
  ask the host to turn PHP on for the site.


EARLIER NOTES (HISTORY). Where an earlier note disagrees with the newest one at the top, the top wins.

BRAINSCONNECTED: THE WHOLE SITE IN THE NEW HOME PAGE LOOK (November 27, 2026)
=============================================================================

WHAT CHANGED
  - The new home page (index.html) is unchanged and sets the look for everything else:
    Literata headlines, Atkinson Hyperlegible Next body text, IBM Plex Mono for numbers with
    units, and the brighter "punch" coral, gold, and slate.
  - Every page now has the home page's header and footer: the menu with Connect and Join us,
    and the footer with the address, phone, X and in buttons, and the follow line.
  - Join us (join.html) is now the one signup page: the newsletter form, four perks, follow
    links, sponsor information, and upcoming events. connect.html forwards to join.html, so
    old links (including #signup, #follow, #sponsors, #events) still work.
  - Museum: each exhibit card has a drawing on top and says what kind of signal it covers
    (coral electrical, gold chemical, slate maps of space).
  - Team: the decorative colored dots are gone; portraits are ringed in white.
  - Resources, Teach, Quizzes, welcome.html: bigger headlines, brighter buttons and tabs,
    cards that lift on hover, and one color per grade band on Teach.
  - The four exhibits: new fonts throughout (pages and drawings), the home page footer,
    a byline under the credit line, brighter buttons, and Join us in the top bar.
  - The four exhibit summary cards and link previews (museum/bc-*-card.png and
    museum/bc-*-og.png) are rebuilt: new fonts, the credit line under the headline, and the
    correct license (CC BY-NC-ND 4.0; the old cards said CC BY-NC 4.0). The home link
    preview (og-image.png) is rebuilt to match the new home page.
  - Social links on the Join page now match the footer: X @neurotechwriter and the
    Neurotech Reports LinkedIn page (set in assets/connect.js, CONFIG.socials).
  - Old fonts (Source Sans 3, Fraunces italic) are removed from assets/fonts; Fraunces stays
    for the logo wordmark only.

FILES TO UPLOAD
  Upload the whole folder again. Nothing is renamed except that join.html and connect.html
  traded roles (join.html is the page, connect.html forwards).

STILL TO DO BEFORE LAUNCH
  - The product catalog and the privacy policy still need their real page links.

CHECKED
  - No text overlaps or runs out of its box at 320, 390, 768, 1024, 1280, and 1920 pixels
    wide, with every panel open and with kid mode on.
  - No sideways scrolling at any width from 320 to 1920 (checked every 10 pixels on exhibits).
  - axe-core 4.10, WCAG 2.0 to 2.2 A and AA: zero violations on all 12 pages at 360 and
    1280 pixels wide.
  - No script errors, no broken local links or anchors.


BRAINSCONNECTED: ONE SIGNUP FORM (November 26, 2026, evening)
==============================================================

WHAT CHANGED
  - The homepage question "Which would you try first?" and the Connect page newsletter form are now
    one form. It appears on the homepage (in Why join early) and on connect.html, with the same
    question, email, first name, and topics. A vote now always arrives with an email.
  - The interest group buttons in the homepage Connect card are now topics inside that form.
  - The homepage's last band now offers one button: Send the question to a friend.
  - The bookmark box under the homepage headline moved into the thank-you that follows a signup.
  - Files changed: index.html, connect.html, assets/connect.js, assets/site.css.

TO EDIT THE FORM
  Open assets/connect.js. Everything about the form is in CONFIG.signup near the top: the
  question and its answers, the topics, the button words, and the messages. Change it there once
  and both pages update.

BEFORE LAUNCH: CONNECT THE EMAIL LIST
  CONFIG.signup.endpoint in assets/connect.js is empty, so signups are NOT saved yet; the form
  thanks people and tells them the list opens soon. Paste the email service's form address
  (Mailchimp, Google Forms, or similar) between the quotes. Each signup sends: email, first_name,
  first_try (their answer to the question), interest (each topic ticked), and source (home or
  connect, showing which page they signed up on).

BRAINSCONNECTED: EXHIBIT DRAWINGS UPDATE (November 26, 2026, afternoon)
======================================================================

WHAT CHANGED
  - Inner Space exhibit: the ant, touch map, place cell, grid cell, head direction, and speed cell
    figures are redrawn to match the videos. Two new files carry them:
      assets/bc-parts.js        (shared drawing pieces)
      museum/inner_space.js     (the six interactives)
    Both are loaded by museum/A_Brief_History_of_Inner_Space.html; upload all three.
  - Reflex Arcs: museum/reflex_scenes.js and museum/reflex_arcs.html updated (people restyled,
    new one-line summaries).
  - Waves of the Brain: assets/figures.js and museum/waves_of_the_brain.html updated.
  - Chemistry of the Brain: museum/chemistry_of_the_brain.html updated (new section headings;
    three diagrams scroll sideways on phones so their labels stay readable).
  - museum/videos: the beta video and its thumbnails re-rendered (same file names).
  Upload the whole folder as before; nothing was renamed or removed.

BRAINSCONNECTED: COPY AND VIDEO UPDATE (November 26, 2026)
=========================================================

WHAT CHANGED
  - Six videos have new closing lines, each ending on a fact viewers can use:
      coffee (about half of a 3 pm coffee is still in you at 8 pm),
      blinks (you blink about 15 to 20 times a minute),
      place cells (a new room gets its own map within minutes),
      head direction cells (you keep your bearings with your eyes shut),
      landmarks (one touch of a light switch you know resets you),
      beta (with training, a research headset can read the dip).
  - All 13 videos re-rendered; every post text file in museum/videos is rewritten.
  - Wording fixes on three pages: museum/A_Brief_History_of_Inner_Space.html,
    museum/chemistry_of_the_brain.html, resources.html (one word).
  - Updated files: those three pages and everything in museum/videos
    (same file names, so every link still works).
  Nothing else moves. Upload the folder contents the same way as before.

BRAINSCONNECTED: VIDEOS NEVER LOOK PAUSED (November 17, 2026, later)
====================================================================

WHAT CHANGED
  - Every video now keeps moving from start to finish: a thin coral line
    under the picture fills as the video plays, the closing line appears
    word by word, and steady brain wave recordings keep running.
  - Updated files: all 13 videos in museum/videos (same names).
  Nothing else moves.

BRAINSCONNECTED: LANDMARKS VIDEO UPDATE (November 17, 2026)
=========================================================

WHAT CHANGED
  - In the landmarks video, where she thinks she is (a thick blue ring)
    and where she really is (a thin coral ring) are now two circles of the
    same size, so the gap between them is easy to see and they still both
    show when they line up after the touch.
  - Updated files: the landmarks video files in museum/videos (same names).
  Nothing else moves.

BRAINSCONNECTED: CELLS, SIGNALS, AND POINTERS UPDATE (November 16, 2026, latest)
===============================================================================

WHAT CHANGED
  - Spikes are drawn as electrical signals, never as dots: a red glowing
    stretch of the nerve or axon in the reflex scenes, the synapse, and the
    spike video; heat maps of how often a cell fires in the place, grid, and
    head direction videos and the grid cell exhibit.
  - Every cell shows its inside (cream) and the fluid outside it (pale
    blue), labeled, the same on every page and video.
  - Membranes and their channels appear together as one unit; the glutamate
    and GABA panels arrive one at a time, and their voltage traces share one
    level resting line.
  - The headband cross section labels the scalp (skin and muscle) and the
    skull (bone), and the brain has its own color.
  - Light sleep figures move: the forearm and knee shift every few seconds.
  - Spindles and jaw clenches that ride on brain waves sit on a pale gold
    highlight; the blink video does the same.
  - Every pointer line now ends on the part it names (checked by machine).
  - Updated files: assets/figures.js, museum/chemistry_of_the_brain.html,
    museum/waves_of_the_brain.html, museum/reflex_arcs.html,
    museum/A_Brief_History_of_Inner_Space.html, and all 13 videos in
    museum/videos (same names, so every link still works).
  Nothing else moves. Upload the folder contents the same way as before.

BRAINSCONNECTED: HAND AND EYE UPDATE (November 16, 2026, last)
===============================================================

WHAT CHANGED
  - Hand on a mouse: the mouse is now drawn at real size under a
    see-through hand, and a pressed button turns coral.
  - Eyes: the pupil and blink reflex scenes now zoom from the face to a
    close-up of both eyes, with a grey ringed iris, so the pupils
    shrinking and the lids closing are easy to see. The pupil video uses
    the same close-up eyes.
  - Updated files: assets/figures.js, museum/reflex_scenes.js, and the
    beta and pupil videos in museum/videos (same names).
  Nothing else moves. Upload the folder contents the same way as before.

BRAINSCONNECTED: NODE PEOPLE UPDATE (November 16, 2026, final)
==============================================================

WHAT CHANGED
  - Every person on the site and in the videos is now drawn as a "node
    person": soft solid shapes in the logo's colors, with no outlines, two
    dot eyes, and a small smile. Women have long gold hair and a small gold
    pendant; men have short dark hair and a soft collar.
  - Updated files: assets/figures.js, museum/reflex_scenes.js,
    museum/waves_of_the_brain.html, museum/reflex_arcs.html,
    museum/A_Brief_History_of_Inner_Space.html, and all 13 videos in
    museum/videos (same names, so every link still works).
  Nothing else moves. Upload the folder contents the same way as before.

BRAINSCONNECTED: PEOPLE, HANDS, AND VIDEOS UPDATE (November 16, 2026, later)
===========================================================================

WHAT CHANGED SINCE THE EARLIER NOVEMBER 16 UPDATE
  - People: every person is drawn as a gentle, ordinary adult, with grey
    eyes. Hands are drawn as real hands (five rounded fingers, no square
    parts) and face the way the action works, such as palm down on a
    mouse and fingers wrapped around a dumbbell handle.
  - Across the videos and exhibits, the people are about half women and
    half men. The Team page is unchanged.
  - Reflex Arcs: all seven reflex diagrams are redrawn and animated in the
    page (assets: museum/reflex_scenes.js; upload it next to
    reflex_arcs.html). The spinal cord now ends just above the waist, as
    it does in adults.
  - All 13 museum videos are new files with the same names, so every page
    link still works. Each video and its share card have a matching title.
  - assets/figures.js is updated; upload it again.
  Nothing else moves. Upload the folder contents the same way as before.

BRAINSCONNECTED: STYLE UPDATE (November 16, 2026)
==================================================

WHAT CHANGED SINCE THE NOVEMBER 15 LAUNCH UPDATE
  - New shared file: assets/figures.js. It holds the drawings of people
    (heads, a sleeper, a hand on a mouse) used by Waves of the Brain.
    Upload it with the rest of assets/.
  - Waves of the Brain: each rhythm now shows the person doing what the
    rhythm tracks (asleep, drowsy, eyes closed, alert, focused) above the
    signal. The five Waves videos are new files with the same names.
  - Chemistry of the Brain: a new neuron drawing and a new synapse
    animation with an "Add a blocker" button.
  - A Brief History of Inner Space: a new body figure for the touch map.
  - Copy edits on Resources and Teach.
  Nothing else moves. Upload the folder contents the same way as before.

BRAINSCONNECTED: LAUNCH UPDATE (November 15, 2026)
===================================================

WHAT CHANGED SINCE THE NOVEMBER 6 RELEASE
  - The header button now says Connect and opens connect.html: the email
    newsletter form, our social links, sponsor information, and upcoming
    events. join.html still exists but only forwards visitors to Connect,
    so old links keep working.
  - Tagline everywhere: The Nexus for Consumer Neurotech Buyers.
  - Home page: a "Bookmark this site" prompt under the hero, and a
    "Come meet us" band that lists upcoming events. Both events lists hide
    themselves automatically once no events are upcoming.
  - Museum videos: the 32 old videos are replaced by 13 new ones, each with
    every part labeled and tied to everyday life. Repetitive videos were cut.
  - Waves of the Brain: no symbol or label sits on words or traces at any
    window size, and the Rhythm mixer now has a Power slider and a
    Frequency slider for each of the five rhythms, plus presets.
  - License: the exhibits and videos are CC BY-NC-ND 4.0 (Sharena Rice,
    created for BrainsConnected). The license appears only on those pieces,
    never in footers. Footers read "(c) 2026 BrainsConnected. All rights
    reserved."

THREE EDITS TO MAKE IN assets/connect.js (top of the file, CONFIG)
  1. newsletterEndpoint: paste the address your newsletter form submits to.
     Or, in CNotes, replace the <form> in connect.html (marked "SIGNUP
     FORM") with the CNotes newsletter block. Until one of these is done,
     the form politely says the list opens soon.
  2. socials: confirm each link. Only links with an address show.
     LinkedIn, Instagram and X are filled in with our @brainsconnected
     handle and need checking; Bluesky, Threads, TikTok and Mastodon are
     empty and hidden until you add them.
  3. events: the December 9 launch is listed. Add the RSVP link to rsvpUrl
     when it exists. Add future events the same way; past ones drop off.

BRAINSCONNECTED: INITIAL RELEASE (Neurotech Leaders Forum)
==========================================================

This folder is the whole website. Every page links to the others with
relative paths, so it works as long as the folder structure stays exactly
as it is. Nothing needs GitHub.


1. UPLOAD TO CNOTES
-------------------
  1. Unzip brainsconnected-site-2026-11-06.zip on your computer.
  2. In CNotes, open the brainsconnected.com site and choose the option to
     upload a folder (or upload files into the site's root folder).
  3. Upload the CONTENTS of brainsconnected-site-2026-11-06 so that index.html sits at
     the top level of the site, with the folders assets/, img/ and museum/
     beside it. Keep museum/videos/ inside museum/.
  4. Set index.html as the home page if CNotes asks.
  5. Make the edits listed at the top of this file in assets/connect.js
     (or swap in the CNotes form block in connect.html).
  6. If CNotes already has older copies of index.html, museum.html,
     team.html, quiz.html, resources.html, teach.html, or bc-core.css,
     replace them. bc-core.css is no longer used; all pages now share
     assets/site.css.

  Do not rename files or folders, and do not paste the pages into separate
  Custom HTML blocks one by one. The pages depend on assets/site.css,
  assets/site.js, the img/ folder, and the museum/ folder sitting where
  they are.


2. WHAT IS IN THE FOLDER
------------------------
  index.html            Home
  museum.html           Museum: four exhibit cards
  quiz.html             Quizzes
  resources.html        Resources (four tabs: I use, I build, I teach, I am learning)
  teach.html            Teach (K-12 lesson plans)
  team.html             Team
  connect.html          Connect: newsletter form, social links, sponsors, events
  join.html             Forwards old links to connect.html
  assets/connect.js     Events, social links, bookmark button, form behavior (edit CONFIG at the top)
  assets/site.css       One stylesheet for every page (sizing, colors, accessibility)
  assets/site.js        Mobile menu button
  assets/fonts.css, assets/fonts/   The two typefaces, stored locally (open license)
  img/                  Story art and team portraits
  museum/               The four exhibits, their summary cards and link previews
  museum/videos/        13 short videos and their thumbnails
  favicon.svg, favicon-32.png, favicon.ico, apple-touch-icon.png   Browser icons
  og-image.png          Link preview image for the home page


3. TEST AFTER UPLOAD (five minutes)
-----------------------------------
  [ ] brainsconnected.com opens the home page.
  [ ] Click every item in the top menu: Discover, Museum, Quizzes,
      Resources, Teach, Team, Connect. None should show
      "404 page not found".
  [ ] On Museum, open each of the four exhibits, then use the exhibit's
      top menu to jump between them and back to Museum.
  [ ] In any exhibit, scroll to "Share it". Click a thumbnail or Watch:
      the video plays on the page in a player window. Then click Download on one video
      (it saves the short video). Click Share: a window offers LinkedIn,
      Facebook, X, Bluesky, Email, and Copy link (and "Share from this
      device" on phones). Escape closes it.
  [ ] Narrow the browser window to phone width, or open the site on a
      phone. The menu collapses into a "Menu" button, and nothing should
      run off the right edge.
  [ ] Press Tab on the home page. The first stop is a "Skip to main
      content" link.


4. LINKS THAT LEAVE THIS FOLDER
-------------------------------
  Every page, image, video, font, and button links inside this folder.
  The only addresses that leave it are on purpose:
    - Source citations on Resources and Teach (OpenBCI, MNE, PhysioNet,
      news articles, and similar). They credit the original sources.
    - The Creative Commons license link on each exhibit.
    - Link previews (og:image) use full addresses because social sites
      require them. They assume the site lives at
      https://brainsconnected.com/. If it lives anywhere else, search the
      HTML files for "https://brainsconnected.com/" and change it.

  What used to point to sharenarice.com now lives here: "Connect" goes to connect.html (formerly join.html),
  "Read the letter" goes to the founder's letter on the home
  page, and the CES 2025 story card is now a card without a link.

  Removed on purpose: the About page (no About page exists, so the link
  was a 404), the "brain data privacy policy" link (the policy page does
  not exist yet; the sentence stays, the dead link is gone), and the old
  Neurotech Reports address and social links in the footers.


5. ACCESSIBILITY (ADA / WCAG 2.1 AA)
------------------------------------
  Checked with axe-core 4.10 against WCAG 2.0, 2.1 and 2.2 A and AA rules
  on every page at 360, 1280 pixels wide (overflow also checked at 768 and
  1920), including kid mode, a finished quiz, all four Resources tabs, the
  Waves rhythm mixer, opened
  lesson plans, and opened exhibit items. Result: zero violations, zero
  sideways scrolling.

  What the site does:
    - Skip link to the main content on every page; header, nav, main and
      footer landmarks; one h1 per page.
    - Text and buttons meet 4.5:1 contrast (accent colors were darkened
      for text; the brand colors are unchanged in artwork).
    - Color never carries meaning alone: charts and diagrams also use
      labels, letters, or marker shapes, checked with red-green and
      blue-yellow color blindness simulations and in grayscale.
    - No text is smaller than 13 pixels except the logo tagline and the
      one-line credit. Kid mode reads at about a third to fourth grade
      level overall.
    - Visible keyboard focus on every link, button, tab, and slider.
    - Mobile menu is a real button with aria-expanded; Escape closes it.
    - The Share window is a real dialog: keyboard focus moves into it,
      Escape closes it, and focus returns to the button that opened it.
    - Every exhibit has a "Pause motion" button that freezes all animation.
      Visitors whose device asks for reduced motion get it paused
      automatically.
    - Images, diagrams, animated canvases, and sliders have text labels.
    - Text resizes with browser zoom up to 200 percent without breaking.
    - The videos are silent, so they need no captions; each one's single
      idea is written as text beside its thumbnail and in the exhibit.

  Automated tools catch roughly a third to a half of accessibility
  problems. A short manual pass with a screen reader (VoiceOver on Mac or
  iPhone, NVDA on Windows) before the Forum is worth doing.


Exhibits and videos: Sharena Rice, created for BrainsConnected,
licensed CC BY-NC-ND 4.0 (creativecommons.org/licenses/by-nc-nd/4.0).
