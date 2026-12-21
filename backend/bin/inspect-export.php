<?php
declare(strict_types=1);

// Read-only summary of items in a Firestore export, WITHOUT personal data (no names, emails, phones, addresses).
//   php bin/inspect-export.php --dir=<export dir> --bookings=ID1,ID2   (what a skipped booking contains)
//   php bin/inspect-export.php --dir=<export dir> --blackouts=ID1,ID2
//   php bin/inspect-export.php --dir=<export dir> --collection=users    (document count + field names only)
$opts = getopt('', ['dir:', 'bookings:', 'blackouts:', 'collection:']);
$dir = rtrim((string) ($opts['dir'] ?? ''), '/');
if ($dir === '' || !is_dir($dir)) {
    fwrite(STDERR, "Usage: php bin/inspect-export.php --dir=<export dir> [--bookings=IDS] [--blackouts=IDS] [--collection=NAME]\n");
    exit(2);
}

/** @return iterable<array> */
$rows = static function (string $name) use ($dir): iterable {
    $f = "{$dir}/{$name}.ndjson";
    if (!is_file($f)) {
        return;
    }
    foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $doc = json_decode($line, true);
        if (is_array($doc)) {
            yield $doc;
        }
    }
};
$ts = static function ($v) {
    if (is_array($v) && isset($v['__ts'])) {
        return $v['__ts'];
    }
    if (is_array($v) && is_numeric($v['seconds'] ?? $v['_seconds'] ?? null)) {
        return gmdate('Y-m-d\\TH:i:s\\Z', (int) ($v['seconds'] ?? $v['_seconds'])) . ' (stored as {seconds})';
    }
    return is_scalar($v) ? (string) $v : (is_array($v) ? '{' . implode(',', array_keys($v)) . '}' : null);
};
$has = static fn (array $d, string $k) => array_key_exists($k, $d) && $d[$k] !== null && $d[$k] !== '';

if (!empty($opts['bookings'])) {
    $want = array_flip(array_map('trim', explode(',', (string) $opts['bookings'])));
    foreach ($rows('bookings') as $doc) {
        if (!isset($want[$doc['id']])) {
            continue;
        }
        $d = (array) $doc['data'];
        $money = [];
        foreach (['totalPrice', 'totalAmount', 'total', 'amount', 'cost', 'depositAmount', 'paidAmount', 'amountPaid', 'remainingDue', 'refundedAmount'] as $k) {
            if (isset($d[$k]) && is_numeric($d[$k])) {
                $money[$k] = $d[$k];
            }
        }
        echo json_encode([
            'id' => $doc['id'],
            'status' => $d['status'] ?? $d['bookingStatus'] ?? null,
            'paymentStatus' => $d['paymentStatus'] ?? null,
            'service' => $d['serviceName'] ?? $d['serviceSlug'] ?? $d['service'] ?? null,
            'createdAt' => $ts($d['createdAt'] ?? null),
            'updatedAt' => $ts($d['updatedAt'] ?? null),
            'startAt' => $ts($d['startAt'] ?? null), 'scheduledAt' => $ts($d['scheduledAt'] ?? null),
            'dateKey' => $d['dateKey'] ?? null, 'timeLabel' => $d['timeLabel'] ?? $d['time'] ?? null,
            'money' => $money,
            'depositPaid' => $d['depositPaid'] ?? null,
            'hasStripePayment' => $has($d, 'depositPaymentIntentId') || $has($d, 'balancePaymentIntentId') || $has($d, 'stripePaymentIntentId') || $has($d, 'stripeSessionId'),
            'fieldNames' => array_keys($d),
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), "\n";
    }
}

if (!empty($opts['blackouts'])) {
    $want = array_flip(array_map('trim', explode(',', (string) $opts['blackouts'])));
    foreach ($rows('blackouts') as $doc) {
        if (isset($want[$doc['id']])) {
            $d = (array) $doc['data'];
            echo json_encode(['id' => $doc['id']] + array_map($ts, array_intersect_key($d, array_flip(['allDay', 'startDateKey', 'endDateKey', 'dateKey', 'startAt', 'endAt', 'date', 'start', 'end', 'reason', 'createdAt']))) + ['fieldNames' => array_keys($d)], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), "\n";
        }
    }
}

if (!empty($opts['collection'])) {
    $name = preg_replace('/[^A-Za-z0-9_]/', '', (string) $opts['collection']);
    $n = 0;
    $fields = [];
    foreach ($rows($name) as $doc) {
        $n++;
        foreach (array_keys((array) $doc['data']) as $k) {
            $fields[$k] = ($fields[$k] ?? 0) + 1;
        }
    }
    arsort($fields);
    echo json_encode(['collection' => $name, 'documents' => $n, 'fieldNames(count)' => $fields], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), "\n";
    if (!is_file("{$dir}/{$name}.ndjson")) {
        echo "(not in this export — re-export with the updated export-firestore.cjs, which now includes every collection)\n";
    }
}
