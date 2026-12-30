<?php
/* Lasercats: kimliksiz ziyaret olcumu. Cerez yok, IP yazilmaz, kisi izlenmez.
   Ayni gunku ziyaretciyi bir kere saymak icin IP + tarayici, her gun silinip yenilenen rastgele bir tuzla ozetlenir; ertesi gun geri cevrilemez. */
const ANAHTAR = 'dff2e98dca17c058267860679c1b4d4c851fb8a5bb6ec33f6a6fcef4c81102ba';   /* rapor baglantisinin ozeti; baglantinin kendisi burada degil */
if (!function_exists('mb_substr')) { function mb_substr($s, $a, $n) { return substr($s, $a, $n); } }
date_default_timezone_set('Europe/Vienna');
$d = __DIR__ . '/.olcum'; header('X-Robots-Tag: noindex, nofollow'); header('Cache-Control: no-store'); header('Referrer-Policy: no-referrer');
if (!is_dir($d)) { @mkdir($d, 0755); @file_put_contents("$d/.htaccess", "Require all denied\n"); }
function son($k) { http_response_code($k); exit; }
function kis($v, $n = 60) { return is_scalar($v) ? mb_substr(trim(preg_replace('/[\x00-\x1f<>]+/u', ' ', (string)$v)), 0, $n) : ''; }
function sayi($v, $m) { return is_numeric($v) ? max(0, min($m, (int)round($v))) : 0; }
function sozluk($v, $m, $n = 40) { $o = []; if (is_array($v)) foreach (array_slice($v, 0, $n, true) as $k => $x) if (($k = kis($k)) !== '') $o[$k] = sayi($x, $m); return $o; }

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $ua = $_SERVER['HTTP_USER_AGENT'] ?? ''; if ($ua === '' || preg_match('/bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternal|whatsapp|monitor|curl|python/i', $ua)) son(204);
  $h = $_SERVER['HTTP_ORIGIN'] ?? ''; if ($h !== '' && parse_url($h, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'])) son(403);
  $b = file_get_contents('php://input', false, null, 0, 8001); $j = strlen($b) > 8000 ? null : json_decode($b, true); if (!is_array($j) || !preg_match('/^[a-z0-9]{8,16}$/', $j['i'] ?? '')) son(400);
  $gun = date('Y-m-d'); $f = fopen("$d/tuz.php", 'c+'); if (!$f) son(500); flock($f, LOCK_EX); $t = preg_match('/(\d{4}-\d\d-\d\d) ([0-9a-f]{32})/', stream_get_contents($f), $m0) ? [$m0[1], $m0[2]] : []; if (($t[0] ?? '') !== $gun) { $t = [$gun, bin2hex(random_bytes(16))]; ftruncate($f, 0); rewind($f); fwrite($f, '<?php exit; /* ' . implode(' ', $t) . ' */'); } fclose($f);
  $kim = substr(hash('sha256', $t[1] . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $ua), 0, 10);
  $o = ['z' => time(), 'g' => $gun, 'k' => $kim, 'i' => $j['i'], 'ref' => kis($j['ref'] ?? ''), 'kay' => kis($j['kay'] ?? '', 30), 'dil' => kis($j['dil'] ?? '', 8), 'yer' => kis($j['yer'] ?? '', 40), 'cih' => in_array($j['cih'] ?? '', ['telefon', 'tablet', 'bilgisayar'], true) ? $j['cih'] : '?', 'sure' => sayi($j['sure'] ?? 0, 14400), 'kaydir' => sayi($j['kaydir'] ?? 0, 100),
    'bol' => sozluk($j['bol'] ?? 0, 14400), 'tik' => sozluk($j['tik'] ?? 0, 500), 'film' => sozluk($j['film'] ?? 0, 100), 'oyun' => sozluk($j['oyun'] ?? 0, 100000000)];
  $y = "$d/" . date('Y-m') . '.php'; clearstatcache(); if (!is_file($y)) file_put_contents($y, "<?php http_response_code(404); exit; ?>\n", LOCK_EX); if (is_file($y) && filesize($y) > 40e6) son(204);
  file_put_contents($y, json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND | LOCK_EX); son(204);
}

if (!hash_equals(ANAHTAR, hash('sha256', (string)($_GET['r'] ?? '')))) son(404);
$n = max(1, min(366, (int)($_GET['gun'] ?? 7))); $bas = date('Y-m-d', strtotime('-' . ($n - 1) . ' days')); $S = [];
foreach (glob("$d/2*.php") ?: [] as $y) { if (basename($y, '.php') < substr($bas, 0, 7)) continue; $f = fopen($y, 'r'); while (($l = fgets($f)) !== false) { $o = json_decode($l, true); if ($o && $o['g'] >= $bas) { $e = $S[$o['i']] ?? null; if (!$e || $o['sure'] >= $e['sure']) $S[$o['i']] = $o; } } fclose($f); }
function ekle(&$a, $k, $v = 1) { $a[$k] = ($a[$k] ?? 0) + $v; }
function dk($s) { return $s >= 60 ? floor($s / 60) . ' dk ' . ($s % 60) . ' sn' : round($s) . ' sn'; }
$gunler = $kisi = $ref = $yer = $cih = $dil = $kay = $bol = $tik = $film = $fs = $kd = []; $top = $kisa = 0; $oy = ['acan' => 0, 'basla' => 0, 'biten' => 0, 'sure' => 0, 'rekor' => 0, 'Ersel' => 0, 'Tolga' => 0, 'mail' => 0];
for ($i = $n - 1; $i >= 0; $i--) $gunler[date('Y-m-d', strtotime("-$i days"))] = 0;
foreach ($S as $o) {
  $kisi[$o['g'] . $o['k']] = 1; ekle($gunler, $o['g']); ekle($ref, $o['ref'] ?: 'Doğrudan / bilinmiyor'); ekle($yer, $o['yer'] ?: '?'); ekle($cih, $o['cih']); ekle($dil, $o['dil'] ?: '?'); if ($o['kay']) ekle($kay, $o['kay']); $top += $o['sure']; if ($o['sure'] < 8) $kisa++;
  foreach ($o['bol'] as $k => $v) { ekle($bol, $k, $v); } foreach ($o['tik'] as $k => $v) ekle($tik, $k, $v); foreach ($o['film'] as $k => $v) { ekle($film, $k); ekle($fs, $k, $v); }
  if ($q = $o['oyun']) { $oy['acan']++; $oy['basla'] += $q['basla'] ?? 0; $oy['biten'] += $q['biten'] ?? 0; $oy['sure'] += $q['sure'] ?? 0; $oy['mail'] += $q['mail'] ?? 0; $oy['Ersel'] += $q['Ersel'] ?? 0; $oy['Tolga'] += $q['Tolga'] ?? 0; $oy['rekor'] = max($oy['rekor'], $q['puan'] ?? 0); }
}
$z = count($S); foreach ([&$ref, &$yer, &$cih, &$dil, &$kay, &$bol, &$tik, &$film] as &$a) arsort($a); unset($a);
$ort = $z ? $top / $z : 0; $R = ['Son gün sayısı' => $n, 'Ziyaret' => $z, 'Kişi (gün başına tekil)' => count($kisi), 'Ortalama süre' => dk($ort), '8 saniyeden kısa kalan' => $z ? round($kisa / $z * 100) . '%' : '-'];
$B = ['Gün gün ziyaret' => $gunler, 'Nereden geldiler' => $ref, 'Etiketli bağlantılar (?k=)' => $kay, 'Saat dilimine göre yer' => $yer, 'Cihaz' => $cih, 'Tarayıcı dili' => $dil, 'Nerede vakit geçirdiler (toplam)' => array_map('dk', $bol), 'Neye tıkladılar' => $tik];
$F = []; foreach ($film as $k => $v) $F[$k] = "$v izleyen, ortalama %" . round($fs[$k] / $v); $B['Filmler'] = $F;
$B['Oyun'] = $oy['acan'] ? ['Kediyi dürten' => $oy['acan'], 'Başlayan oyun' => $oy['basla'], 'Sonuna kadar oynanan' => $oy['biten'], 'Ersel seçimi' => $oy['Ersel'], 'Tolga seçimi' => $oy['Tolga'], 'Açan başına süre' => dk($oy['sure'] / $oy['acan']), 'En yüksek puan' => $oy['rekor'], 'Oyundan maile tıklama' => $oy['mail']] : [];
if (isset($_GET['metin'])) { header('Content-Type: text/plain; charset=utf-8'); foreach ($R as $k => $v) echo "$k: $v\n"; foreach ($B as $k => $a) { echo "\n## $k\n"; if (!$a) echo "(henüz yok)\n"; foreach (array_slice($a, 0, 40, true) as $x => $v) echo "- $x: $v\n"; } exit; }
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES); header('Content-Type: text/html; charset=utf-8'); header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self'"); $r = $e($_GET['r']);
echo "<!doctype html><html lang=tr><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Lasercats rapor</title><style>*{box-sizing:border-box}body{margin:0;background:#070806;color:#f2ebe2;font:16px/1.45 Archivo,'Helvetica Neue',Arial,sans-serif;padding:24px 18px 60px}main{max-width:1000px;margin:auto}header{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:22px}header img{height:44px}nav{margin-left:auto;display:flex;gap:6px}nav a{color:#f2ebe2;text-decoration:none;padding:9px 14px;border-radius:99px;border:1px solid #262a22}nav a.o{background:#84ef00;color:#070806;border-color:#84ef00;font-weight:700}.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:26px}.k div{background:#11130f;padding:14px 16px;border-radius:12px}.k b{display:block;font-size:28px;line-height:1.15;font-variant-numeric:tabular-nums}.k span,.b{color:#9aa093;font-size:14px}.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:26px 34px}h2{font-size:17px;margin:0 0 10px}.s{position:relative;display:flex;justify-content:space-between;gap:14px;padding:7px 10px;margin-bottom:3px;border-radius:6px;overflow:hidden;background:#0d0f0b}.s i{position:absolute;inset:0 auto 0 0;background:#24400a}.s *{position:relative}.s i{position:absolute}.s span{overflow-wrap:anywhere}.s em{font-style:normal;white-space:nowrap;font-variant-numeric:tabular-nums}</style><main><header><img src='assets/logo-light.png' alt=Lasercats><nav>";
foreach ([1 => 'Bugün', 7 => '7 gün', 30 => '30 gün', 90 => '90 gün'] as $q => $t) echo "<a class='" . ($q === $n ? 'o' : '') . "' href='?r=$r&amp;gun=$q'>$t</a>"; echo "<a href='skor.php?r=$r'>Oyun skorları</a></nav></header><section class=k>"; array_shift($R); foreach ($R as $k => $v) echo '<div><b>' . $e($v) . '</b><span>' . $e($k) . '</span></div>'; echo '</section><section class=g>';
$ham = ['Nerede vakit geçirdiler (toplam)' => $bol, 'Filmler' => $film]; foreach ($B as $k => $a) { if (!$a && $k === 'Etiketli bağlantılar (?k=)') continue; echo '<div><h2>' . $e($k) . '</h2>'; if (!$a) echo '<p class=b>Henüz yok.</p>'; $h = $ham[$k] ?? $a; $m = $k === 'Oyun' ? 0 : max(array_merge([1], array_filter($h, 'is_numeric'))); foreach (array_slice($a, 0, $k === 'Gün gün ziyaret' ? 90 : 14, true) as $x => $v) echo '<div class=s><i style="width:' . ($m ? round(($h[$x] ?? 0) / $m * 100, 1) : 0) . '%"></i><span>' . $e($k === 'Gün gün ziyaret' ? date('d.m.', strtotime($x)) : $x) . '</span><em>' . $e($v) . '</em></div>'; echo '</div>'; }
echo '</section></main></html>';
