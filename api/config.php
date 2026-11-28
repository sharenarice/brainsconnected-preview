<?php
/* =====================================================================
   BrainsConnected: settings for the answer collector (api/collect.php)
   and the team report (api/report.php). This is the only file in api/
   anyone should need to edit. Visitors never see it: the server runs
   PHP files instead of showing them.
   ===================================================================== */

/* Where answers are saved. The default is a folder named
   brainsconnected-data NEXT TO public_html (one level above the site),
   so nobody can open the files from a browser. If the server will not
   allow that folder, collect.php falls back to api/data/, which the
   .htaccess file in that folder locks. */
define('BC_DATA_DIR', dirname(__DIR__, 2) . '/brainsconnected-data');

/* Password for the team report at brainsconnected.com/api/report.php.
   Empty means the report is switched off. Pick a long one and share it
   only with the team. [CHECK: set before launch] */
define('BC_REPORT_PASSWORD', '');

/* Only pages on these sites may send answers. Add a staging address here
   if the site is ever tested somewhere else. */
define('BC_ALLOWED_HOSTS', ['brainsconnected.com', 'www.brainsconnected.com', 'localhost', '127.0.0.1']);

/* Safety limits: the biggest single message accepted, and the size at
   which a data file stops growing (so a flood of junk cannot fill the disk). */
define('BC_MAX_BYTES', 8000);
define('BC_MAX_FILE_MB', 50);

/* What each kind of record may contain. Anything else sent is dropped.
   Lists (several values) are marked with []. */
define('BC_KINDS', [
  'signup'    => ['source', 'email', 'first_name', 'first_try', 'interest[]'],  // newsletter form (join.html)
  'pick'      => ['source', 'first_try'],                                      // an answer to "Which would you try first?", even before an email
  'quiz'      => ['source', 'answers[]', 'result', 'second', 'budget'],        // quiz one on quiz.html, sent when it finishes
  'truefalse' => ['source', 'claim_number', 'claim', 'said', 'correct'],       // quiz two on quiz.html, one record per claim answered
]);
