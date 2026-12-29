<?php
declare(strict_types=1);

// Replaced with the pinned catalogue by package-hostinger.mjs.
const CATALOG = '@CATALOG@';
const READ_PATH = '/api/telemetry/v1/template-counts';
const WRITE_PATH = '/api/telemetry/v1/template-uses';

function events(string $body, array $catalog): array {
    if (strlen($body) > 4096) throw new InvalidArgumentException();
    $batch = json_decode($body, false, 6, JSON_THROW_ON_ERROR);
    if (!is_object($batch) || count((array)$batch) !== 2 || ($batch->schemaVersion ?? null) !== 1 ||
        !is_array($batch->events ?? null) || count($batch->events) < 1 || count($batch->events) > 16)
        throw new InvalidArgumentException();
    $result = [];
    foreach ($batch->events as $event) {
        if (!is_object($event) || count((array)$event) !== 4 ||
            ($event->kind ?? null) !== 'template_applied' ||
            ($event->catalogVersion ?? null) !== $catalog['catalogVersion'] ||
            !in_array($event->templateId ?? null, $catalog['templateIds'], true) ||
            !is_string($event->eventId ?? null) ||
            !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D', $event->eventId))
            throw new InvalidArgumentException();
        $result[hash('sha256', $event->eventId)] = $event->templateId;
    }
    return $result;
}

function bucket(int $total): int {
    $result = 0;
    foreach ([20,50,100,250,500,1000,2500,5000,10000,25000,50000,100000,250000,500000,
              1000000,2500000,5000000,10000000,25000000,50000000,100000000,250000000,500000000,1000000000] as $bound) {
        if ($total < $bound) break;
        $result = $bound;
    }
    return $result;
}

function aggregate(PDO $db, string $version, array $events, int $now): array {
    $day = intdiv($now, 86400);
    $minute = intdiv($now, 60);
    $db->exec('PRAGMA busy_timeout=1500; PRAGMA max_page_count=131072; PRAGMA secure_delete=ON; BEGIN IMMEDIATE');
    try {
        $db->exec('CREATE TABLE IF NOT EXISTS seen (digest TEXT PRIMARY KEY, expires INTEGER) WITHOUT ROWID;
            CREATE INDEX IF NOT EXISTS expiry ON seen(expires);
            CREATE TABLE IF NOT EXISTS totals (version TEXT, slug TEXT, published INTEGER, pending INTEGER,
                day INTEGER, PRIMARY KEY(version,slug)) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS limits (slug TEXT PRIMARY KEY, minute INTEGER, n INTEGER)');
        $db->prepare('DELETE FROM seen WHERE expires <= ?')->execute([$now]);
        $db->prepare('UPDATE totals SET published=published+pending,pending=0,day=? WHERE day < ?')->execute([$day,$day]);
        $db->prepare('DELETE FROM limits WHERE minute < ?')->execute([$minute]);
        $limit = $db->prepare('INSERT INTO limits VALUES (?,?,1) ON CONFLICT(slug) DO UPDATE SET n=n+1 WHERE n < CAST(? AS INTEGER)');
        $seen = $db->prepare('INSERT OR IGNORE INTO seen VALUES (?,?)');
        $increment = $db->prepare('INSERT INTO totals VALUES (?,?,0,1,?) ON CONFLICT(version,slug) DO UPDATE SET pending=pending+1');
        foreach ($events as $hash => $id) {
            $seen->execute([$hash,$now+8*86400]);
            if (!$seen->rowCount()) continue;
            foreach (['*'=>240,$id=>120] as $key=>$max) {
                $limit->execute([$key,$minute,$max]);
                if (!$limit->rowCount()) throw new OverflowException();
            }
            $increment->execute([$version,$id,$day]);
        }
        $rows = $db->prepare('SELECT slug,published FROM totals WHERE version=? AND published>=20');
        $rows->execute([$version]);
        $counts = [];
        foreach ($rows as $row) $counts[$row['slug']] = bucket((int)$row['published']);
        $db->exec('COMMIT');
        return ['schemaVersion'=>1,'catalogVersion'=>$version,'generatedAt'=>gmdate('Y-m-d',$now).'T00:00:00.000Z','counts'=>(object)$counts];
    } catch (Throwable $error) {
        $db->exec('ROLLBACK');
        throw $error;
    }
}

if (PHP_SAPI === 'cli') return;
ini_set('display_errors','0');
header('Content-Type: application/json');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
http_response_code(404);
$read = $_SERVER['REQUEST_URI'] === READ_PATH && $_SERVER['REQUEST_METHOD'] === 'GET';
$write = $_SERVER['REQUEST_URI'] === WRITE_PATH && $_SERVER['REQUEST_METHOD'] === 'POST';
if (($_SERVER['HTTPS'] ?? '') !== 'on' || (!$read && !$write)) exit;
try {
    $catalog = json_decode(CATALOG,true,5,JSON_THROW_ON_ERROR);
    if ($_SERVER['HTTP_HOST'] === 'openmermaid.org' && $read) {
        // Forward no browser metadata. Only the editor host owns storage.
        $ch = curl_init('https://app.openmermaid.org'.READ_PATH);
        curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT_MS=>1800,
            CURLOPT_MAXFILESIZE=>16384,CURLOPT_FOLLOWLOCATION=>false]);
        $data = curl_exec($ch);
        if (curl_getinfo($ch,CURLINFO_RESPONSE_CODE)!==200 || !$data || strlen($data)>16384)
            throw new RuntimeException();
        $snapshot = json_decode($data,false,5,JSON_THROW_ON_ERROR);
        if ($snapshot->catalogVersion !== $catalog['catalogVersion'] || !is_object($snapshot->counts))
            throw new RuntimeException();
        foreach ($snapshot->counts as $slug=>$value)
            if (!in_array($slug,$catalog['templateIds'],true) || !is_int($value) || !$value || bucket($value)!==$value)
                throw new RuntimeException();
        http_response_code(200);
        echo json_encode(['schemaVersion'=>1,'catalogVersion'=>$catalog['catalogVersion'],
            'generatedAt'=>$snapshot->generatedAt,'counts'=>$snapshot->counts]);
        exit;
    }
    if ($_SERVER['HTTP_HOST'] !== 'app.openmermaid.org') exit;
    $batch = [];
    if ($write) {
        if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://app.openmermaid.org' ||
            ($_SERVER['HTTP_SEC_GPC'] ?? '') === '1' ||
            ($_SERVER['HTTP_X_OPENMERMAID_TELEMETRY_VERSION'] ?? '') !== '1' ||
            ($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json') {
            http_response_code(403);
            exit;
        }
        $batch = events(file_get_contents('php://input',false,null,0,4097),$catalog);
    }
    umask(0077);
    $root = realpath($_SERVER['DOCUMENT_ROOT']);
    if (!$root || $root !== __DIR__ || basename($root) !== 'public_html') throw new RuntimeException();
    $dir = dirname($root).'/.openmermaid-usage';
    if (!is_dir($dir) && !mkdir($dir,0700) && !is_dir($dir)) throw new RuntimeException();
    if (realpath($dir) !== $dir || is_link($dir.'/v1.sqlite')) throw new RuntimeException();
    $snapshot = aggregate(new PDO('sqlite:'.$dir.'/v1.sqlite'),$catalog['catalogVersion'],$batch,time());
    http_response_code($read ? 200 : 204);
    if ($read) echo json_encode($snapshot);
} catch (InvalidArgumentException|JsonException $e) {
    http_response_code($write ? 400 : 503);
} catch (OverflowException $e) {
    header('Retry-After: 60');
    http_response_code(429);
} catch (Throwable $e) {
    http_response_code(503);
}
