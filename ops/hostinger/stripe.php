<?php
declare(strict_types=1);

// Generated for ONE public release. The editor never receives this file.
function stripeResponse(array $server, string $root, array $config): array {
    $path = $server['REQUEST_URI'] ?? '';
    $route = $config['routes'][$path] ?? null;
    if (!$route || ($server['HTTPS'] ?? '') !== 'on' ||
        ($server['HTTP_HOST'] ?? '') !== 'openmermaid.org' ||
        !in_array($server['REQUEST_METHOD'] ?? '', ['GET','HEAD'], true)) return [404, [], ''];
    $file = $root.$path.'index.html';
    $html = @file_get_contents($file);
    if ($html === false || !hash_equals($route['hash'], hash('sha256',$html))) {
        // Never trust or nonce a modified page. Use the verified backup.
        $html = base64_decode($route['backup'],true);
        if (!$html || !hash_equals($route['hash'],hash('sha256',$html))) return [503, [], ''];
        return [200, [], $html];
    }
    $permit = dirname($root).'/.openmermaid-stripe';
    if (($server['HTTP_SEC_GPC'] ?? '') === '1' || is_link($permit) ||
        !is_file($permit) || @file_get_contents($permit,false,null,0,66)!==$config['release']."\n")
        return [200, [], $html];
    try {
        $nonce=base64_encode(random_bytes(24));
        $nonceAttr=' nonce="'.$nonce.'"';
        $markup=$config['markup'];
        $body=str_replace($route['anchor'],$markup.$route['anchor'],$html,$count);
        if ($count!==1) throw new Exception();
        $body=str_replace('</footer>','<button type="button" data-om-choices hidden>Privacy and cookie settings</button></footer>',$body,$count);
        if ($count!==1) throw new Exception();
        $body=preg_replace('/<meta http-equiv="Content-Security-Policy" content="[^"]+">/','',$body,-1,$count);
        if ($count!==1) throw new Exception();
        $body=str_replace('name="referrer" content="no-referrer"','name="referrer" content="strict-origin-when-cross-origin"',$body,$count);
        if ($count!==1) throw new Exception();
        $bootstrap=str_replace(['@URL@','@RELEASE@'],['https://openmermaid.org'.$path,$config['release']],$config['bootstrap']);
        $body=str_replace('</body>',$bootstrap.'</body>',$body,$count);
        if ($count!==1) throw new Exception();
        $body=preg_replace('/<script\b/i','<script'.$nonceAttr,$body,-1,$count);
        if (!$body || $count!==$route['scripts']+1) throw new Exception();
        $hosts='https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://fundingchoicesmessages.google.com https://www.google.com https://www.gstatic.com';
        $policy="default-src 'none'; script-src 'nonce-$nonce' 'strict-dynamic'; script-src-attr 'none'; ".
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: $hosts; connect-src 'self' $hosts; ".
            "frame-src $hosts; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'self'";
        return [200,['Content-Security-Policy'=>$policy,'Referrer-Policy'=>'strict-origin-when-cross-origin','X-OM-Stripe'=>$config['release']],$body];
    } catch (Throwable $e) {
        return [200, [], $html];
    }
}

if (PHP_SAPI !== 'cli') {
    ini_set('display_errors','0');
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: private, no-store, max-age=0');
    header('Referrer-Policy: no-referrer');
    header_remove('ETag');
    header_remove('Last-Modified');
    try {
        $config=json_decode(base64_decode('@CONFIG@'),true,8,JSON_THROW_ON_ERROR);
        [$status,$headers,$content]=stripeResponse($_SERVER,__DIR__,$config);
        http_response_code($status);
        foreach ($headers as $name=>$value) header("$name: $value");
        if ($_SERVER['REQUEST_METHOD']!=='HEAD') echo $content;
    } catch (Throwable $error) {
        http_response_code(503);
    }
}
