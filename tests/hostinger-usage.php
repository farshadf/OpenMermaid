<?php
declare(strict_types=1);
require __DIR__.'/../ops/hostinger/usage.php';
$catalog = json_decode(file_get_contents(__DIR__.'/../services/telemetry/catalog.json'), true);
$db = new PDO('sqlite::memory:');
$version = $catalog['catalogVersion'];
$id = $catalog['templateIds'][0];
$event = ['kind'=>'template_applied','templateId'=>$id,'catalogVersion'=>$version,
          'eventId'=>'12345678-1234-4567-a123-123456789abc'];
$payload = fn($events)=>json_encode(['schemaVersion'=>1,'events'=>$events]);
foreach ([[],[$event+['source'=>'private']],array_fill(0,17,$event),[['templateId'=>'unknown']+$event],
          [['catalogVersion'=>'outdated']+$event],
          [['eventId'=>'bad']+$event]] as $invalid) {
    try {events($payload($invalid),$catalog); throw new Exception('accepted invalid batch');}
    catch(InvalidArgumentException $e) {}
}
$batch = events($payload([$event]),$catalog);
for ($n=0;$n<30;$n++) aggregate($db,$version,$batch,86400);
if ($db->query('SELECT pending FROM totals')->fetchColumn()!==1) throw new Exception('retry');
for ($n=1;$n<120;$n++) $result=aggregate($db,$version,[hash('sha256',(string)$n)=>$id],86400);
if ((array)$result['counts']) throw new Exception('same-day leak');
try {aggregate($db,$version,['another'=>$id],86400);throw new Exception('rate limit');}
catch(OverflowException $e) {}
if (aggregate($db,$version,[],172800)['counts']->$id!==100) throw new Exception('bucket');
aggregate($db,$version,[],9*86400);
if ($db->query('SELECT COUNT(*) FROM seen')->fetchColumn()!==0) throw new Exception('retention');
if (bucket(19)!==0 || bucket(20)!==20 || bucket(49)!==20) throw new Exception('threshold');
// Exercise every real slug at the largest published bucket, without generating visits.
$seed = $db->prepare('INSERT OR REPLACE INTO totals VALUES (?,?,?,0,9)');
foreach ($catalog['templateIds'] as $slug) $seed->execute([$version,$slug,PHP_INT_MAX]);
$full = aggregate($db,$version,[],9*86400);
if (count((array)$full['counts']) !== count($catalog['templateIds']) ||
    strlen(json_encode($full,JSON_THROW_ON_ERROR)) > 16384) throw new Exception('snapshot size');
if ((array)aggregate($db,'future',[],9*86400)['counts']) throw new Exception('mixed versions');
if ((array)aggregate($db,$version,[],9*86400)['counts'] !== (array)$full['counts'])
    throw new Exception('rollback changed counts');
echo "Aggregate collector checks passed.\n";
