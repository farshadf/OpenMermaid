<?php
declare(strict_types=1);

// php tests/ops-health.php                (offline, PHP 8+)
// php tests/ops-health.php --live         (HTTPS HEADs, requires curl + openssl)
if (PHP_SAPI !== 'cli') {
    exit;
}
require __DIR__ . '/../ops/live/health.php';

function check(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$request = [
    'HTTP_HOST' => 'ops.openmermaid.org',
    'HTTPS' => 'on',
    'REQUEST_METHOD' => 'GET',
    'REQUEST_URI' => '/health.php',
    'HTTP_X_OPENMERMAID_OPS' => 'health',
    'HTTP_ORIGIN' => 'https://ops.openmermaid.org',
    'HTTP_SEC_FETCH_SITE' => 'same-origin',
];
check(!opsHealthAllowed($request), 'Anonymous request accepted');
check(!opsHealthAllowed($request + ['HTTP_REMOTE_USER' => 'operator']), 'Header spoof accepted');
foreach (['REMOTE_USER', 'REDIRECT_REMOTE_USER', 'PHP_AUTH_USER'] as $identity) {
    check(opsHealthAllowed([$identity => 'operator'] + $request), "Unsupported identity: $identity");
}
$request['REMOTE_USER'] = 'operator';
foreach ([
    'HTTP_HOST' => 'ops.openmermaid.org.example',
    'HTTPS' => 'off',
    'REQUEST_METHOD' => 'POST',
    'REQUEST_URI' => '/health.php/path',
    'QUERY_STRING' => 'url=https://invalid.example/',
    'HTTP_X_OPENMERMAID_OPS' => '',
    'HTTP_ORIGIN' => 'https://openmermaid.org',
    'HTTP_SEC_FETCH_SITE' => 'same-site',
    'REMOTE_USER' => '',
] as $field => $bad) {
    check(!opsHealthAllowed([$field => $bad] + $request), "Failed to reject: $field");
}

$time = 1800000000;
$results = [];
$statuses = [
    'https://openmermaid.org/' => 200,
    'https://app.openmermaid.org/editor/' => 200,
    'https://openmermaid.org/renderer/' => 404,
    'https://app.openmermaid.org/templates/' => 404,
];
foreach ($statuses as $url => $status) {
    $results[$url] = [
        'ms' => 53,
        'expiry' => $time + 30 * 86400,
        'status' => $status,
        'headers' => [
            'strict-transport-security' => 'max-age=31536000; includeSubDomains',
            'content-security-policy' => "frame-ancestors 'self'",
            'referrer-policy' => 'no-referrer',
            'x-content-type-options' => 'nosniff',
            'set-cookie' => 'SECRET',
        ],
    ];
}
$report = opsHealthReport($results, $time);
check($report['ok'] && $report['alerts'] === [], 'Healthy baseline reported as failed');
check(array_column($report['checks'], 'status', 'url') === $statuses, 'Endpoint drift');
check(!str_contains(json_encode($report), 'SECRET'), 'Response header leaked');
check(count(opsHealthReport([], $time)['alerts']) === 4, 'Missing probes must fail closed');
$results['https://openmermaid.org/renderer/']['status'] = 200;
$results['https://app.openmermaid.org/editor/']['status'] = 302;
$results['https://openmermaid.org/']['expiry'] = $time + 14 * 86400;
$results['https://app.openmermaid.org/templates/']['expiry'] = null;
$results['https://app.openmermaid.org/templates/']['headers'] = [
    'strict-transport-security' => 'max-age=0',
    'content-security-policy' => "frame-ancestors 'self' *",
];
$report = opsHealthReport($results, $time);
check(!$report['ok'] && count($report['alerts']) === 8, 'Missed status, expiry or header alert');
check(!in_array(true, array_column($report['checks'], 'ok'), true), 'False per-check success');
echo "Access, fixed origins, routing, TLS expiry, header alerts and redaction passed.\n";

$off=adPageStatus('<html></html>');
$pages=array_fill_keys(['guide','template','editor','catalogue','tools','privacy','renderer'],$off);
$pages['home']=adPageStatus('<meta name="google-adsense-account" content="ca-pub-5976988274383511">');
$snapshot=json_encode(['schemaVersion'=>1,'catalogVersion'=>'test','generatedAt'=>gmdate('c'),'counts'=>[]]);
$seller=trim(file_get_contents(__DIR__.'/../ops/hostinger/ads.txt'));
check(!scheduledAlerts(['alerts'=>[]],$pages,'off',[$snapshot,$snapshot],$seller),'False alarm');
check(count(scheduledAlerts(['alerts'=>[]],$pages,'off',[$snapshot,''],'bad'))===2,'Feed or seller drift');
$digest=str_repeat('a',64);
$on=adPageStatus('data-release="'.$digest.'" data-om-choices data-ad-placement="content-stripe" pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
$pages['guide']=$pages['template']=$on;
check(!placementHealth($pages,$digest),'Expected placements failed');
check(count(placementHealth($pages,'off'))===2,'Missed unexpected ads');
check(count(placementHealth($pages,'emergency'))===2,'Shutdown ignored');
$pages['editor']=$on;
check(count(placementHealth($pages,$digest))===1,'Editor leak undetected');
$samples=updateIncidents([],['first'],$time);
$samples=updateIncidents($samples,['first'],$time+1);
check(count($samples['incidents'])===1,'Duplicate incident');
for($i=0;$i<300;$i++) $samples=updateIncidents($samples,[],$time+2+$i);
check($samples['incidents'][1]['state']==='Resolved' && count($samples['history'])===288,'History bounds');
echo "Monitor thresholds, isolation, incident deduplication and recovery passed.\n";

if (in_array('--live', $argv, true)) {
    $live = opsHealthProbe();
    echo json_encode($live, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES), "\n";
    check($live['ok'], 'One or more live checks failed');
}
