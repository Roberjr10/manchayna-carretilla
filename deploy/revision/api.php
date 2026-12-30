<?php
// Guarda en datos/ los cambios que propone el dueño y las respuestas. Solo entra quien tiene clave (claves.php).
// Siempre por POST: así ni el CDN ni LiteSpeed guardan copias viejas.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function fin(int $code, array $data): never { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; }

$claves = require __DIR__ . '/claves.php';
$yo = null;
foreach ($claves as $quien => $clave) if (hash_equals($clave, (string)($_SERVER['HTTP_X_CLAVE'] ?? ''))) $yo = $quien;
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fin(405, ['error' => 'metodo']);
if (!$yo) { usleep(300000); fin(403, ['error' => 'clave']); }
$in = json_decode(file_get_contents('php://input', false, null, 0, 3000000), true);
if (!is_array($in)) fin(400, ['error' => 'datos']);

$dir = __DIR__ . '/datos';
if (!is_dir($dir) && !mkdir($dir, 0755)) fin(500, ['error' => 'carpeta']);
$fh = fopen("$dir/lista.php", 'c+'); // .php con exit: aunque alguien abra el archivo, no enseña nada
if (!$fh || !flock($fh, LOCK_EX)) fin(500, ['error' => 'archivo']);
$raw = stream_get_contents($fh);
$pre = "<?php exit; ?>\n";
$lista = $raw === '' ? [] : json_decode(substr($raw, strlen($pre)), true);
if (!is_array($lista)) fin(500, ['error' => 'lista dañada']); // nunca escribir encima

$txt = fn($k, $max = 5000) => mb_substr(is_string($in[$k] ?? null) ? trim($in[$k]) : '', 0, $max);
$pos = null;
foreach ($lista as $i => $c) if ($c['id'] === $txt('id', 40)) $pos = $i;
$foto = function () use ($in, $dir) {
  if (empty($in['photo'])) return null;
  $b = is_string($in['photo']) && str_starts_with($in['photo'], 'data:image/jpeg;base64,') ? base64_decode(substr($in['photo'], 23), true) : false;
  $info = $b ? @getimagesizefromstring($b) : false;
  if (!$info || $info[2] !== IMAGETYPE_JPEG || strlen($b) > 2000000) fin(400, ['error' => 'foto']);
  $n = bin2hex(random_bytes(16)) . '.jpg';
  if (file_put_contents("$dir/$n", $b) === false) fin(500, ['error' => 'foto']);
  return "datos/$n";
};
$quitarFoto = function ($c) use ($dir) { if (!empty($c['photo'])) @unlink($dir . '/' . basename($c['photo'])); };

switch ($txt('accion', 20)) {
  case 'leer': break;
  case 'guardar':
    $type = $txt('type', 10); $page = $txt('page', 30);
    if (!in_array($type, ['texto', 'foto', 'nuevo', 'nota'], true)) fin(400, ['error' => 'tipo']);
    if (!in_array($page, ['', 'carta/', 'crea-tu-burger/', 'aviso-legal/', 'privacidad/', 'cookies/', 'sugerencias/'], true)) fin(400, ['error' => 'pagina']);
    $n = ['type' => $type, 'page' => $page, 'sel' => $txt('sel', 1000), 'where' => $txt('where', 300), 'tema' => $txt('tema', 60), 'old' => $txt('old'), 'text' => $txt('text')];
    if ($n['text'] === '' && empty($in['photo'])) fin(400, ['error' => 'vacio']);
    // cambiar dos veces lo mismo no crea dos entradas; se conserva el original
    $igual = null;
    if ($n['sel'] !== '' && $type !== 'nota') foreach ($lista as $i => $c) if ($c['sel'] === $n['sel'] && $c['page'] === $page && $c['type'] === $type) $igual = $i;
    if ($igual === null && count($lista) >= 500) fin(400, ['error' => 'lleno']);
    $f = $foto();
    if ($igual !== null) {
      $c = $lista[$igual];
      if ($f) $quitarFoto($c);
      $lista[$igual] = ['text' => $n['text'], 'photo' => $f ?? $c['photo'], 'hecho' => false, 'de' => $yo, 'fecha' => time()] + $c;
    } else $lista[] = ['id' => bin2hex(random_bytes(6)), 'de' => $yo, 'fecha' => time(), 'photo' => $f, 'hecho' => false, 'resp' => []] + $n;
    break;
  case 'editar':
    if ($pos === null || $lista[$pos]['de'] !== $yo) fin(404, ['error' => 'no existe']);
    if ($txt('text') === '' && empty($lista[$pos]['photo'])) fin(400, ['error' => 'vacio']);
    $lista[$pos]['text'] = $txt('text'); $lista[$pos]['fecha'] = time(); $lista[$pos]['hecho'] = false;
    break;
  case 'responder':
    if ($pos === null) fin(404, ['error' => 'no existe']);
    if ($txt('text') === '' || count($lista[$pos]['resp']) >= 200) fin(400, ['error' => 'vacio']);
    $lista[$pos]['resp'][] = ['de' => $yo, 'fecha' => time(), 'text' => $txt('text')];
    break;
  case 'hecho':
    if ($yo !== 'web') fin(403, ['error' => 'permiso']);
    if ($pos === null) fin(404, ['error' => 'no existe']);
    $lista[$pos]['hecho'] = !empty($in['hecho']);
    break;
  case 'borrar':
    if ($pos === null || $lista[$pos]['de'] !== $yo) fin(404, ['error' => 'no existe']);
    $quitarFoto($lista[$pos]);
    array_splice($lista, $pos, 1);
    break;
  default: fin(400, ['error' => 'accion']);
}
if ($txt('accion', 20) !== 'leer') {
  $out = $pre . json_encode($lista, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
  // se escribe primero lo nuevo y luego se recorta: un corte a medias no deja la lista vacía
  if ($raw !== '' && file_put_contents("$dir/lista-anterior.php", $raw) === false) fin(500, ['error' => 'copia']);
  rewind($fh);
  if (fwrite($fh, $out) !== strlen($out) || !ftruncate($fh, strlen($out))) fin(500, ['error' => 'escribir']);
  fflush($fh);
}
flock($fh, LOCK_UN);
fin(200, ['yo' => $yo, 'lista' => $lista]);
