<?php
/* =====================================================================
   BrainsConnected: answer collector
   ---------------------------------------------------------------------
   What it does: the site's forms and quizzes send each answer here, and
   this file adds it as one line to a data file, one file per kind:
     signup.jsonl     newsletter signups (email, name, answer, topics)
     pick.jsonl       answers to "Which would you try first?"
     quiz.jsonl       finished runs of quiz one (answers and result)
     truefalse.jsonl  answers in quiz two, one line per claim
   Each line is one JSON record with the time (UTC), the kind, the page,
   an anonymous visit code (a random code the browser keeps, so one
   person's quiz and signup can be read together), and the fields
   allowed for that kind in config.php. No IP address is kept.
   Read the results at api/report.php, or open the files in cPanel
   File Manager (folder set in config.php).
   Fed by: assets/collect.js (quizzes, picks) and assets/connect.js (signups).
   ===================================================================== */
require __DIR__ . '/config.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

function reply($code, $ok) { http_response_code($code); echo json_encode(['ok' => $ok]); exit; }

// 1. Accept only POSTs from our own pages.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, false);
$from = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = $from ? parse_url($from, PHP_URL_HOST) : '';
if ($host && !in_array(strtolower($host), BC_ALLOWED_HOSTS, true)) reply(403, false);
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > BC_MAX_BYTES) reply(413, false);

// 2. Read the message: JSON (quizzes) or a normal form post (signup form).
$type = $_SERVER['CONTENT_TYPE'] ?? '';
$in = stripos($type, 'json') !== false ? json_decode(file_get_contents('php://input'), true) : $_POST;
if (!is_array($in)) reply(400, false);

// 3. A filled-in hidden "website" box means a spam robot: say thanks, save nothing.
if (!empty($in['website'])) reply(200, true);

$kind = $in['kind'] ?? '';
if (!isset(BC_KINDS[$kind])) reply(400, false);

// 4. Keep only the allowed fields, as short plain text.
function clean($v) { return mb_substr(trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)$v)), 0, 300); }
$rec = ['time' => gmdate('c'), 'kind' => $kind,
        'page' => clean($in['page'] ?? ''), 'visit' => clean($in['visit'] ?? '')];
foreach (BC_KINDS[$kind] as $field) {
  $isList = substr($field, -2) === '[]';
  $name = $isList ? substr($field, 0, -2) : $field;
  $value = $in[$name] ?? ($in[$field] ?? null);   // forms send lists as name[] or name
  if ($value === null || $value === '') continue;
  $rec[$name] = $isList ? array_slice(array_map('clean', (array)$value), 0, 30) : clean(is_array($value) ? implode(', ', $value) : $value);
}
if ($kind === 'signup' && !filter_var($rec['email'] ?? '', FILTER_VALIDATE_EMAIL)) reply(400, false);

// 5. Add the line to the right file (folder from config.php, or the locked fallback).
$dir = BC_DATA_DIR;
if (!is_dir($dir) && !@mkdir($dir, 0750, true)) $dir = __DIR__ . '/data';
$file = $dir . '/' . $kind . '.jsonl';
if (is_file($file) && filesize($file) > BC_MAX_FILE_MB * 1048576) reply(507, false);
$ok = @file_put_contents($file, json_encode($rec, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND | LOCK_EX);
reply($ok === false ? 500 : 200, $ok !== false);
