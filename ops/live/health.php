<?php
declare(strict_types=1);

// hPanel must authenticate the entire root before PHP runs. PHP_AUTH_USER is
// a compatibility signal, NOT a substitute for the server's Require valid-user.
function opsHealthAllowed(array $server): bool
{
    return ($server['HTTPS'] ?? '') === 'on'
        && ($server['HTTP_HOST'] ?? '') === 'ops.openmermaid.org'
        && ($server['REQUEST_URI'] ?? '') === '/health.php'
        && ($server['QUERY_STRING'] ?? '') === ''
        && ($server['REQUEST_METHOD'] ?? '') === 'GET'
        && ($server['HTTP_X_OPENMERMAID_OPS'] ?? '') === 'health'
        && ($server['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') === 'same-origin'
        && ($server['HTTP_ORIGIN'] ?? 'https://ops.openmermaid.org') === 'https://ops.openmermaid.org'
        && (!empty($server['REMOTE_USER']) || !empty($server['REDIRECT_REMOTE_USER'])
            || !empty($server['PHP_AUTH_USER']));
}

const OPS_TARGETS = [
    'https://openmermaid.org/' => 200,
    'https://app.openmermaid.org/editor/' => 200,
    'https://openmermaid.org/renderer/' => 404,
    'https://app.openmermaid.org/templates/' => 404,
];

function opsHealthReport(array $results, int $now): array
{
    $alerts = [];
    $checks = [];
    foreach (OPS_TARGETS as $url => $expected) {
        $result = $results[$url] ?? [];
        $status = $result['status'] ?? 0;
        $ms = $result['ms'] ?? 0;
        $expiry = $result['expiry'] ?? null;
        $expiresAt = $expiry ? gmdate('c', $expiry) : null;
        $raw = $result['headers'] ?? [];
        $headers = [
            'hsts' => preg_match('/^max-age=[1-9][0-9]*(?:;|$)/i', $raw['strict-transport-security'] ?? '') === 1,
            'csp' => preg_match("/(?:^|;)\s*frame-ancestors\s+'self'\s*(?:;|$)/i", $raw['content-security-policy'] ?? '') === 1,
            'nosniff' => strtolower($raw['x-content-type-options'] ?? '') === 'nosniff',
            'referrer' => strtolower($raw['referrer-policy'] ?? '') === 'no-referrer',
        ];
        $before = count($alerts);
        if (!$status) {
            $alerts[] = "$url: HTTPS unavailable or timed out";
        } else {
            if ($status !== $expected) {
                $alerts[] = "$url: HTTP $status, expected $expected";
            }
            if (!$expiry) {
                $alerts[] = "$url: certificate expiry unknown";
            } elseif ($expiry <= $now + 14 * 86400) {
                $alerts[] = "$url: certificate expires within 14 days";
            }
            foreach ($headers as $name => $valid) {
                if (!$valid) {
                    $alerts[] = "$url: check $name policy";
                }
            }
        }
        $ok = count($alerts) === $before;
        $checks[] = compact('url', 'expected', 'status', 'ms', 'ok', 'expiresAt', 'headers');
    }
    return ['checkedAt' => gmdate('c', $now), 'ok' => !$alerts, 'alerts' => $alerts, 'checks' => $checks];
}

function opsHealthProbe(): array
{
    $multi = curl_multi_init();
    $handles = $results = [];
    foreach (OPS_TARGETS as $url => $expected) {
        $handle = curl_init($url);
        $handles[$url] = $handle;
        curl_setopt_array($handle, [
            CURLOPT_NOBODY => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROXY => '',
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_CERTINFO => true,
            CURLOPT_FRESH_CONNECT => true,
            CURLOPT_SSL_SESSIONID_CACHE => false,
            CURLOPT_CONNECTTIMEOUT_MS => 3000,
            CURLOPT_TIMEOUT_MS => 6000,
            CURLOPT_HEADERFUNCTION => static function ($handle, string $line) use (&$results, $url): int {
                if (str_starts_with($line, 'HTTP/')) {
                    $results[$url]['headers'] = [];
                } elseif (str_contains($line, ':')) {
                    [$name, $value] = explode(':', $line, 2);
                    $results[$url]['headers'][strtolower($name)] = trim($value);
                }
                return strlen($line);
            },
        ]);
        curl_multi_add_handle($multi, $handle);
    }
    $deadline = hrtime(true) + 7_000_000_000;
    do {
        $code = curl_multi_exec($multi, $running);
        if ($code !== CURLM_OK || !$running) {
            break;
        }
        if (curl_multi_select($multi, 0.5) === -1) {
            usleep(10000);
        }
    } while (hrtime(true) < $deadline);
    while ($message = curl_multi_info_read($multi)) {
        $handle = $message['handle'];
        $url = array_search($handle, $handles, true);
        $results[$url]['ms'] = (int) round(curl_getinfo($handle, CURLINFO_TOTAL_TIME) * 1000);
        if ($message['result'] === CURLE_OK) {
            $results[$url]['status'] = curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
            $pem = curl_getinfo($handle, CURLINFO_CERTINFO)[0]['Cert'] ?? null;
            if ($pem) {
                $results[$url]['expiry'] = openssl_x509_parse($pem)['validTo_time_t'] ?? null;
            }
        }
    }
    foreach ($handles as $handle) {
        curl_multi_remove_handle($multi, $handle);
    }
    return opsHealthReport($results, time());
}

function adPageStatus(string $html): array
{
    return [
        'ownership'=>preg_match('/<meta name="google-adsense-account" content="ca-pub-[0-9]{16}"/', $html) === 1,
        'loader'=>str_contains($html,'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'),
        'stripes'=>substr_count($html,'data-ad-placement="content-stripe"'),
    ];
}

function adReadiness(): array
{
    $pages=[];
    foreach (['home'=>'https://openmermaid.org/', 'guide'=>'https://openmermaid.org/guides/flowcharts/',
              'template'=>'https://openmermaid.org/templates/flowchart-starter/',
              'editor'=>'https://app.openmermaid.org/editor/'] as $name=>$url) {
        $h=curl_init($url);
        curl_setopt_array($h,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT_MS=>1400,
            CURLOPT_MAXFILESIZE=>256000,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_PROXY=>'']);
        $html=curl_exec($h);
        $pages[$name]=curl_getinfo($h,CURLINFO_RESPONSE_CODE)===200 && $html && str_contains($html,'</html>')
            ? adPageStatus($html) : null;
    }
    return $pages;
}

if (PHP_SAPI !== 'cli') {
    ini_set('display_errors', '0');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, no-store');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('X-Content-Type-Options: nosniff');
    if (!opsHealthAllowed($_SERVER)) {
        http_response_code(403);
        echo '{"error":"Forbidden"}';
        exit;
    }
    try {
        $report = opsHealthProbe();
        try {
            $report['adPages'] = adReadiness();
        } catch (Throwable $ignored) {
            // A failed page sample is not evidence of a clean page.
        }
        try {
            $handle = curl_init('https://openmermaid.org/api/telemetry/v1/template-counts');
            curl_setopt_array($handle, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT_MS=>3500,
                CURLOPT_MAXFILESIZE=>16384, CURLOPT_FOLLOWLOCATION=>false, CURLOPT_PROXY=>'']);
            $body = curl_exec($handle);
            if (curl_getinfo($handle,CURLINFO_RESPONSE_CODE) === 200 && $body && strlen($body)<=16384)
                $report['usage'] = json_decode($body,false,5,JSON_THROW_ON_ERROR);
        } catch (Throwable $ignored) {
            // Count outages must not obscure origin failures.
        }
        echo json_encode($report, JSON_THROW_ON_ERROR);
    } catch (Throwable $error) {
        http_response_code(503);
        echo '{"error":"Health probe unavailable"}';
    }
}
