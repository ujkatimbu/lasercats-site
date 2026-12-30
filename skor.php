<?php
/* Lasercats: The Brief Burner, herkesin gordugu puan listesi.
   Tutulan: oyuncunun yazdigi ad, puani, hafta, kedi, tarih ve tarayicisindaki rastgele numaranin ozeti. IP yazilmaz.
   GET          -> ilk 10 + tek kullanimlik jeton     POST -> puan kaydet     ?r=anahtar -> silme sayfasi */
const ANAHTAR = 'dff2e98dca17c058267860679c1b4d4c851fb8a5bb6ec33f6a6fcef4c81102ba';   /* rapor baglantisinin ozeti; baglantinin kendisi burada degil */
const ILK = 10; const EN_COK = 300;
date_default_timezone_set('Europe/Vienna');
$d = __DIR__ . '/.skor'; header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-store'); header('Referrer-Policy: no-referrer'); header('X-Content-Type-Options: nosniff');
if (!is_dir($d)) @mkdir($d, 0755); if (!is_file("$d/.htaccess")) @file_put_contents("$d/.htaccess", "Require all denied\n");
function ver($o, $k = 200) { http_response_code($k); header('Content-Type: application/json; charset=utf-8'); echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function metin($v) { return is_scalar($v) ? (string)$v : ''; }

/* tek dosya, kilitli: ayni anda iki kisi kaydederse sirayla */
function defter($is) {
  global $d; $f = @fopen("$d/liste.php", 'c+'); if (!$f || !flock($f, LOCK_EX)) ver(['hata' => 'x', 'ilk' => []], 500);
  $h = stream_get_contents($f); $j = json_decode(substr($h, (int)strpos($h, "\n") + 1), true); if (!is_array($j)) { if (strlen($h) > 60) @copy("$d/liste.php", "$d/bozuk-" . date('YmdHis') . '.php'); $j = []; }
  $j += ['giz' => bin2hex(random_bytes(32)), 'tuz' => ['', ''], 'puan' => [], 'eski' => [], 'hiz' => []]; $once = json_encode($j, JSON_UNESCAPED_UNICODE);
  if ($j['tuz'][0] !== date('Y-m-d')) { $j['tuz'] = [date('Y-m-d'), bin2hex(random_bytes(16))]; $j['hiz'] = []; }
  $c = $is($j); $yeni = json_encode($j, JSON_UNESCAPED_UNICODE); if ($yeni && ($yeni !== $once || $h === '')) { $yaz = "<?php http_response_code(404); exit; ?>\n" . $yeni; rewind($f); if (fwrite($f, $yaz) === strlen($yaz)) ftruncate($f, strlen($yaz)); fflush($f); }
  flock($f, LOCK_UN); fclose($f); return $c;
}
function sirala(&$p) { uasort($p, fn($a, $b) => [$b['p'], $a['z']] <=> [$a['p'], $b['z']]); }
function kimlik($v) { return preg_match('/^[a-z0-9]{16}$/', $v = metin($v)) ? substr(hash('sha256', 'lc|' . $v), 0, 20) : ''; }
function liste($j, $k) { $o = []; $ben = null; $n = 0; foreach ($j['puan'] as $q => $s) { $n++; $r = ['ad' => $s['ad'], 'puan' => $s['p'], 'hafta' => $s['h'], 'kedi' => $s['c']]; if ($k !== '' && (string)$q === $k) { $r['ben'] = 1; $ben = $r + ['sira' => $n]; } if ($n <= ILK) $o[] = $r; elseif ($ben) break; } return ['ilk' => $o, 'ben' => $ben]; }
function imza($j, $s) { return substr(hash_hmac('sha256', $s, $j['giz']), 0, 32); }
function jeton($j) { $s = time() . '.' . bin2hex(random_bytes(8)); return $s . '.' . imza($j, $s); }

/* ad: harf, rakam, birkac isaret. Kufur listesi kisa tutuldu; kacan olursa silme sayfasi var */
function temiz($v) {
  $v = metin($v); if (!preg_match('//u', $v)) return ''; $v = trim(preg_replace(['/[^\p{L}\p{M}\p{N} ._\-!?\'&+]/u', '/\s+/u'], ['', ' '], $v)); preg_match('/^\X{0,14}/u', $v, $m); $v = trim($m[0] ?? ''); if (strlen($v) > 60 || !preg_match('/[\p{L}\p{N}]/u', $v)) return '';
  $q = strtr($v, ['ı' => 'i', 'İ' => 'i', 'I' => 'i', 'ş' => 's', 'Ş' => 's', 'ç' => 'c', 'Ç' => 'c', 'ğ' => 'g', 'Ğ' => 'g', 'ö' => 'o', 'Ö' => 'o', 'ü' => 'u', 'Ü' => 'u', '0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '7' => 't', '!' => 'i']);
  $q = strtolower($q); $ham = preg_replace('/[^a-z]/', '', $q); $t = preg_replace('/(.)\1+/', '$1', $ham); $k = preg_split('/[^a-z]+/', $q, -1, PREG_SPLIT_NO_EMPTY);
  foreach (['fuck', 'cunt', 'nigger', 'nigga', 'fagot', 'faggot', 'whore', 'pusy', 'hitler', 'orospu', 'siktir', 'sikey', 'sikis', 'sikim', 'amcik', 'yarak', 'yarrak', 'pezevenk', 'kahpe', 'gavat', 'ibne', 'serefsiz', 'gotveren', 'amina', 'aminak', 'fotze', 'hurensohn', 'arschloch', 'wichser'] as $w) if (strpos($t, $w) !== false || strpos($ham, $w) !== false) return null;
  if (array_intersect($k, ['sik', 'amk', 'aq', 'pic', 'dick', 'cock', 'shit', 'bitch', 'slut', 'nazi', 'rape', 'penis', 'fick', 'porn'])) return null; return $v;
}

$r = metin($_POST['r'] ?? $_GET['r'] ?? '');
if ($r !== '') {
  if (!hash_equals(ANAHTAR, hash('sha256', $r))) { http_response_code(404); exit; }
  if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($s = metin($_POST['sil'] ?? '')) !== '') { defter(function (&$j) use ($s) { unset($j['puan'][$s]); }); header('Location: skor.php?r=' . rawurlencode($r), true, 303); exit; }
  $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES); $p = defter(fn(&$j) => $j['puan']); header('Content-Type: text/html; charset=utf-8'); header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'");
  echo "<!doctype html><html lang=tr><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Lasercats skorlar</title><style>body{margin:0;background:#070806;color:#f2ebe2;font:16px/1.4 Archivo,'Helvetica Neue',Arial,sans-serif;padding:24px 18px 60px}main{max-width:720px;margin:auto}h1{font-size:26px}form{display:grid;grid-template-columns:34px 1fr auto auto;gap:12px;align-items:center;padding:8px 10px;border-bottom:1px solid #1d2019}b{overflow-wrap:anywhere}small{color:#9aa093}button{font:inherit;color:#f2ebe2;background:#3a120e;border:0;border-radius:99px;min-height:40px;padding:6px 16px}a{color:#84ef00}</style><main><p><a href='olcum.php?r=" . $e(rawurlencode($r)) . "'>Rapora dön</a></p><h1>Oyun skorları (" . count($p) . ')</h1>'; $n = 0;
  foreach ($p as $k => $s) echo '<form method=post><input type=hidden name=r value="' . $e($r) . '"><input type=hidden name=sil value="' . $e($k) . '"><span>' . ++$n . '</span><b>' . $e($s['ad']) . '<br><small>' . date('d.m.Y H:i', $s['z']) . ', hafta ' . (int)$s['h'] . '</small></b><span>' . number_format($s['p'], 0, ',', '.') . '</span><button>Sil</button></form>'; if (!$p) echo '<p>Henüz kayıt yok.</p>'; exit('</main></html>');
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { $k = kimlik($_GET['kim'] ?? ''); ver(defter(fn(&$j) => liste($j, $k) + ['jeton' => jeton($j)])); }

$h = metin($_SERVER['HTTP_ORIGIN'] ?? ''); if ($h !== '' && parse_url($h, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) ver(['hata' => 'x', 'ilk' => []], 403);
$b = file_get_contents('php://input', false, null, 0, 2001); $i = strlen($b) > 2000 ? null : json_decode($b, true); if (!is_array($i) || ($k = kimlik($i['kim'] ?? '')) === '') ver(['hata' => 'x', 'ilk' => []], 400);
$ip = metin($_SERVER['REMOTE_ADDR'] ?? '');
ver(defter(function (&$j) use ($i, $k, $ip) {
  $son = fn($x) => ['hata' => $x] + liste($j, $k) + ['jeton' => metin($i['jeton'] ?? '')];
  $z = substr(hash('sha256', $j['tuz'][1] . $ip), 0, 12); $j['hiz'][$z] = array_values(array_filter($j['hiz'][$z] ?? [], fn($t) => $t > time() - 600)); if (count($j['hiz'][$z]) >= 25) return $son('dolu'); $j['hiz'][$z][] = time(); if (count($j['hiz']) > 3000) $j['hiz'] = array_slice($j['hiz'], -2000, null, true);
  $ad = temiz($i['ad'] ?? ''); if ($ad === '' || $ad === null) return $son('ad');
  $t = explode('.', metin($i['jeton'] ?? '')); if (count($t) !== 3 || !hash_equals(imza($j, "$t[0].$t[1]"), $t[2])) return $son('oyun');
  /* jeton oyun baslarken verilir: gecen sure puana ve haftaya yetmeli */
  $sn = time() - (int)$t[0]; $p = is_numeric($i['puan'] ?? null) ? (int)$i['puan'] : -1; $w = is_numeric($i['hafta'] ?? null) ? (int)$i['hafta'] : 0;
  if ($sn < 3 || $sn > 43200 || $p < 0 || $p > 15000 + $sn * 14000 || $p > 3000000 * $w || $w < 1 || $w > 1 + intdiv($sn, 105)) return $son('oyun');
  $sahip = $j['eski'][$t[1]] ?? null; if ($sahip !== null && $sahip !== $k) return $son('oyun'); if ($sahip === null) { $j['eski'][$t[1]] = $k; if (count($j['eski']) > 2000) $j['eski'] = array_slice($j['eski'], -1500, null, true); }
  $e = $j['puan'][$k] ?? null; if ($sahip === null && (!$e || $p > $e['p'])) $e = ['ad' => $ad, 'p' => $p, 'h' => $w, 'c' => empty($i['kedi']) ? 0 : 1, 'z' => time()]; elseif (!$e) return $son('oyun'); $e['ad'] = $ad; $j['puan'][$k] = $e;
  sirala($j['puan']); if (count($j['puan']) > EN_COK) $j['puan'] = array_slice($j['puan'], 0, EN_COK, true); $l = liste($j, $k); if (!$l['ben']) $l['ben'] = ['ad' => $ad, 'puan' => $e['p'], 'hafta' => $e['h'], 'kedi' => $e['c'], 'ben' => 1, 'sira' => EN_COK + 1]; return $l + ['jeton' => metin($i['jeton'])];
}));
