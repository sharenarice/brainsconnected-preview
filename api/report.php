<?php
/* =====================================================================
   BrainsConnected: team report
   ---------------------------------------------------------------------
   What it does: reads the files collect.php writes and shows, behind a
   password (set in config.php), what the community is thinking about:
     1. Signups, with the newest first and a spreadsheet download
        (the download imports straight into an email service).
     2. "Which would you try first?" counts, from signups and picks.
     3. Topics people ticked.
     4. Quiz one: which result people landed on, and every answer.
     5. Quiz two: how many people got each claim right.
   Every section can be downloaded as a CSV spreadsheet.
   ===================================================================== */
require __DIR__ . '/config.php';
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
session_start();

if (BC_REPORT_PASSWORD === '') { http_response_code(403); exit('The report is switched off. Set BC_REPORT_PASSWORD in api/config.php to turn it on.'); }
if (isset($_POST['password'])) {
  if (hash_equals(BC_REPORT_PASSWORD, (string)$_POST['password'])) { session_regenerate_id(true); $_SESSION['bc_team'] = true; }
  else { sleep(2); $wrong = true; }
}
if (isset($_GET['logout'])) { $_SESSION = []; session_destroy(); header('Location: report.php'); exit; }

function h($t) { return htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8'); }
$css = 'body{font:16px/1.5 "Atkinson Hyperlegible Next",Verdana,sans-serif;background:#F5EDE1;color:#2B2620;margin:0;padding:32px 20px}
main{max-width:980px;margin:0 auto}h1,h2{font-family:Literata,Georgia,serif;line-height:1.2}h1{font-size:32px}h2{font-size:24px;margin-top:40px}
section{background:#fff;border-radius:22px;padding:22px 24px;margin:18px 0;box-shadow:0 6px 24px rgba(43,38,32,.08)}
table{border-collapse:collapse;width:100%;font-size:15px}td,th{text-align:left;padding:7px 8px;border-bottom:1px solid #EDE1D0;vertical-align:top}
th{color:#5A5348}.bar{display:inline-block;height:12px;border-radius:6px;background:#E0603F;vertical-align:middle;margin-right:8px}
a,button{color:#B8452A;font-weight:600}button,input{font:inherit;padding:10px 16px;border-radius:999px;border:2px solid #B8452A}
button{background:#B8452A;color:#fff;cursor:pointer}.muted{color:#5A5348}';

if (empty($_SESSION['bc_team'])) {
  echo '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Team report</title><link rel="stylesheet" href="../assets/fonts.css"><style>' . $css . '</style><main><h1>Team report</h1>';
  if (!empty($wrong)) echo '<p>That password did not match.</p>';
  echo '<form method="post"><label for="p">Password</label><br><input id="p" name="password" type="password" autocomplete="current-password" required> <button>Open</button></form></main>';
  exit;
}

// Read every line of one kind's file into a list of records.
function rows($kind) {
  $out = [];
  foreach ([BC_DATA_DIR, __DIR__ . '/data'] as $dir) {
    $f = $dir . '/' . $kind . '.jsonl';
    if (is_file($f)) foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) { $r = json_decode($line, true); if ($r) $out[] = $r; }
  }
  return $out;
}
// Count how often each value appears (lists count every item).
function tally($records, $field) {
  $c = [];
  foreach ($records as $r) foreach ((array)($r[$field] ?? []) as $v) $c[$v] = ($c[$v] ?? 0) + 1;
  arsort($c); return $c;
}
function bars($counts) {
  if (!$counts) return '<p class="muted">Nothing yet.</p>';
  $max = max($counts); $s = '<table>';
  foreach ($counts as $k => $n) $s .= '<tr><td>' . h($k) . '</td><td style="width:55%"><span class="bar" style="width:' . round(80 * $n / $max) . '%"></span>' . $n . '</td></tr>';
  return $s . '</table>';
}

$signup = rows('signup'); $pick = rows('pick'); $quiz = rows('quiz'); $tf = rows('truefalse');

// CSV download: report.php?csv=signup (or pick, quiz, truefalse).
if (isset($_GET['csv']) && isset(BC_KINDS[$_GET['csv']])) {
  $kind = $_GET['csv']; $list = rows($kind);
  $cols = array_merge(['time', 'page', 'visit'], array_map(function ($f) { return rtrim($f, '[]'); }, BC_KINDS[$kind]));
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="brainsconnected-' . $kind . '-' . gmdate('Y-m-d') . '.csv"');
  $o = fopen('php://output', 'w'); fputcsv($o, $cols);
  foreach ($list as $r) fputcsv($o, array_map(function ($c) use ($r) {
    $v = $r[$c] ?? ''; $v = is_array($v) ? implode('; ', $v) : $v;
    return preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v;   // stops a spreadsheet from running a value as a formula
  }, $cols));
  exit;
}

// Quiz one answers are saved as "Question → Answer"; group them by question.
$byQuestion = [];
foreach ($quiz as $r) foreach ((array)($r['answers'] ?? []) as $qa) {
  $parts = explode(' → ', $qa, 2); if (count($parts) < 2) continue;
  $byQuestion[$parts[0]][$parts[1]] = ($byQuestion[$parts[0]][$parts[1]] ?? 0) + 1;
}
// Quiz two: right answers out of all answers, per claim.
$claims = [];
foreach ($tf as $r) { $k = ($r['claim_number'] ?? '?') . '. ' . ($r['claim'] ?? '');
  $claims[$k]['n'] = ($claims[$k]['n'] ?? 0) + 1; if (($r['correct'] ?? '') === 'yes') $claims[$k]['right'] = ($claims[$k]['right'] ?? 0) + 1; }
ksort($claims, SORT_NATURAL);

echo '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Team report</title><link rel="stylesheet" href="../assets/fonts.css"><style>' . $css . '</style><main>';
echo '<h1>What the community is thinking about</h1><p class="muted">Updated ' . gmdate('F j, Y, H:i') . ' UTC. <a href="?logout=1">Log out</a></p>';

echo '<h2>1. Signups (' . count($signup) . ')</h2><section><p><a href="?csv=signup">Download signups as a spreadsheet</a></p><table><tr><th>When (UTC)</th><th>Email</th><th>Name</th><th>Would try first</th><th>Topics</th><th>From</th></tr>';
foreach (array_slice(array_reverse($signup), 0, 100) as $r) echo '<tr><td>' . h(substr($r['time'], 0, 16)) . '</td><td>' . h($r['email'] ?? '') . '</td><td>' . h($r['first_name'] ?? '') . '</td><td>' . h($r['first_try'] ?? '') . '</td><td>' . h(implode(', ', (array)($r['interest'] ?? []))) . '</td><td>' . h($r['source'] ?? '') . '</td></tr>';
echo '</table>' . (count($signup) > 100 ? '<p class="muted">Showing the newest 100. The download has everyone.</p>' : '') . '</section>';

// One answer per person: picks and signups from the same visit code count once, using the latest answer.
$latest = [];
foreach (array_merge($pick, $signup) as $i => $r) if (!empty($r['first_try'])) {
  $who = $r['visit'] ?: 'row' . $i;
  if (!isset($latest[$who]) || $r['time'] >= $latest[$who]['time']) $latest[$who] = $r;
}
echo '<h2>2. Which would you try first? (' . count($latest) . (count($latest) === 1 ? ' person' : ' people') . ')</h2><section><p class="muted">Everyone who picked an answer, with or without an email, counted once each. <a href="?csv=pick">Download every pick</a></p>' . bars(tally(array_values($latest), 'first_try')) . '</section>';
echo '<h2>3. Topics people chose</h2><section>' . bars(tally($signup, 'interest')) . '</section>';

echo '<h2>4. Quiz one (' . count($quiz) . ' finished)</h2><section><p><a href="?csv=quiz">Download quiz one</a></p><h3>Top result</h3>' . bars(tally($quiz, 'result')) . '<h3>Budget</h3>' . bars(tally($quiz, 'budget'));
foreach ($byQuestion as $q => $counts) { arsort($counts); echo '<h3>' . h($q) . '</h3>' . bars($counts); }
echo '</section>';

echo '<h2>5. Quiz two (' . count($tf) . ' answers)</h2><section><p><a href="?csv=truefalse">Download quiz two</a></p><table><tr><th>Claim</th><th>Answered</th><th>Got it right</th></tr>';
foreach ($claims as $k => $c) echo '<tr><td>' . h($k) . '</td><td>' . $c['n'] . '</td><td>' . round(100 * ($c['right'] ?? 0) / $c['n']) . ' percent</td></tr>';
echo '</table></section></main>';
